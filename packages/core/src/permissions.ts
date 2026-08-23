export type Role = "PARENT" | "CAREGIVER" | "ADMIN";

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<string>> = {
  PARENT: new Set([
    "profile.edit",
    "booking.create",
    "booking.cancel",
    "booking.pay",
    "booking.dispute",
    "review.create",
    "favourite.manage",
    "message.send",
    "job.create",
    "job.close",
    "application.respond",
    "report.create",
    "notification.read",
  ]),
  CAREGIVER: new Set([
    "profile.edit.caregiver",
    "availability.manage",
    "booking.respond",
    "booking.cancel",
    "booking.start",
    "booking.complete",
    "booking.dispute",
    "review.reply",
    "message.send",
    "job.apply",
    "report.create",
    "notification.read",
    "payout.view",
  ]),
  ADMIN: new Set([
    "admin.dashboard",
    "admin.verify",
    "admin.users",
    "admin.reports",
    "admin.payments",
    "admin.payouts.release",
    "admin.jobs",
    "admin.documents.read",
    "admin.emails.read",
    "document.read.any",
    "message.moderate",
  ]),
};

export function can(role: Role, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function assertCan(role: Role, permission: string): void {
  if (!can(role, permission)) {
    throw new Error(`Forbidden: role ${role} cannot ${permission}`);
  }
}

export function isParticipant(
  conversation: { parentUserId: string; caregiverUserId: string },
  userId: string,
): boolean {
  return conversation.parentUserId === userId || conversation.caregiverUserId === userId;
}

export function canViewPrivateDocuments(
  viewerRole: Role,
  viewerId: string,
  ownerId: string,
): boolean {
  return viewerRole === "ADMIN" || viewerId === ownerId;
}

export function publicNameForCaregiver(firstName: string, lastName: string): string {
  return `${firstName} ${lastName.charAt(0)}.`;
}
