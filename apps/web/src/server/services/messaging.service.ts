import "server-only";
import { DomainError, isParticipant } from "@adera/core";
import type { Prisma } from "@adera/database";
import { prisma } from "@adera/database";
import { notify } from "./notifications.service";
import { logAudit } from "./audit.service";

const counterpartSelect = { id: true, firstName: true, lastName: true, avatarKey: true, role: true } as const;

export async function getOrCreateConversation(parentUserId: string, caregiverUserId: string, contextLabel?: string) {
  const existing = await prisma.conversation.findUnique({
    where: { parentUserId_caregiverUserId: { parentUserId, caregiverUserId } },
  });
  if (existing) return existing;
  return prisma.conversation.create({
    data: { parentUserId, caregiverUserId, contextLabel: contextLabel ?? null },
  });
}

export async function sendMessage(senderId: string, input: { conversationId?: string; recipientId?: string; body: string }) {
  let conversationId = input.conversationId ?? null;
  let recipientId = input.recipientId ?? null;

  if (!conversationId && !recipientId) throw new DomainError("BAD_TARGET", "No conversation target.");

  if (!conversationId) {
    const recipient = await prisma.user.findUnique({ where: { id: recipientId! }, select: { id: true, role: true } });
    if (!recipient) throw new DomainError("NOT_FOUND", "Recipient not found.");
    if (recipient.role === "PARENT") {
      const convo = await getOrCreateConversation(recipient.id, senderId);
      conversationId = convo.id;
    } else {
      const convo = await getOrCreateConversation(senderId, recipient.id);
      conversationId = convo.id;
    }
  }

  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conversation || !isParticipant(conversation, senderId)) {
    throw new DomainError("FORBIDDEN", "Not your conversation.");
  }

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: { conversationId: conversation.id, senderId, body: input.body },
    }),
    prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    }),
  ]);

  const recipient = conversation.parentUserId === senderId ? conversation.caregiverUserId : conversation.parentUserId;
  await notify({
    userId: recipient,
    type: "NEW_MESSAGE",
    title: "New message",
    body: input.body.slice(0, 90),
    linkUrl: `/dashboard/messages/${conversation.id}`,
  });
  return message!;
}

export async function listConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ parentUserId: userId }, { caregiverUserId: userId }] },
    orderBy: { lastMessageAt: "desc" },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      parent: { select: counterpartSelect },
      caregiver: { select: counterpartSelect },
    },
    take: 50,
  });

  const unread = await prisma.message.groupBy({
    by: ["conversationId"],
    where: {
      conversation: { OR: [{ parentUserId: userId }, { caregiverUserId: userId }] },
      readAt: null,
      senderId: { not: userId },
    },
    _count: { id: true },
  });
  const unreadMap = new Map(unread.map((u) => [u.conversationId, u._count.id]));

  return conversations.map((c) => ({
    ...c,
    lastMessage: c.messages[0] ?? null,
    unreadCount: unreadMap.get(c.id) ?? 0,
    counterpart: c.parentUserId === userId ? c.caregiver : c.parent,
  }));
}

export async function getThread(conversationId: string, viewerId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: { orderBy: { createdAt: "asc" }, take: 200 },
      parent: { select: counterpartSelect },
      caregiver: { select: counterpartSelect },
    },
  });
  if (!conversation || !isParticipant(conversation, viewerId)) return null;

  await prisma.message.updateMany({
    where: { conversationId, senderId: { not: viewerId }, readAt: null },
    data: { readAt: new Date() },
  });

  return {
    ...conversation,
    counterpart: conversation.parentUserId === viewerId ? conversation.caregiver : conversation.parent,
  };
}

export async function startConversationWithCaregiver(parentId: string, caregiverId: string, body: string, label?: string) {
  const caregiver = await prisma.user.findFirst({
    where: { id: caregiverId, role: "CAREGIVER", status: "ACTIVE" },
    select: { id: true },
  });
  if (!caregiver) throw new DomainError("NOT_FOUND", "Caregiver not available.");
  const conversation = await getOrCreateConversation(parentId, caregiverId, label);
  const message = await sendMessage(parentId, { conversationId: conversation.id, body });
  await logAudit(parentId, "message.sent", "Conversation", conversation.id);
  return { conversationId: conversation.id, message };
}
