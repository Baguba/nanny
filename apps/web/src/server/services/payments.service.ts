import "server-only";
import { DomainError } from "@adera/core";
import type { PaymentMethod } from "@adera/database";
import { prisma } from "@adera/database";
import { markPaid } from "./bookings.service";
import { logAudit } from "./audit.service";
import { notify } from "./notifications.service";

export interface CheckoutSession {
  paymentId: string;
  providerRef: string;
  redirectUrl: string;
  method: PaymentMethod;
  amountCents: number;
}

export function isMockMode(): boolean {
  return (process.env.MOCK_PAYMENTS ?? "true") === "true" && process.env.NODE_ENV !== "production";
}

const CHAPA_BASE = "https://api.chapa.co/v1";

export function isChapaEnabled(): boolean {
  return Boolean(process.env.CHAPA_SECRET_KEY);
}

function appUrl(): string {
  const url = process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

async function chapaInitialize(input: {
  providerRef: string;
  booking: { id: string; totalCents: number; caregiverId: string };
  payer: { email: string; firstName: string; lastName: string };
}): Promise<string> {
  const caregiver = await prisma.user.findUnique({
    where: { id: input.booking.caregiverId },
    select: { firstName: true, lastName: true },
  });

  // Chapa is strict about email domains — reject example.com, localhost, etc.
  const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.payer.email) && !input.payer.email.endsWith(".example.com")
    ? input.payer.email
    : "noreply@adera.et";

  const res = await fetch(`${CHAPA_BASE}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: (input.booking.totalCents / 100).toFixed(2),
      currency: "ETB",
      email: input.payer.email,
      first_name: input.payer.firstName,
      last_name: input.payer.lastName,
      tx_ref: input.providerRef,
      callback_url: `${appUrl()}/api/webhooks/payments/chapa`,
      return_url: `${appUrl()}/dashboard/bookings/${input.booking.id}/pay?ref=${encodeURIComponent(input.providerRef)}&chapa=return`,
      customization: {
        title: "Adera session",
        description: `Payment for your session with ${caregiver?.firstName ?? "your caregiver"}.`,
      },
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new DomainError("GATEWAY_ERROR", `Chapa checkout failed (${res.status}). ${detail.slice(0, 200)}`);
  }
  const json = (await res.json()) as { status?: string; data?: { checkout_url?: string } };
  if (!json.data?.checkout_url) {
    throw new DomainError("GATEWAY_ERROR", "Chapa did not return a checkout URL.");
  }
  return json.data.checkout_url;
}

export async function verifyChapaTransaction(providerRef: string): Promise<{ paid: boolean }> {
  if (!isChapaEnabled()) return { paid: false };

  // Chapa may take a few seconds to settle the transaction after redirecting
  // the user back. Retry up to 3 times with a short delay.
  const MAX_RETRIES = 3;
  const DELAY_MS = 2000;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, DELAY_MS));
    }
    const res = await fetch(`${CHAPA_BASE}/transaction/verify/${encodeURIComponent(providerRef)}`, {
      headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` },
    });
    if (!res.ok) continue;
    const json = (await res.json()) as { data?: { status?: string } };
    if (json.data?.status === "success") {
      await handleProviderCallback({ providerRef, outcome: "success", payload: json.data as Record<string, unknown> });
      return { paid: true };
    }
  }
  return { paid: false };
}

// Bulletproof settlement: checks any pending Chapa payment for a booking with
// Chapa's API directly. Called when the parent views the pay page or the
// booking detail page — no dependency on gateway redirect parameters.
export async function settlePendingChapaPayment(bookingId: string): Promise<boolean> {
  if (!isChapaEnabled()) return false;
  const payment = await prisma.payment.findUnique({ where: { bookingId } });
  if (!payment || payment.status !== "INITIATED") return false;
  if (!payment.providerRef) return false;
  const { paid } = await verifyChapaTransaction(payment.providerRef);
  return paid;
}

