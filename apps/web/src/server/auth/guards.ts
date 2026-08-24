import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@adera/core";
import { prisma } from "@adera/database";
import { getSessionUser, type SessionUser } from "./session";

export const getCurrentUser = cache(getSessionUser);

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return user;
}

export async function requireRole(role: Role, next?: string): Promise<SessionUser> {
  const user = await requireUser(next);
  if (user.role !== role) redirect(defaultPathFor(user.role));
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireRole("ADMIN");
  if (!user.emailVerifiedAt) redirect("/verify-email");
  return user;
}

export function defaultPathFor(role: Role): string {
  if (role === "ADMIN") return "/admin";
  return "/dashboard";
}

export async function requireVerifiedEmailUser(next?: string): Promise<SessionUser> {
  const user = await requireUser(next);
  if (!user.emailVerifiedAt) redirect("/verify-email");
  return user;
}

export function emailVerificationError(user: SessionUser): string | null {
  return user.emailVerifiedAt ? null : "Verify your email first — check your inbox or use the resend button on the banner.";
}

export async function requireOnboardedParent(next?: string): Promise<SessionUser & { role: "PARENT" }> {
  const user = await requireRole("PARENT", next);
  const [parentProfile] = await Promise.all([prisma.parentProfile.findUnique({ where: { userId: user.id } })]);
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { nationalIdNumber: true, addressLine: true, city: true },
  });
  const hasIdDoc = Boolean(
    await prisma.document.findFirst({ where: { userId: user.id, type: "NATIONAL_ID", status: { not: "REJECTED" } } }),
  );
  const onboarded = Boolean(parentProfile && dbUser?.addressLine && dbUser.city && hasIdDoc);
  if (!onboarded && !next?.startsWith("/onboarding")) redirect("/onboarding/parent");
  return user as SessionUser & { role: "PARENT" };
}

export async function getCaregiverContext(userId: string) {
  const profile = await prisma.caregiverProfile.findUnique({ where: { userId } });
  if (!profile) redirect("/onboarding/caregiver");
  return profile;
}
