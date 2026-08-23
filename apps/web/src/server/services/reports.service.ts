import "server-only";
import { prisma } from "@adera/database";
import type { ReportCategory, ReportSeverity, ReportStatus, ReportTarget } from "@adera/database";
import { logAudit } from "./audit.service";
import { notifyAdmins } from "./notifications.service";

export async function createReport(input: {
  reporterId: string;
  targetType: ReportTarget;
  targetId: string;
  category: ReportCategory;
  severity: ReportSeverity;
  description: string;
}) {
  const report = await prisma.safetyReport.create({ data: input });
  await notifyAdmins({
    type: "ACCOUNT_ALERT",
    title: `New ${input.severity.toLowerCase()} safety report`,
    body: `${input.category.replace(/_/g, " ")} — needs triage.`,
    linkUrl: `/admin/reports/${report.id}`,
  });
  if (input.severity === "CRITICAL") {
    console.warn(`[safety] CRITICAL report ${report.id} raised by ${input.reporterId}`);
  }
  await logAudit(input.reporterId, "report.created", "SafetyReport", report.id, {
    category: input.category,
    severity: input.severity,
  });
  return report;
}

export async function triageReport(
  adminId: string,
  input: { reportId: string; status: ReportStatus; resolutionNotes?: string },
) {
  const data = {
    status: input.status,
    assignedToId: adminId,
    resolutionNotes: input.resolutionNotes || undefined,
    resolvedAt: input.status === "RESOLVED" || input.status === "DISMISSED" ? new Date() : null,
  };
  const updated = await prisma.safetyReport.update({ where: { id: input.reportId }, data });
  await logAudit(adminId, `report.${input.status.toLowerCase()}`, "SafetyReport", updated.id, {
    notes: input.resolutionNotes,
  });
  return updated;
}

export async function listReports(status?: ReportStatus) {
  return prisma.safetyReport.findMany({
    where: status ? { status } : undefined,
    orderBy: [{ severity: "desc" }, { createdAt: "desc" }],
    include: {
      reporter: { select: { firstName: true, lastName: true, email: true, role: true } },
      assignedTo: { select: { firstName: true, lastName: true } },
    },
    take: 100,
  });
}

export async function getReport(id: string) {
  return prisma.safetyReport.findUnique({
    where: { id },
    include: {
      reporter: { select: { id: true, firstName: true, lastName: true, email: true, role: true } },
      assignedTo: { select: { firstName: true, lastName: true } },
    },
  });
}
