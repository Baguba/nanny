"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@adera/database";
import { DomainError } from "@adera/core";
import {
  registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema,
} from "@adera/validation";
import { hashPassword, verifyPassword, generateToken } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { getCurrentUser } from "@/server/auth/guards";
import { rateLimit } from "@/server/rate-limit";
import { queueEmail } from "@/server/services/email.service";
import { parseForm, type ActionState } from "./helpers";

async function clientKey(prefix: string): Promise<string> {
  const h = await headers();
  return `${prefix}:${h.get("x-forwarded-for") ?? "local"}`;
}

export async function registerAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(registerSchema, formData);
  if (!parsed.ok) return parsed.state;
  const input = parsed.data;

  const limited = rateLimit(await clientKey("register"), 5, 60_000);
  if (!limited.ok) return { error: "Too many attempts. Try again shortly." };

  const existing = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) return { error: "An account with this email already exists." };

  const user = await prisma.user.create({
    data: {
      role: input.role,
      email: input.email,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      passwordHash: hashPassword(input.password),
      ...(input.role === "PARENT" ? { parentProfile: { create: {} } } : {}),
    },
  });

  const { token, tokenHash } = generateToken();
  await prisma.verificationToken.create({
    data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash, expiresAt: new Date(Date.now() + 48 * 3_600_000) },
  });
  const verifyUrl = `${process.env.APP_URL ?? ""}/verify-email?token=${token}`;
  await queueEmail(user.email, "Verify your Adera account", `Welcome to Adera! Confirm your email:\n${verifyUrl}`);
  console.log(`[dev] verify link: ${verifyUrl}`);

  await createSession(user.id);
  redirect(input.role === "PARENT" ? "/onboarding/parent" : "/onboarding/caregiver");
}

export async function loginAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(loginSchema, formData);
  if (!parsed.ok) return parsed.state;

  const limited = rateLimit(await clientKey("login"), 8, 60_000);
  if (!limited.ok) return { error: "Too many attempts. Try again in a minute." };

  const nextPath = String(formData.get("next") ?? "");
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return { error: "Incorrect email or password." };
  }
  if (user.status === "SUSPENDED") {
    return { error: "This account is suspended. Contact support@adera.et." };
  }

  await createSession(user.id);
  const target =
    user.role === "ADMIN"
      ? "/admin"
      : nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : "/dashboard";
  redirect(target);
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(forgotPasswordSchema, formData);
  if (!parsed.ok) return parsed.state;
  const limited = rateLimit(await clientKey("forgot"), 4, 300_000);
  if (!limited.ok) return { error: "Too many requests. Try again later." };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const { token, tokenHash } = generateToken();
    await prisma.verificationToken.create({
      data: { userId: user.id, type: "PASSWORD_RESET", tokenHash, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    const resetUrl = `${process.env.APP_URL ?? ""}/reset-password?token=${token}`;
    await queueEmail(user.email, "Reset your Adera password", `Reset link (valid 1 hour):\n${resetUrl}`);
    console.log(`[dev] reset link: ${resetUrl}`);
  }
  return { ok: true };
}

export async function resetPasswordAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(resetPasswordSchema, formData);
  if (!parsed.ok) return parsed.state;

  const tokenHash = generateToken().tokenHash;
  void tokenHash;
  const { sha256 } = await import("@/server/auth/password");
  const record = await prisma.verificationToken.findFirst({
    where: { tokenHash: sha256(parsed.data.token), type: "PASSWORD_RESET", usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!record) return { error: "This reset link is invalid or expired." };

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash: hashPassword(parsed.data.password) } }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: record.userId } }),
  ]);
  redirect("/login?reset=1");
}

export async function verifyEmailAction(token: string): Promise<{ ok: boolean }> {
  if (!token || token.length < 10) return { ok: false };
  const { sha256 } = await import("@/server/auth/password");
  const record = await prisma.verificationToken.findFirst({
    where: { tokenHash: sha256(token), type: "EMAIL_VERIFY", usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!record) return { ok: false };
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  return { ok: true };
}

export async function resendVerificationAction(): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.emailVerifiedAt) return {};
  const limited = rateLimit(`resend:${user.id}`, 3, 300_000);
  if (!limited.ok) return { error: "Please wait before requesting another email." };

  const { token, tokenHash } = generateToken();
  await prisma.verificationToken.create({
    data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash, expiresAt: new Date(Date.now() + 48 * 3_600_000) },
  });
  const verifyUrl = `${process.env.APP_URL ?? ""}/verify-email?token=${token}`;
  await queueEmail(user.email, "Verify your Adera account", `Confirm your email:\n${verifyUrl}`);
  console.log(`[dev] verify link: ${verifyUrl}`);
  return { ok: true };
}
