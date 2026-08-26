import "server-only";
import { DomainError, BLOCKING_STATUSES, checkConflicts, quote, transition } from "@adera/core";
import "server-only";
import type { BookingStatus, ServiceType, NotificationType } from "@adera/database";
import { prisma } from "@adera/database";
import { logAudit } from "./audit.service";
import { notify } from "./notifications.service";
import { getOrCreateConversation } from "./messaging.service";

const caregiverInclude = {
  caregiver: { select: { id: true, firstName: true, lastName: true, avatarKey: true } },
  parent: { select: { id: true, firstName: true, lastName: true, avatarKey: true } },
} as const;

export async function createBooking(input: {
  parentId: string;
  caregiverId: string;
  serviceType: ServiceType;
  startAt: Date;
  endAt: Date;
  notes?: string;
}): Promise<{ bookingId: string }> {
  const caregiver = await prisma.user.findFirst({
    where: {
      id: input.caregiverId,
      role: "CAREGIVER",
      status: "ACTIVE",
      caregiverProfile: { verification: "VERIFIED" },
    },
    include: { caregiverProfile: true },
  });
  if (!caregiver?.caregiverProfile) {
    throw new DomainError("CAREGIVER_UNAVAILABLE", "This caregiver is not accepting bookings.");
  }
  if (caregiver.caregiverProfile.userId === input.parentId) {
    throw new DomainError("INVALID_TARGET", "You cannot book yourself.");
  }

  const parent = await prisma.user.findUniqueOrThrow({
    where: { id: input.parentId },
    select: { addressLine: true, subcity: true, city: true },
  });

  const [rules, blocks, busyRows] = await Promise.all([
    prisma.availabilityRule.findMany({ where: { caregiverProfileId: caregiver.id } }),
    prisma.availabilityBlock.findMany({ where: { caregiverProfileId: caregiver.id, endAt: { gt: new Date() } } }),
    prisma.booking.findMany({
      where: { caregiverId: caregiver.id, status: { in: BLOCKING_STATUSES as string[] as BookingStatus[] } },
      select: { id: true, startAt: true, endAt: true },
    }),
  ]);

  const conflicts = checkConflicts({
    requested: { startAt: input.startAt, endAt: input.endAt },
    rules: rules.map((r) => ({ weekday: r.weekday, startMinute: r.startMinute, endMinute: r.endMinute })),
    blocks,
    busy: busyRows,
    minLeadMinutes: 120,
  });
  if (conflicts.length > 0) {
    throw new DomainError("BOOKING_CONFLICT", conflicts.map((c) => c.detail ?? c.code).join(" "));
  }

  const durationMinutes = Math.round((input.endAt.getTime() - input.startAt.getTime()) / 60_000);
  if (durationMinutes < 60 || durationMinutes > 12 * 60) {
    throw new DomainError("BAD_DURATION", "Bookings must be between 1 and 12 hours.");
  }

  const q = quote({ durationMinutes, rateCents: caregiver.caregiverProfile.hourlyRateCents });

  const booking = await prisma.booking.create({
    data: {
      parentId: input.parentId,
      caregiverId: caregiver.id,
      serviceType: input.serviceType,
      startAt: input.startAt,
      endAt: input.endAt,
      durationMinutes,
      rateCents: caregiver.caregiverProfile.hourlyRateCents,
      subtotalCents: q.subtotalCents,
      feeCents: q.feeCents,
      totalCents: q.totalCents,
      notes: input.notes || null,
      addressLine: parent.addressLine ?? ([parent.subcity, parent.city].filter(Boolean).join(", ") || null),
    },
  });

  await getOrCreateConversation(input.parentId, caregiver.id, "Booking enquiry");
  await notify({
    userId: caregiver.id,
    type: "BOOKING_REQUESTED",
    title: "New booking request",
    body: `${new Date(input.startAt).toDateString()}, ${Math.round(durationMinutes / 60)}h — review and respond.`,
    linkUrl: `/dashboard/bookings/${booking.id}`,
  });
  await logAudit(input.parentId, "booking.created", "Booking", booking.id, { startAt: input.startAt });
  return { bookingId: booking.id };
}

