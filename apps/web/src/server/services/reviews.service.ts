import "server-only";
import { DomainError } from "@adera/core";
import { prisma } from "@adera/database";
import { logAudit } from "./audit.service";
import { notify } from "./notifications.service";

export async function createReview(input: {
  authorId: string;
  bookingId: string;
  rating: number;
  comment: string;
}) {
  const booking = await prisma.booking.findUnique({ where: { id: input.bookingId }, include: { review: true } });
  if (!booking || booking.parentId !== input.authorId) {
    throw new DomainError("NOT_FOUND", "Booking not found.");
  }
  if (booking.status !== "COMPLETED") {
    throw new DomainError("TOO_EARLY", "You can review after the session is completed.");
  }
  if (booking.review) {
    throw new DomainError("ALREADY_REVIEWED", "You already reviewed this session.");
  }

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        bookingId: booking.id,
        authorId: input.authorId,
        caregiverId: booking.caregiverId,
        rating: input.rating,
        comment: input.comment,
      },
    });
    await tx.caregiverProfile.update({
      where: { userId: booking.caregiverId },
      data: {
        ratingSum: { increment: input.rating },
        ratingCount: { increment: 1 },
      },
    });
    return created;
  });

  await notify({
    userId: booking.caregiverId,
    type: "NEW_REVIEW",
    title: `New ${input.rating}★ review`,
    body: input.comment.slice(0, 90),
    linkUrl: "/dashboard/reviews",
  });
  await logAudit(input.authorId, "review.created", "Review", review.id, { rating: input.rating });
  return review;
}

export async function replyToReview(caregiverId: string, reviewId: string, reply: string) {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review || review.caregiverId !== caregiverId) {
    throw new DomainError("NOT_FOUND", "Review not found.");
  }
  if (review.reply) throw new DomainError("ALREADY_REPLIED", "You already replied.");
  const updated = await prisma.review.update({
    where: { id: reviewId },
    data: { reply, repliedAt: new Date() },
  });
  await notify({
    userId: updated.authorId,
    type: "REVIEW_REPLY",
    title: "The caregiver replied to your review",
    body: reply.slice(0, 90),
    linkUrl: "/dashboard/bookings",
  });
  return updated;
}

export async function listReviewsForCaregiver(caregiverUserId: string) {
  return prisma.review.findMany({
    where: { caregiverId: caregiverUserId },
    orderBy: { createdAt: "desc" },
    include: { author: { select: { firstName: true } }, booking: { select: { serviceType: true } } },
    take: 50,
  });
}

export async function listReviewsByParent(parentId: string) {
  return prisma.review.findMany({
    where: { authorId: parentId },
    orderBy: { createdAt: "desc" },
    include: {
      caregiver: { select: { firstName: true, lastName: true, caregiverProfile: { select: { slug: true } } } },
    },
    take: 50,
  });
}
