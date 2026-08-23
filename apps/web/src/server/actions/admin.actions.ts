"use server";

import { revalidatePath } from "next/cache";
import {
  verificationDecisionSchema,
  documentDecisionSchema,
  userAdminActionSchema,
  reportTriageSchema,
} from "@adera/validation";
import { requireAdmin } from "@/server/auth/guards";
import { errorMessage } from "./helpers";
import * as admin from "@/server/services/admin.service";
import * as reports from "@/server/services/reports.service";
import { refundByAdmin } from "@/server/services/payments.service";

export async function decideVerificationAction(_prev: unknown, formData: FormData) {
  const user = await requireAdmin();
  const parsed = verificationDecisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await admin.decideVerification(user.id, parsed.data);
    revalidatePath("/admin/verifications");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function decideDocumentAction(_prev: unknown, formData: FormData) {
  const user = await requireAdmin();
  const parsed = documentDecisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await admin.decideDocument(user.id, parsed.data);
    revalidatePath("/admin/verifications");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function userAdminAction(_prev: unknown, formData: FormData) {
  const user = await requireAdmin();
  const parsed = userAdminActionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await admin.setUserStatus(user.id, parsed.data);
    revalidatePath("/admin/users");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function triageReportAction(_prev: unknown, formData: FormData) {
  const user = await requireAdmin();
  const parsed = reportTriageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await reports.triageReport(user.id, parsed.data);
    revalidatePath("/admin/reports");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function releasePayoutAction(payoutId: string) {
  const user = await requireAdmin();
  try {
    await admin.releasePayout(user.id, payoutId);
    revalidatePath("/admin/payments");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function releaseDuePayoutsAction() {
  const user = await requireAdmin();
  await admin.releaseDuePayouts(user.id);
  revalidatePath("/admin/payments");
  return {};
}

export async function adminRefundAction(bookingId: string) {
  const user = await requireAdmin();
  try {
    await refundByAdmin(user.id, bookingId);
    revalidatePath("/admin/payments");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function adminCloseJobAction(jobId: string, reason: string) {
  const user = await requireAdmin();
  try {
    await adminCloseJobWrapper(user.id, jobId, reason);
    revalidatePath("/admin/jobs");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

async function adminCloseJobWrapper(adminId: string, jobId: string, reason: string) {
  const { adminCloseJob } = await import("@/server/services/jobs.service");
  await adminCloseJob(adminId, jobId, reason);
}
