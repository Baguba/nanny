import "server-only";
import { DomainError } from "@adera/core";
import type { Prisma } from "@adera/database";
import { prisma } from "@adera/database";
import { logAudit } from "./audit.service";
import { notify, notifyAdmins } from "./notifications.service";

export async function metricsOverview() {
  const since = new Date(Date.now() - 14 * 86_400_000);

  const [
    totalParents,
    totalCaregivers,
    verifiedCaregivers,
    pendingVerifications,
    pendingDocs,
    openReports,
    bookingCounts,
    paymentsAgg,
    signups,
    bookingsDaily,
    ratingRows,
    recentUsers,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "PARENT" } }),
    prisma.user.count({ where: { role: "CAREGIVER" } }),
    prisma.caregiverProfile.count({ where: { verification: "VERIFIED" } }),
    prisma.caregiverProfile.count({ where: { verification: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    prisma.document.count({ where: { status: "PENDING" } }),
    prisma.safetyReport.count({ where: { status: { in: ["OPEN", "INVESTIGATING"] } } }),
    prisma.booking.groupBy({ by: ["status"], _count: { id: true } }),
    prisma.payment.aggregate({
      where: { status: "SUCCEEDED" },
      _sum: { amountCents: true },
      _count: { id: true },
    }),
    prisma.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS count
      FROM "User"
      WHERE "createdAt" >= ${since}
      GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ day: Date; count: bigint; gmv: bigint }[]>`
      SELECT date_trunc('day', "requestedAt") AS day,
             COUNT(*)::bigint AS count,
             COALESCE(SUM("totalCents"),0)::bigint AS gmv
      FROM "Booking"
      WHERE "requestedAt" >= ${since}
      GROUP BY 1 ORDER BY 1`,
    prisma.review.groupBy({ by: ["rating"], _count: { id: true }, orderBy: { rating: "asc" } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, firstName: true, lastName: true, role: true, createdAt: true, email: true },
    }),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86_400_000);
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const keyOf = (d: Date) => d.toISOString().slice(0, 10);
  const signupMap = new Map(signups.map((r) => [keyOf(new Date(r.day)), Number(r.count)]));
  const bookingMap = new Map(bookingsDaily.map((r) => [keyOf(new Date(r.day)), r]));
  const label = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(d);

  return {
    totals: {
      parents: totalParents,
      caregivers: totalCaregivers,
      verifiedCaregivers,
      pendingVerifications,
      pendingDocs,
      openReports,
      gmvCents: paymentsAgg._sum.amountCents ?? 0,
      paidBookings: paymentsAgg._count.id ?? 0,
      bookingsByStatus: Object.fromEntries(bookingCounts.map((b) => [b.status, b._count.id])),
    },
    signupSeries: days.map((d) => ({ label: label(d), value: signupMap.get(keyOf(d)) ?? 0 })),
    bookingSeries: days.map((d) => {
      const row = bookingMap.get(keyOf(d));
      return { label: label(d), value: row ? Number(row.count) : 0 };
    }),
    gmvSeries: days.map((d) => {
      const row = bookingMap.get(keyOf(d));
      return { label: label(d), value: row ? Number(row.gmv) / 100 : 0 };
    }),
    ratingsDistribution: ratingRows.map((r) => ({ label: `${r.rating}★`, value: r._count.id })),
    recentUsers,
  };
}

const verificationInclude = {
  user: {
    select: {
      id: true, firstName: true, lastName: true, email: true, phone: true, city: true, subcity: true,
      avatarKey: true, createdAt: true, documents: true,
    },
  },
} satisfies Prisma.CaregiverProfileInclude;