export async function respondToBooking(caregiverId: string, bookingId: string, accept: boolean, reason?: string) {
  const booking = await getOwnedBooking(bookingId, caregiverId, "caregiver");
  const next = transition(booking.status as BookingStatus, accept ? "caregiver_accept" : "caregiver_decline");
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: next.to,
      respondedAt: new Date(),
      declineReason: accept ? null : reason || null,
    },
  });
  await notify({
    userId: updated.parentId,
    type: accept ? "BOOKING_ACCEPTED" : "BOOKING_DECLINED",
    title: accept ? "Your booking was accepted" : "Booking declined",
    body: accept
      ? "Great news! Complete payment to lock in this time."
      : `The caregiver can't take this request. ${reason ?? ""}`.trim(),
    linkUrl: `/dashboard/bookings/${updated.id}`,
  });
  await logAudit(caregiverId, accept ? "booking.accepted" : "booking.declined", "Booking", booking.id);
  return updated;
}

export async function cancelBooking(actorId: string, actorRole: "PARENT" | "CAREGIVER", bookingId: string, reason?: string) {
  const booking = await getOwnedBooking(bookingId, actorId, actorRole.toLowerCase() as "parent" | "caregiver");
  const event = actorRole === "PARENT" ? "parent_cancel" : "caregiver_cancel";
  const next = transition(booking.status as BookingStatus, event);
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: next.to, cancelledAt: new Date(), cancelReason: reason || null },
  });

  if (next.sideEffect === "REFUND") {
    await prisma.payment.updateMany({
      where: { bookingId: booking.id, status: "SUCCEEDED" },
      data: { status: "REFUNDED" },
    });
    await prisma.payout.deleteMany({ where: { bookingId: booking.id, status: "PENDING" } });
  }

  const counterpartId = actorRole === "PARENT" ? updated.caregiverId : updated.parentId;
  await notify({
    userId: counterpartId,
    type: "BOOKING_CANCELLED",
    title: "Booking cancelled",
    body: next.sideEffect === "REFUND" ? "The booking was cancelled; a refund has been issued." : "A booking involving you was cancelled.",
    linkUrl: `/dashboard/bookings/${updated.id}`,
  });
  await logAudit(actorId, "booking.cancelled", "Booking", booking.id, { refund: next.sideEffect === "REFUND" });
  return updated;
}

export async function markPaid(bookingId: string, paymentId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    transition(booking.status as BookingStatus, "payment_succeeded");
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: "PAID", paidAt: new Date(), startedAt: null, completedAt: null, cancelledAt: null, respondedAt: new Date() },
    });
    await tx.payout.upsert({
      where: { bookingId },
      create: {
        bookingId,
        caregiverId: booking.caregiverId,
        amountCents: booking.subtotalCents,
        scheduledFor: new Date(booking.endAt.getTime() + 24 * 3_600_000),
      },
      update: { amountCents: booking.subtotalCents },
    });
  });
  void paymentId;
}

export async function completeLifecycle(
  actorId: string,
  bookingId: string,
  event: "start_service" | "complete_service",
) {
  const booking = await getOwnedBooking(bookingId, actorId, "caregiver");
  const next = transition(booking.status as BookingStatus, event);
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data:
      event === "start_service"
        ? { status: next.to, startedAt: new Date() }
        : { status: next.to, completedAt: new Date() },
  });
  if (event === "complete_service") {
    await prisma.payout.updateMany({
      where: { bookingId: booking.id, status: "PENDING" },
      data: { scheduledFor: new Date(Date.now() + 24 * 3_600_000) },
    });
    await prisma.caregiverProfile.update({
      where: { userId: updated.caregiverId },
      data: { completedBookings: { increment: 1 } },
    });
    await notify({
      userId: updated.parentId,
      type: "BOOKING_COMPLETED",
      title: "Booking completed",
      body: "How did it go? Leave a review to help other families.",
      linkUrl: `/dashboard/bookings/${updated.id}`,
    });
  }
  await notify({
    userId: event === "start_service" ? updated.parentId : updated.caregiverId,
    type: event === "start_service" ? "BOOKING_PAID" : "BOOKING_COMPLETED",
    title: event === "start_service" ? "Care session started" : "Session marked complete",
    body: "",
    linkUrl: `/dashboard/bookings/${updated.id}`,
  });
  await logAudit(actorId, `booking.${event}`, "Booking", booking.id);
  return updated;
}

