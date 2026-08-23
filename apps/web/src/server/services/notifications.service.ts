import "server-only";
import type { NotificationType } from "@adera/database";
import { prisma } from "@adera/database";
import { queueEmail } from "./email.service";

const EMAIL_WORTHY: ReadonlySet<NotificationType> = new Set([
  "BOOKING_REQUESTED",
  "BOOKING_PAID",
  "BOOKING_COMPLETED",
  "VERIFICATION_UPDATE",
]);

export async function notify(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
  emailTo?: string;
}): Promise<void> {
  await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      linkUrl: input.linkUrl,
    },
  });
  if (input.emailTo && EMAIL_WORTHY.has(input.type)) {
    await queueEmail(input.emailTo, input.title, `${input.body}\n\nOpen Adera: ${process.env.APP_URL ?? ""}${input.linkUrl ?? ""}`);
  }
}

export async function notifyAdmins(input: { type: NotificationType; title: string; body: string; linkUrl?: string }): Promise<void> {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  for (const admin of admins) {
    await notify({ ...input, userId: admin.id });
  }
}

export async function listNotifications(userId: string, limit = 30) {
  return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: limit });
}

export async function unreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markAllRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}

export async function markRead(userId: string, id: string): Promise<void> {
  await prisma.notification.updateMany({ where: { id, userId }, data: { readAt: new Date() } });
}
