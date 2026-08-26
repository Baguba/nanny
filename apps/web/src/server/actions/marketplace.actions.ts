"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ServiceType } from "@adera/database";
import {
  bookingCreateSchema, reviewCreateSchema, reviewReplySchema, messageSendSchema,
  jobPostCreateSchema, jobApplicationSchema, applicationRespondSchema,
  reportCreateSchema,
} from "@adera/validation";
import { requireUser, emailVerificationError } from "@/server/auth/guards";
import { errorMessage } from "./helpers";
import * as bookings from "@/server/services/bookings.service";
import { initiatePayment } from "@/server/services/payments.service";
import { sendMessage, startConversationWithCaregiver } from "@/server/services/messaging.service";
import { createReview, replyToReview } from "@/server/services/reviews.service";
import { toggleFavourite } from "@/server/services/favourites.service";
import { applyToJob, respondToApplication, createJobPost, closeJobPost } from "@/server/services/jobs.service";
import { createReport } from "@/server/services/reports.service";
import { markAllRead } from "@/server/services/notifications.service";

export async function createBookingAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  if (user.role !== "PARENT") return { error: "Only parents can book." };

  const dateStr = String(formData.get("date") ?? "");
  const timeStr = String(formData.get("time") ?? "");
  const durationH = Number(formData.get("durationHours") ?? 0);
  if (!dateStr || !timeStr || !Number.isFinite(durationH) || durationH <= 0) {
    return { error: "Pick a date, start time and duration." };
  }
  const startAt = new Date(`${dateStr}T${timeStr}:00`);
  if (Number.isNaN(startAt.getTime())) return { error: "Invalid date or time." };
  const endAt = new Date(startAt.getTime() + durationH * 3_600_000);

  const parsed = bookingCreateSchema.safeParse({
    caregiverId: formData.get("caregiverId"),
    serviceType: formData.get("serviceType"),
    startAt: startAt.toISOString(),
    endAt: endAt.toISOString(),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid booking details." };

  try {
    const result = await bookings.createBooking({
      parentId: user.id,
      caregiverId: String(formData.get("caregiverId")),
      serviceType: String(formData.get("serviceType")) as ServiceType,
      startAt,
      endAt,
      notes: String(formData.get("notes") ?? "") || undefined,
    });
    revalidatePath("/dashboard/bookings");
    redirect(`/dashboard/bookings/${result.bookingId}`);
  } catch (err) {
    if (err && typeof err === "object" && "digest" in err) throw err;
    return errorMessage(err);
  }
}

export async function respondBookingAction(bookingId: string, accept: boolean, reason?: string) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  try {
    await bookings.respondToBooking(user.id, bookingId, accept, reason);
    revalidatePath(`/dashboard/bookings/${bookingId}`);
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function cancelBookingAction(bookingId: string, reason?: string) {
  const user = await requireUser();
  try {
    await bookings.cancelBooking(user.id, user.role as "PARENT" | "CAREGIVER", bookingId, reason);
    revalidatePath(`/dashboard/bookings/${bookingId}`);
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function lifecycleBookingAction(bookingId: string, event: "start_service" | "complete_service") {
  const user = await requireUser();
  try {
    await bookings.completeLifecycle(user.id, bookingId, event);
    revalidatePath(`/dashboard/bookings/${bookingId}`);
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function disputeBookingAction(bookingId: string, reason: string) {
  const user = await requireUser();
  try {
    await bookings.disputeBooking(user.id, bookingId, reason);
    await createReport({
      reporterId: user.id,
      targetType: "BOOKING",
      targetId: bookingId,
      category: "INAPPROPRIATE_CONDUCT",
      severity: "HIGH",
      description: `Booking dispute: ${reason}`,
    });
    revalidatePath(`/dashboard/bookings/${bookingId}`);
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function approveCompletionAction(bookingId: string) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  if (user.role !== "PARENT") return { error: "Only parents can approve session completion." };
  try {
    await bookings.approveCompletion(user.id, bookingId);
    revalidatePath(`/dashboard/bookings/${bookingId}`);
    return { ok: true };
  } catch (err) {
    return errorMessage(err);
  }
}

export async function payBookingAction(_prev: unknown, formData: FormData): Promise<{ error?: string; redirectUrl?: string }> {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  const method = String(formData.get("method") ?? "TELEBIRR") as never;
  try {
    const session = await initiatePayment({
      bookingId: String(formData.get("bookingId")),
      parentId: user.id,
      method,
    });
    return { redirectUrl: session.redirectUrl };
  } catch (err) {
    return errorMessage(err);
  }
}

export async function mockSettlePaymentAction(providerRef: string): Promise<{ error?: string }> {
  const user = await requireUser();
  const { handleProviderCallback, isMockMode } = await import("@/server/services/payments.service");
  if (!isMockMode()) return { error: "Mock payments are disabled." };
  try {
    await handleProviderCallback({ providerRef, outcome: "success", payload: { simulatedBy: user.id } });
    revalidatePath("/dashboard/bookings");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function toggleFavouriteAction(caregiverId: string): Promise<{ error?: string; state?: "added" | "removed" }> {
  const user = await requireUser();
  if (user.role !== "PARENT") return { error: "Only parents can save favourites." };
  const state = await toggleFavourite(user.id, caregiverId);
  revalidatePath("/dashboard/favourites");
  return { state };
}

export async function createReviewAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  const parsed = reviewCreateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await createReview({ authorId: user.id, ...parsed.data });
    revalidatePath(`/dashboard/bookings/${parsed.data.bookingId}`);
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function replyReviewAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  const parsed = reviewReplySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await replyToReview(user.id, parsed.data.reviewId, parsed.data.reply);
    revalidatePath("/dashboard/reviews");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function sendMessageAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return { error: "Write a message." };
  const conversationId = String(formData.get("conversationId") ?? "") || undefined;
  const recipientId = String(formData.get("recipientId") ?? "") || undefined;
  try {
    await sendMessage(user.id, { conversationId, recipientId, body });
    if (conversationId) revalidatePath(`/dashboard/messages/${conversationId}`);
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function contactCaregiverAction(caregiverId: string, message: string) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  if (user.role !== "PARENT") return { error: "Only parents can message caregivers." };
  try {
    const result = await startConversationWithCaregiver(user.id, caregiverId, message, "Profile enquiry");
    revalidatePath("/dashboard/messages");
    return { conversationId: result.conversationId };
  } catch (err) {
    return errorMessage(err);
  }
}

export async function createJobAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  if (user.role !== "PARENT") return { error: "Only parents post jobs." };
  const raw = Object.fromEntries(formData);
  const parsed = jobPostCreateSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    const job = await createJobPost({
      parentId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      serviceType: parsed.data.serviceType,
      city: parsed.data.city,
      subcity: parsed.data.subcity,
      startAt: parsed.data.startAt ? new Date(parsed.data.startAt) : null,
      scheduleNote: parsed.data.scheduleNote || null,
      budgetMinCents: parsed.data.budgetMinBirr ? parsed.data.budgetMinBirr * 100 : null,
      budgetMaxCents: parsed.data.budgetMaxBirr ? parsed.data.budgetMaxBirr * 100 : null,
    });
    revalidatePath("/dashboard/jobs");
    redirect(`/jobs/${job.id}`);
  } catch (err) {
    if (err && typeof err === "object" && "digest" in err) throw err;
    return errorMessage(err);
  }
}

export async function closeJobAction(jobId: string) {
  const user = await requireUser();
  try {
    await closeJobPost(user.id, jobId);
    revalidatePath("/dashboard/jobs");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function applyToJobAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  if (user.role !== "CAREGIVER") return { error: "Only caregivers can apply." };
  const parsed = jobApplicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await applyToJob(user.id, {
      jobId: parsed.data.jobId,
      coverNote: parsed.data.coverNote,
      proposedRateCents: parsed.data.proposedRateBirr ? parsed.data.proposedRateBirr * 100 : undefined,
    });
    revalidatePath(`/jobs/${parsed.data.jobId}`);
    return { ok: true };
  } catch (err) {
    return errorMessage(err);
  }
}

export async function respondApplicationAction(applicationId: string, status: "SHORTLISTED" | "REJECTED" | "HIRED") {
  const user = await requireUser();
  const notVerified = emailVerificationError(user);
  if (notVerified) return { error: notVerified };
  try {
    await respondToApplication(user.id, applicationId, status);
    revalidatePath("/dashboard/jobs");
    return {};
  } catch (err) {
    return errorMessage(err);
  }
}

export async function createReportAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const parsed = reportCreateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await createReport({ reporterId: user.id, ...parsed.data });
    return { ok: true };
  } catch (err) {
    return errorMessage(err);
  }
}

export async function markNotificationsReadAction() {
  const user = await requireUser();
  await markAllRead(user.id);
  revalidatePath("/dashboard/notifications");
}
