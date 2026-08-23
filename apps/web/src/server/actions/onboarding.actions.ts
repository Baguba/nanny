"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@adera/database";
import { caregiverCompleteness } from "@adera/core";
import type { z } from "zod";
import {
  parentOnboardingSchema,
  caregiverStepSchemas,
  accountUpdateSchema,
  passwordChangeSchema,
  availabilityUpdateSchema,
  blockCreateSchema,
} from "@adera/validation";
import { requireUser } from "@/server/auth/guards";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { parseForm, errorMessage } from "./helpers";
import { replaceRules, addBlock, removeBlock } from "@/server/services/availability.service";
import { notifyAdmins } from "@/server/services/notifications.service";
import { logAudit } from "@/server/services/audit.service";

async function hasDoc(userId: string, type: "NATIONAL_ID" | "EDUCATION"): Promise<boolean> {
  const doc = await prisma.document.findFirst({
    where: { userId, type, status: { not: "REJECTED" } },
    select: { id: true },
  });
  return Boolean(doc);
}

export async function saveParentOnboardingAction(_prev: unknown, formData: FormData): Promise<{ error?: string; fieldErrors?: Record<string, string> }> {
  const user = await requireUser("/onboarding/parent");
  if (user.role !== "PARENT") return { error: "Only parents complete this step." };
  const parsed = parseForm(parentOnboardingSchema, formData);
  if (!parsed.ok) return parsed.state;

  const idKey = String(formData.get("nationalIdDocKey") ?? "");
  if (!idKey && !(await hasDoc(user.id, "NATIONAL_ID"))) {
    return { error: "Upload a photo or scan of your national ID to continue.", fieldErrors: { nationalIdDocKey: "Required" } };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        city: parsed.data.city,
        subcity: parsed.data.subcity,
        addressLine: parsed.data.addressLine,
        nationalIdNumber: parsed.data.nationalIdNumber,
        phone: (formData.get("phone") as string) || undefined,
      },
    });
    await tx.parentProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        childrenCount: parsed.data.childrenCount ?? null,
        emergencyName: parsed.data.emergencyName || null,
        emergencyPhone: parsed.data.emergencyPhone || null,
      },
      update: {
        childrenCount: parsed.data.childrenCount ?? null,
        emergencyName: parsed.data.emergencyName || null,
        emergencyPhone: parsed.data.emergencyPhone || null,
      },
    });
    if (idKey) {
      await tx.document.updateMany({ where: { storageKey: idKey }, data: { type: "NATIONAL_ID", label: "Parent National ID" } });
    }
  });

  await logAudit(user.id, "onboarding.parent_completed", "User", user.id);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

