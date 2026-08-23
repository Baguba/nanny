import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Role } from "@adera/core";
import { prisma } from "@adera/database";
import { generateToken, sha256 } from "./password";

const COOKIE_NAME = "adera_session";
const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
  avatarKey: string | null;
  emailVerifiedAt: Date | null;
  status: string;
}

async function loadSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          firstName: true,
          lastName: true,
          avatarKey: true,
          emailVerifiedAt: true,
          status: true,
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) return null;
  if (session.user.status === "SUSPENDED") return null;

  return {
    id: session.user.id,
    email: session.user.email,
    role: session.user.role,
    firstName: session.user.firstName,
    lastName: session.user.lastName,
    avatarKey: session.user.avatarKey,
    emailVerifiedAt: session.user.emailVerifiedAt,
    status: session.user.status,
  };
}

export const getSessionUser = cache(loadSessionUser);
export const getCurrentUser = cache(loadSessionUser);

export async function createSession(userId: string, userAgent?: string): Promise<void> {
  const { token, tokenHash } = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await prisma.session.create({
    data: { userId, tokenHash, expiresAt, userAgent: userAgent?.slice(0, 250) },
  });
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  jar.delete(COOKIE_NAME);
}