export async function listVerificationQueue(status?: "SUBMITTED" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED") {
  return prisma.caregiverProfile.findMany({
    where: status ? { verification: status } : { verification: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
    include: verificationInclude as never,
    orderBy: { submittedAt: "asc" },
    take: 100,
  }) as unknown as Promise<
    {
      userId: string;
      slug: string;
      verification: string;
      submittedAt: Date | null;
      serviceTypes: string[];
      yearsExperience: number;
      educationLevel: string | null;
      educationDetail: string | null;
      user: {
        id: string; firstName: string; lastName: string; email: string; phone: string | null;
        city: string | null; subcity: string | null; avatarKey: string | null; createdAt: Date;
        documents: { id: string; type: string; label: string | null; storageKey: string; mimeType: string; status: string; notes: string | null }[];
      };
    }[]
  >;
}

export async function decideVerification(
  adminId: string,
  input: { userId: string; decision: "VERIFIED" | "REJECTED"; note?: string },
) {
  if (input.decision === "VERIFIED") {
    const critical = await prisma.document.findMany({
      where: { userId: input.userId, type: { in: ["NATIONAL_ID", "EDUCATION"] } },
      select: { type: true, status: true },
    });
    const hasId = critical.some((d) => d.type === "NATIONAL_ID" && d.status === "APPROVED");
    const hasEdu = critical.some((d) => d.type === "EDUCATION" && d.status === "APPROVED");
    if (!hasId || !hasEdu) {
      throw new DomainError("DOCS_REQUIRED", "Approve the National ID and Education documents before verifying.");
    }
  }

  const profile = await prisma.caregiverProfile.update({
    where: { userId: input.userId },
    data:
      input.decision === "VERIFIED"
        ? { verification: "VERIFIED", verifiedAt: new Date(), verificationNote: input.note || null }
        : { verification: "REJECTED", verificationNote: input.note || null, verifiedAt: null },
  });

  await notify({
    userId: input.userId,
    type: "VERIFICATION_UPDATE",
    title: input.decision === "VERIFIED" ? "You're verified 🎉" : "Verification needs attention",
    body:
      input.decision === "VERIFIED"
        ? "Your profile is now live in search. Families can find and book you."
        : `Your documents need updating. ${input.note ?? ""}`.trim(),
    linkUrl: "/dashboard/profile",
  });
  await logAudit(adminId, `verification.${input.decision.toLowerCase()}`, "User", input.userId, { note: input.note });
  return profile;
}

export async function decideDocument(
  adminId: string,
  input: { documentId: string; decision: "APPROVED" | "REJECTED"; notes?: string },
) {
  const doc = await prisma.document.update({
    where: { id: input.documentId },
    data: {
      status: input.decision,
      reviewedBy: adminId,
      reviewedAt: new Date(),
      notes: input.notes || null,
    },
  });
  await prisma.caregiverProfile.updateMany({
    where: { userId: doc.userId, verification: "SUBMITTED" },
    data: { verification: "UNDER_REVIEW" },
  });
  await logAudit(adminId, `document.${input.decision.toLowerCase()}`, "Document", doc.id, { type: doc.type });
  return doc;
}

export async function setUserStatus(
  adminId: string,
  input: { userId: string; action: "SUSPEND" | "REACTIVATE"; reason?: string },
) {
  const user = await prisma.user.update({
    where: { id: input.userId },
    data: { status: input.action === "SUSPEND" ? "SUSPENDED" : "ACTIVE" },
  });
  if (input.action === "SUSPEND") {
    await prisma.session.deleteMany({ where: { userId: input.userId } });
  }
  await notify({
    userId: input.userId,
    type: "ACCOUNT_ALERT",
    title: input.action === "SUSPEND" ? "Account suspended" : "Account reinstated",
    body: input.reason ?? "",
  });
  await logAudit(adminId, `user.${input.action.toLowerCase()}`, "User", input.userId, { reason: input.reason });
  return user;
}

export async function listUsers(query: { q?: string; role?: string; status?: string }) {
  const where: Prisma.UserWhereInput = {};
  if (query.role && ["PARENT", "CAREGIVER", "ADMIN"].includes(query.role)) where.role = query.role as never;
  if (query.status && ["ACTIVE", "SUSPENDED"].includes(query.status)) where.status = query.status as never;
  if (query.q) {
    where.OR = [
      { firstName: { contains: query.q, mode: "insensitive" } },
      { lastName: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
    ];
  }
  return prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      caregiverProfile: { select: { verification: true, completedBookings: true, ratingCount: true } },
      _count: { select: { bookingsAsParent: true, bookingsAsCaregiver: true } },
    },
  });
}

export async function releaseDuePayouts(actorId: string | null): Promise<number> {
  const due = await prisma.payout.findMany({
    where: { status: "PENDING", scheduledFor: { lte: new Date() } },
    select: { id: true },
  });
  const result = await prisma.payout.updateMany({
    where: { id: { in: due.map((p) => p.id) } },
    data: { status: "RELEASED", releasedAt: new Date() },
  });
  if (result.count > 0) {
    await logAudit(actorId, "payouts.released", "Payout", "batch", { count: result.count });
    await notifyAdmins({ type: "ACCOUNT_ALERT", title: "Payouts released", body: `${result.count} payout(s) sent to bank accounts.` });
  }
  return result.count;
}

export async function releasePayout(adminId: string, payoutId: string) {
  const payout = await prisma.payout.update({
    where: { id: payoutId },
    data: { status: "RELEASED", releasedAt: new Date() },
  });
  await logAudit(adminId, "payout.released", "Payout", payoutId, { amountCents: payout.amountCents });
  return payout;
}

export async function listPayments() {
  return prisma.payment.findMany({
    orderBy: { initiatedAt: "desc" },
    take: 100,
    include: {
      payer: { select: { firstName: true, lastName: true, email: true } },
      booking: { select: { id: true, startAt: true, status: true } },
    },
  });
}

export async function listPayouts() {
  return prisma.payout.findMany({
    orderBy: [{ status: "asc" }, { scheduledFor: "asc" }],
    take: 100,
    include: {
      caregiver: { select: { firstName: true, lastName: true } },
      booking: { select: { startAt: true } },
    },
  });
}
