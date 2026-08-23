import "server-only";
import { DomainError } from "@adera/core";
import type { JobStatus, Prisma } from "@adera/database";
import { prisma } from "@adera/database";
import { logAudit } from "./audit.service";
import { notify, notifyAdmins } from "./notifications.service";

export async function createJobPost(input: {
  parentId: string;
  title: string;
  description: string;
  serviceType: "NANNY" | "HOUSEMAID";
  city: string;
  subcity: string;
  startAt?: Date | null;
  scheduleNote?: string | null;
  budgetMinCents?: number | null;
  budgetMaxCents?: number | null;
}) {
  const job = await prisma.jobPost.create({
    data: {
      parentId: input.parentId,
      title: input.title,
      description: input.description,
      serviceType: input.serviceType,
      city: input.city,
      subcity: input.subcity,
      startAt: input.startAt ?? null,
      scheduleNote: input.scheduleNote || null,
      budgetMinCents: input.budgetMinCents ?? null,
      budgetMaxCents: input.budgetMaxCents ?? null,
    },
  });
  await logAudit(input.parentId, "job.created", "JobPost", job.id);
  return job;
}

export async function closeJobPost(parentId: string, jobId: string) {
  const job = await prisma.jobPost.findUnique({ where: { id: jobId } });
  if (!job || job.parentId !== parentId) throw new DomainError("NOT_FOUND", "Job post not found.");
  const updated = await prisma.jobPost.update({ where: { id: jobId }, data: { status: "CLOSED" } });
  await logAudit(parentId, "job.closed", "JobPost", jobId);
  return updated;
}

export async function listMyJobPosts(parentId: string) {
  return prisma.jobPost.findMany({
    where: { parentId },
    orderBy: { createdAt: "desc" },
    include: { applications: { select: { id: true, status: true } } },
  });
}

export async function browseJobs(filters: { serviceType?: "NANNY" | "HOUSEMAID"; subcity?: string }) {
  const where: Prisma.JobPostWhereInput = { status: "OPEN" as JobStatus };
  if (filters.serviceType) where.serviceType = filters.serviceType;
  if (filters.subcity) where.subcity = { contains: filters.subcity, mode: "insensitive" };
  return prisma.jobPost.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      parent: { select: { firstName: true, lastName: true } },
      applications: { select: { caregiverId: true, status: true } },
      _count: { select: { applications: true } },
    },
    take: 60,
  });
}

export async function getJobForViewer(jobId: string, viewer: { id: string; role: string }) {
  const job = await prisma.jobPost.findUnique({
    where: { id: jobId },
    include: {
      parent: { select: { id: true, firstName: true, lastName: true, avatarKey: true } },
      applications: {
        include: {
          caregiver: {
            select: {
              id: true, firstName: true, lastName: true, avatarKey: true,
              caregiverProfile: { select: { slug: true, yearsExperience: true, ratingSum: true, ratingCount: true, verification: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!job) return null;
  const isOwner = job.parentId === viewer.id;
  if (!isOwner && viewer.role !== "ADMIN") {
    return { ...job, applications: [] };
  }
  return job;
}

export async function applyToJob(caregiverUserId: string, input: { jobId: string; coverNote: string; proposedRateCents?: number }) {
  const profile = await prisma.caregiverProfile.findUnique({ where: { userId: caregiverUserId } });
  if (!profile || profile.verification !== "VERIFIED") {
    throw new DomainError("NOT_VERIFIED", "Your profile must be verified before applying.");
  }
  const job = await prisma.jobPost.findUnique({ where: { id: input.jobId } });
  if (!job || job.status !== "OPEN") throw new DomainError("JOB_CLOSED", "This job is no longer open.");

  const application = await prisma.jobApplication.upsert({
    where: { jobId_caregiverId: { jobId: input.jobId, caregiverId: caregiverUserId } },
    create: {
      jobId: input.jobId,
      caregiverId: caregiverUserId,
      coverNote: input.coverNote,
      proposedRateCents: input.proposedRateCents ?? null,
    },
    update: { coverNote: input.coverNote, proposedRateCents: input.proposedRateCents ?? null, status: "PENDING" },
  });

  await notify({
    userId: job.parentId,
    type: "NEW_JOB_APPLICATION",
    title: "New applicant for your job",
    body: `${input.coverNote.slice(0, 80)}…`,
    linkUrl: `/jobs/${job.id}`,
  });
  await logAudit(caregiverUserId, "job.applied", "JobApplication", application.id);
  return application;
}

export async function respondToApplication(parentId: string, applicationId: string, status: "SHORTLISTED" | "REJECTED" | "HIRED") {
  const application = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    include: { job: true, caregiver: { select: { email: true } } },
  });
  if (!application || application.job.parentId !== parentId) {
    throw new DomainError("NOT_FOUND", "Application not found.");
  }
  if (application.status === "HIRED" && status !== "HIRED") {
    throw new DomainError("INVALID_TRANSITION", "Already hired.");
  }

  const updated = await prisma.jobApplication.update({
    where: { id: applicationId },
    data: { status, respondedAt: new Date() },
  });

  if (status === "HIRED") {
    await prisma.jobPost.update({ where: { id: application.jobId }, data: { status: "FILLED" } });
    await prisma.jobApplication.updateMany({
      where: { jobId: application.jobId, id: { not: applicationId }, status: "PENDING" },
      data: { status: "REJECTED", respondedAt: new Date() },
    });
  }

  await notify({
    userId: application.caregiverId,
    type: "APPLICATION_RESPONSE",
    title:
      status === "HIRED" ? `You were hired for “${application.job.title}”` : status === "SHORTLISTED" ? "You were shortlisted" : "Application update",
    body: status === "HIRED" ? "The family will send a booking request next." : "",
    linkUrl: "/dashboard/jobs",
    emailTo: application.caregiver.email,
  });
  await logAudit(parentId, `application.${status.toLowerCase()}`, "JobApplication", applicationId);
  return updated;
}

export async function listApplicationsForCaregiver(caregiverUserId: string) {
  return prisma.jobApplication.findMany({
    where: { caregiverId: caregiverUserId },
    orderBy: { createdAt: "desc" },
    include: { job: { select: { id: true, title: true, status: true, subcity: true, createdAt: true } } },
    take: 50,
  });
}

export async function adminListJobs(status?: JobStatus) {
  return prisma.jobPost.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    include: { parent: { select: { firstName: true, lastName: true, email: true } }, _count: { select: { applications: true } } },
    take: 100,
  });
}

export async function adminCloseJob(adminId: string, jobId: string, reason: string) {
  const updated = await prisma.jobPost.update({ where: { id: jobId }, data: { status: "CLOSED" } });
  await logAudit(adminId, "admin.job.closed", "JobPost", jobId, { reason });
  await notifyAdmins({ type: "ACCOUNT_ALERT", title: "Job post closed by admin", body: reason, linkUrl: "/admin/jobs" });
  return updated;
}
