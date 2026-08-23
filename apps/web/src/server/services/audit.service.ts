import "server-only";
import { prisma } from "@adera/database";

export async function logAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  meta?: Record<string, unknown>,
): Promise<void> {
  try {
    await prisma.auditLog.create({ data: { actorId, action, entityType, entityId, meta: meta as never } });
  } catch (err) {
    console.error("[audit] failed", err);
  }
}

export async function recentAudit(limit = 20) {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { actor: { select: { firstName: true, lastName: true, role: true } } },
  });
}