export async function approveCompletion(actorId: string, bookingId: string): Promise<void> {
  const booking = await getOwnedBooking(bookingId, actorId, "parent");

  if (booking.status !== "COMPLETED") {
    throw new DomainError("INVALID_STATE", `Booking is ${booking.status}, cannot approve completion.`);
  }

  await prisma.$transaction(async (tx) => {
    // Mark payout as released immediately (no 24h wait)
    await tx.payout.updateMany({
      where: { bookingId: booking.id, status: "PENDING" },
      data: {
        status: "RELEASED",
        scheduledFor: new Date(), // release immediately
      },
    });

    // Transition booking to PAID
    await tx.booking.update({
      where: { id: booking.id },
      data: { status: "PAID", paidAt: new Date() },
    });

    // Create notifications directly
    await tx.notification.createMany({
      data: [
        {
          userId: booking.caregiverId,
          type: "PAYOUT_RELEASED" as NotificationType,
          title: "Payment released",
          body: "The parent has approved the completed session. Your payout is being processed.",
          linkUrl: `/dashboard/bookings/${booking.id}`,
        },
        {
          userId: booking.parentId,
          type: "BOOKING_APPROVED" as NotificationType,
          title: "Session approved",
          body: "You've approved the completed session. The caregiver will be paid shortly.",
          linkUrl: `/dashboard/bookings/${booking.id}`,
        },
      ],
    });
  });

  await logAudit(actorId, "booking.approved_completion", "Booking", booking.id);
}

export async function disputeBooking(actorId: string, bookingId: string, reason: string) {
  const booking = await getOwnedBooking(bookingId, actorId, "parent");
  const next = transition(booking.status as BookingStatus, "dispute");
  const updated = await prisma.booking.update({ where: { id: booking.id }, data: { status: next.to } });
  await logAudit(actorId, "booking.disputed", "Booking", booking.id, { reason });
  return updated;
}

async function getOwnedBooking(
  bookingId: string,
  userId: string,
  side: "parent" | "caregiver",
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: caregiverInclude,
  });
  if (!booking) throw new DomainError("NOT_FOUND", "Booking not found.");
  const owned = side === "parent" ? booking.parentId === userId : booking.caregiverId === userId;
  if (!owned) throw new DomainError("FORBIDDEN", "Not your booking.");
  return booking;
}

export async function getBookingForViewer(bookingId: string, viewer: { id: string; role: string }) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      ...caregiverInclude,
      payment: true,
      payout: true,
      review: true,
      caregiver: {
        select: {
          id: true, firstName: true, lastName: true, avatarKey: true,
          caregiverProfile: { select: { slug: true, hourlyRateCents: true, verification: true } },
        },
      },
    },
  });
  if (!booking) return null;
  const isParticipant = booking.parentId === viewer.id || booking.caregiverId === viewer.id;
  if (!isParticipant && viewer.role !== "ADMIN") return null;
  return booking;
}

export async function listBookings(userId: string, side: "parent" | "caregiver", tab?: string) {
  const statuses: Record<string, BookingStatus[]> = {
    upcoming: ["REQUESTED", "ACCEPTED", "PAID"],
    active: ["IN_PROGRESS", "DISPUTED"],
    past: ["COMPLETED", "DECLINED", "CANCELLED"],
  };
  const where = {
    ...(side === "parent" ? { parentId: userId } : { caregiverId: userId }),
    ...(tab && statuses[tab] ? { status: { in: statuses[tab]! } } : {}),
  };
  const rows = await prisma.booking.findMany({
    where,
    orderBy: { startAt: tab === "past" ? "desc" : "asc" },
    include: {
      caregiver: { select: { id: true, firstName: true, lastName: true, avatarKey: true } },
      parent: { select: { id: true, firstName: true, lastName: true, avatarKey: true } },
      payment: { select: { status: true, method: true } },
      review: { select: { id: true } },
    },
    take: 100,
  });
  return rows.sort((a, b) => {
    const rank = (s: string) => (["IN_PROGRESS", "ACCEPTED", "REQUESTED"].includes(s) ? 0 : s === "DISPUTED" ? 0 : s === "PAID" ? 1 : 2);
    return rank(a.status) - rank(b.status);
  });
}