export async function initiatePayment(input: {
  bookingId: string;
  parentId: string;
  method: PaymentMethod;
}): Promise<CheckoutSession> {
  const booking = await prisma.booking.findUnique({ where: { id: input.bookingId } });
  if (!booking || booking.parentId !== input.parentId) {
    throw new DomainError("NOT_FOUND", "Booking not found.");
  }
  if (booking.status !== "ACCEPTED") {
    throw new DomainError("NOT_PAYABLE", `This booking can't be paid in its current state (${booking.status}).`);
  }

  const existing = await prisma.payment.findUnique({ where: { bookingId: booking.id } });
  if (existing?.status === "SUCCEEDED") {
    throw new DomainError("ALREADY_PAID", "This booking is already paid.");
  }

  const providerRef = `ADERA-${booking.id}-${Date.now().toString(36)}`;
  const payment = await (existing
    ? prisma.payment.update({
        where: { id: existing.id },
        data: { method: input.method, status: "INITIATED", providerRef, failureReason: null },
      })
    : prisma.payment.create({
        data: {
          bookingId: booking.id,
          payerId: input.parentId,
          method: input.method,
          amountCents: booking.totalCents,
          feeCents: booking.feeCents,
          providerRef,
        },
      }));

  await logAudit(input.parentId, "payment.initiated", "Payment", payment.id, { method: input.method });

  // Real PSP: Chapa hosted checkout. Falls back to the local simulated page in dev.
  let redirectUrl = `/dashboard/bookings/${booking.id}/pay?ref=${encodeURIComponent(providerRef)}`;
  if (isChapaEnabled()) {
    const payer = await prisma.user.findUniqueOrThrow({
      where: { id: input.parentId },
      select: { email: true, firstName: true, lastName: true },
    });
    redirectUrl = await chapaInitialize({ providerRef, booking, payer });
  }

  return {
    paymentId: payment.id,
    providerRef,
    redirectUrl,
    method: input.method,
    amountCents: payment.amountCents,
  };
}

export async function handleProviderCallback(input: {
  providerRef: string;
  outcome: "success" | "failure";
  payload?: Record<string, unknown>;
}): Promise<{ bookingId: string; alreadyProcessed: boolean }> {
  const payment = await prisma.payment.findUnique({ where: { providerRef: input.providerRef }, include: { booking: true } });
  if (!payment) throw new DomainError("NOT_FOUND", "Unknown payment reference.");
  if (payment.status === "SUCCEEDED") return { bookingId: payment.bookingId, alreadyProcessed: true };

  if (input.outcome === "failure") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", failureReason: String(input.payload?.reason ?? "Gateway declined") },
    });
    await notify({
      userId: payment.payerId,
      type: "ACCOUNT_ALERT",
      title: "Payment failed",
      body: "Your payment didn't go through. You can try again from the booking page.",
      linkUrl: `/dashboard/bookings/${payment.bookingId}`,
    });
    await logAudit(null, "payment.failed", "Payment", payment.id);
    return { bookingId: payment.bookingId, alreadyProcessed: false };
  }

  await prisma.$transaction(async (tx) => {
    const claim = await tx.payment.updateMany({
      where: { id: payment.id, status: { notIn: ["SUCCEEDED"] as never[] } },
      data: { status: "SUCCEEDED", settledAt: new Date(), payload: (input.payload ?? {}) as never },
    });
    if (claim.count === 0) throw new DomainError("IDEMPOTENT_SKIP", "Already processed");
  });

  // Automatic approval: successful payment instantly confirms the booking.
  await markPaid(payment.bookingId, payment.id);

  const booking = payment.booking;
  const counterpart = await prisma.user.findUnique({ where: { id: booking.caregiverId }, select: { email: true } });
  await notify({
    userId: booking.parentId,
    type: "BOOKING_PAID",
    title: "Booking confirmed",
    body: "Payment received — the time is now locked in for you.",
    linkUrl: `/dashboard/bookings/${payment.bookingId}`,
  });
  await notify({
    userId: booking.caregiverId,
    type: "BOOKING_PAID",
    title: "Booking confirmed & funded",
    body: "Funds are held securely and released after the session completes.",
    linkUrl: `/dashboard/bookings/${payment.bookingId}`,
    emailTo: counterpart?.email,
  });
  await logAudit(null, "payment.succeeded", "Payment", payment.id, { autoApproved: true, method: payment.method });
  return { bookingId: payment.bookingId, alreadyProcessed: false };
}

export async function refundByAdmin(adminId: string, bookingId: string): Promise<void> {
  const result = await prisma.payment.updateMany({
    where: { bookingId, status: "SUCCEEDED" },
    data: { status: "REFUNDED" },
  });
  if (result.count === 0) throw new DomainError("NOT_REFUNDABLE", "No settled payment to refund.");
  await prisma.booking.updateMany({
    where: { id: bookingId, status: { in: ["PAID", "IN_PROGRESS", "DISPUTED"] as never[] } },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: "Refunded by Adera trust & safety" },
  });
  await prisma.payout.deleteMany({ where: { bookingId, status: "PENDING" } });
  await logAudit(adminId, "payment.refunded", "Booking", bookingId);
}