function caregiverStepAction(step: keyof typeof caregiverStepSchemas) {
  return async (_prev: unknown, formData: FormData): Promise<{ error?: string; fieldErrors?: Record<string, string>; ok?: boolean }> => {
    const user = await requireUser();
    if (user.role !== "CAREGIVER") return { error: "Only caregivers use this flow." };
    const schema = caregiverStepSchemas[step] as unknown as z.ZodSchema<Record<string, unknown>>;
    const parsed = parseForm(schema, formData);
    if (!parsed.ok) return parsed.state;

    const listFields = new Set(["serviceTypes", "languages", "skills"]);
    const data: Record<string, unknown> = { ...parsed.data };
    for (const key of Object.keys(data)) {
      if (listFields.has(key)) {
        data[key] = formData
          .getAll(`${key}[]`)
          .map(String)
          .filter(Boolean);
      }
    }
    if (Array.isArray(data.serviceTypes)) {
      data.serviceTypes = (data.serviceTypes as string[]).filter((s) => s === "NANNY" || s === "HOUSEMAID");
    }
    delete data.hourlyRateCents;
    if (typeof formData.get("hourlyRateBirr") === "string") {
      const birr = Number(formData.get("hourlyRateBirr"));
      if (!Number.isFinite(birr) || birr < 50 || birr > 2000) {
        return { error: "Hourly rate must be between ETB 50 and ETB 2,000." };
      }
      data.hourlyRateCents = Math.round(birr * 100);
    }
    if ("yearsExperience" in data) data.yearsExperience = Number(data.yearsExperience);

    const dbUser = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { firstName: true, lastName: true },
    });
    const baseSlug = `${dbUser.firstName}-${dbUser.lastName}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;

    await prisma.caregiverProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, slug, hourlyRateCents: Number(data.hourlyRateCents ?? 0), ...(data as object) },
      update: data,
    });
    revalidatePath("/onboarding/caregiver");
    return { ok: true };
  };
}

export const caregiverBasicsAction = caregiverStepAction("basics");
export const caregiverProfileAction = caregiverStepAction("profile");
export const caregiverEducationAction = caregiverStepAction("education");
export const caregiverContactAction = caregiverStepAction("contact");
export const caregiverPayoutAction = caregiverStepAction("payout");

export async function uploadCaregiverDocumentAction(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const user = await requireUser();
  const docType = String(formData.get("docType") ?? "");
  const key = String(formData.get("storageKey") ?? "");
  if (!["NATIONAL_ID", "EDUCATION"].includes(docType) || !key.includes("/")) {
    return { error: "Invalid document payload." };
  }
  await prisma.document.updateMany({
    where: { storageKey: key },
    data: { type: docType as never, label: String(formData.get("label") ?? docType) },
  });
  revalidatePath("/onboarding/caregiver");
  return { ok: true };
}

export async function submitForVerificationAction(): Promise<{ error?: string }> {
  const user = await requireUser();
  if (user.role !== "CAREGIVER") return { error: "Only caregivers can submit." };

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, include: { caregiverProfile: true } });
  if (!dbUser.caregiverProfile) return { error: "Complete your profile first." };

  const [idDoc, eduDoc] = await Promise.all([hasDoc(user.id, "NATIONAL_ID"), hasDoc(user.id, "EDUCATION")]);
  const completeness = caregiverCompleteness({
    serviceTypes: dbUser.caregiverProfile.serviceTypes,
    yearsExperience: dbUser.caregiverProfile.yearsExperience,
    hourlyRateCents: dbUser.caregiverProfile.hourlyRateCents,
    tagline: dbUser.caregiverProfile.tagline,
    bio: dbUser.caregiverProfile.bio,
    languages: dbUser.caregiverProfile.languages,
    skills: dbUser.caregiverProfile.skills,
    educationLevel: dbUser.caregiverProfile.educationLevel,
    emergencyName: dbUser.caregiverProfile.emergencyName,
    emergencyPhone: dbUser.caregiverProfile.emergencyPhone,
    bankName: dbUser.caregiverProfile.bankName,
    bankAccountNumber: dbUser.caregiverProfile.bankAccountNumber,
    phone: dbUser.phone,
    city: dbUser.city,
    avatarKey: dbUser.avatarKey,
    hasNationalIdDoc: idDoc,
    hasEducationDoc: eduDoc,
  });

  if (!completeness.canSubmitForReview) {
    return { error: `Missing required items: ${completeness.missing.join(", ")}` };
  }

  await prisma.caregiverProfile.update({
    where: { userId: user.id },
    data: { verification: "SUBMITTED", submittedAt: new Date() },
  });
  await notifyAdmins({
    type: "ACCOUNT_ALERT",
    title: "New verification submission",
    body: `${dbUser.firstName} ${dbUser.lastName} submitted documents for review.`,
    linkUrl: "/admin/verifications",
  });
  await logAudit(user.id, "verification.submitted", "User", user.id);
  revalidatePath("/dashboard/profile");
  return {};
}

export async function updateAccountAction(_prev: unknown, formData: FormData): Promise<{ error?: string; fieldErrors?: Record<string, string>; ok?: boolean }> {
  const user = await requireUser();
  const parsed = parseForm(accountUpdateSchema, formData);
  if (!parsed.ok) return parsed.state;
  await prisma.user.update({ where: { id: user.id }, data: parsed.data });
  await logAudit(user.id, "account.updated", "User", user.id);
  revalidatePath("/dashboard/settings");
  return { ok: true };
}

export async function changePasswordAction(_prev: unknown, formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const user = await requireUser();
  const parsed = parseForm(passwordChangeSchema, formData);
  if (!parsed.ok) return parsed.state;

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!verifyPassword(parsed.data.currentPassword, dbUser.passwordHash)) {
    return { error: "Current password is incorrect." };
  }
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(parsed.data.newPassword) } });
  await logAudit(user.id, "password.changed", "User", user.id);
  return { ok: true };
}

export async function updateAvailabilityAction(_prev: unknown, formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const user = await requireUser();
  if (user.role !== "CAREGIVER") return { error: "Only caregivers manage availability." };
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(String(formData.get("rules") ?? "[]"));
  } catch {
    return { error: "Malformed availability payload." };
  }
  const parsed = availabilityUpdateSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid availability." };
  }
  await replaceRules(user.id, parsed.data);
  revalidatePath("/dashboard/availability");
  return { ok: true };
}

export async function addBlockAction(_prev: unknown, formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const user = await requireUser();
  if (user.role !== "CAREGIVER") return { error: "Only caregivers manage time off." };
  const parsed = parseForm(blockCreateSchema, formData);
  if (!parsed.ok) return parsed.state;
  await addBlock({
    caregiverId: user.id,
    startAt: new Date(parsed.data.startAt),
    endAt: new Date(parsed.data.endAt),
    reason: parsed.data.reason || undefined,
  });
  revalidatePath("/dashboard/availability");
  return { ok: true };
}

export async function removeBlockAction(blockId: string): Promise<{ error?: string; ok?: boolean }> {
  const user = await requireUser();
  await removeBlock(user.id, blockId);
  revalidatePath("/dashboard/availability");
  return { ok: true };
}
