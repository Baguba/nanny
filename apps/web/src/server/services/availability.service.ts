import "server-only";
import { prisma } from "@adera/database";
import type { WeeklyRule } from "@adera/core";
import type { z } from "zod";
import type { availabilityUpdateSchema } from "@adera/validation";
import { logAudit } from "./audit.service";

export async function getAvailability(caregiverUserId: string) {
  const [rules, blocks] = await Promise.all([
    prisma.availabilityRule.findMany({
      where: { caregiverProfileId: caregiverUserId },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
    }),
    prisma.availabilityBlock.findMany({
      where: { caregiverProfileId: caregiverUserId, endAt: { gt: new Date() } },
      orderBy: { startAt: "asc" },
    }),
  ]);
  return {
    rules: rules.map((r) => ({ weekday: r.weekday, startMinute: r.startMinute, endMinute: r.endMinute })) as WeeklyRule[],
    blocks,
  };
}

export async function replaceRules(
  caregiverUserId: string,
  input: z.infer<typeof availabilityUpdateSchema>,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.availabilityRule.deleteMany({ where: { caregiverProfileId: caregiverUserId } });
    if (input.rules.length > 0) {
      await tx.availabilityRule.createMany({
        data: input.rules.map((r) => ({ ...r, caregiverProfileId: caregiverUserId })),
      });
    }
  });
  await logAudit(caregiverUserId, "availability.updated", "CaregiverProfile", caregiverUserId, {
    ruleCount: input.rules.length,
  });
}

export async function addBlock(input: { caregiverId: string; startAt: Date; endAt: Date; reason?: string }) {
  return prisma.availabilityBlock.create({
    data: {
      caregiverProfileId: input.caregiverId,
      startAt: input.startAt,
      endAt: input.endAt,
      reason: input.reason || null,
    },
  });
}

export async function removeBlock(caregiverId: string, blockId: string) {
  await prisma.availabilityBlock.deleteMany({ where: { id: blockId, caregiverProfileId: caregiverId } });
}
