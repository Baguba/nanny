import { DomainError } from "./errors";

export type BookingStatus =
  | "REQUESTED"
  | "ACCEPTED"
  | "PAID"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "DECLINED"
  | "CANCELLED"
  | "DISPUTED";

export type BookingEvent =
  | "caregiver_accept"
  | "caregiver_decline"
  | "parent_cancel"
  | "caregiver_cancel"
  | "payment_succeeded"
  | "payment_failed"
  | "start_service"
  | "complete_service"
  | "dispute"
  | "resolve_dispute_complete"
  | "resolve_dispute_cancelled";

export const ACTIVE_STATUSES: BookingStatus[] = ["REQUESTED", "ACCEPTED", "PAID", "IN_PROGRESS"];
export const BLOCKING_STATUSES: BookingStatus[] = ["ACCEPTED", "PAID", "IN_PROGRESS"];

const TRANSITIONS: Record<BookingStatus, Partial<Record<BookingEvent, { to: BookingStatus; sideEffect?: "REFUND" }>>> = {
  REQUESTED: {
    caregiver_accept: { to: "ACCEPTED" },
    caregiver_decline: { to: "DECLINED" },
    parent_cancel: { to: "CANCELLED" },
  },
  ACCEPTED: {
    payment_succeeded: { to: "PAID" },
    payment_failed: { to: "ACCEPTED" },
    parent_cancel: { to: "CANCELLED" },
    caregiver_cancel: { to: "CANCELLED" },
  },
  PAID: {
    start_service: { to: "IN_PROGRESS" },
    parent_cancel: { to: "CANCELLED", sideEffect: "REFUND" },
    caregiver_cancel: { to: "CANCELLED", sideEffect: "REFUND" },
    dispute: { to: "DISPUTED" },
  },
  IN_PROGRESS: {
    complete_service: { to: "COMPLETED" },
    dispute: { to: "DISPUTED" },
  },
  COMPLETED: {},
  DECLINED: {},
  CANCELLED: {},
  DISPUTED: {
    resolve_dispute_complete: { to: "COMPLETED" },
    resolve_dispute_cancelled: { to: "CANCELLED", sideEffect: "REFUND" },
  },
};

export function transition(
  from: BookingStatus,
  event: BookingEvent,
): { to: BookingStatus; sideEffect?: "REFUND" } {
  const next = TRANSITIONS[from]?.[event];
  if (!next) {
    throw new DomainError(
      "INVALID_BOOKING_TRANSITION",
      `Cannot apply "${event}" to a ${from} booking.`,
    );
  }
  return next;
}

export function canTransition(from: BookingStatus, event: BookingEvent): boolean {
  return Boolean(TRANSITIONS[from]?.[event]);
}

// ── Availability & conflict engine ───────────────────────────────────────────

export interface IntervalLike {
  startAt: Date | string;
  endAt: Date | string;
}

export interface WeeklyRule {
  weekday: number;
  startMinute: number;
  endMinute: number;
}

export type ConflictCode =
  | "INVALID_RANGE"
  | "TOO_SOON"
  | "DOUBLE_BOOKED"
  | "BLOCKED"
  | "OUTSIDE_AVAILABILITY";

export interface Conflict {
  code: ConflictCode;
  detail?: string;
}

const MIN = 60_000;

function toDate(v: Date | string): Date {
  return typeof v === "string" ? new Date(v) : v;
}

export function overlaps(a: IntervalLike, b: IntervalLike): boolean {
  const aS = toDate(a.startAt).getTime();
  const aE = toDate(a.endAt).getTime();
  const bS = toDate(b.startAt).getTime();
  const bE = toDate(b.endAt).getTime();
  return aS < bE && bS < aE;
}

function daySegments(startAt: Date, endAt: Date): { weekday: number; fromMin: number; toMin: number; dateKey: string }[] {
  const segments: { weekday: number; fromMin: number; toMin: number; dateKey: string }[] = [];
  let cursorMs = startAt.getTime();
  while (cursorMs < endAt.getTime()) {
    const cursor = new Date(cursorMs);
    const dayEndMs = Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate() + 1);
    const segEndMs = Math.min(dayEndMs, endAt.getTime());
    const segEnd = new Date(segEndMs);
    const endMinuteOfDay = segEnd.getUTCHours() * 60 + segEnd.getUTCMinutes();
    segments.push({
      weekday: cursor.getUTCDay(),
      fromMin: cursor.getUTCHours() * 60 + cursor.getUTCMinutes(),
      toMin: endMinuteOfDay === 0 && segEndMs === dayEndMs ? 1440 : endMinuteOfDay,
      dateKey: `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}-${cursor.getUTCDate()}`,
    });
    if (segEndMs >= endAt.getTime()) break;
    cursorMs = dayEndMs;
  }
  return segments;
}

// Availability wall-clock values (rules & blocks & requests) are interpreted
// in UTC so behaviour is identical across deployment regions.

export function checkConflicts(input: {
  requested: IntervalLike;
  rules: WeeklyRule[];
  blocks?: (IntervalLike & { reason?: string | null })[];
  busy?: (IntervalLike & { id?: string })[];
  now?: Date;
  minLeadMinutes?: number;
}): Conflict[] {
  const conflicts: Conflict[] = [];
  const startAt = toDate(input.requested.startAt);
  const endAt = toDate(input.requested.endAt);
  const now = input.now ?? new Date();
  const lead = input.minLeadMinutes ?? 120;

  if (!(startAt < endAt)) {
    return [{ code: "INVALID_RANGE", detail: "End must be after start." }];
  }
  if (startAt.getTime() - now.getTime() < lead * MIN) {
    return [{ code: "TOO_SOON", detail: `Bookings need at least ${lead / 60}h notice.` }];
  }

  for (const b of input.busy ?? []) {
    if (overlaps(input.requested, b)) {
      conflicts.push({ code: "DOUBLE_BOOKED", detail: `Overlaps an existing commitment${b.id ? ` (${b.id})` : ""}.` });
    }
  }

  for (const block of input.blocks ?? []) {
    if (overlaps(input.requested, block)) {
      conflicts.push({
        code: "BLOCKED",
        detail: block.reason ? `Caregiver is unavailable: ${block.reason}.` : "Caregiver blocked this time.",
      });
    }
  }

  const rulesByDay = new Map<number, WeeklyRule[]>();
  for (const r of input.rules) {
    const list = rulesByDay.get(r.weekday) ?? [];
    list.push(r);
    rulesByDay.set(r.weekday, list);
  }
  for (const seg of daySegments(startAt, endAt)) {
    const rules = (rulesByDay.get(seg.weekday) ?? []).slice().sort((a, b) => a.startMinute - b.startMinute);
    let coveredTo = seg.fromMin;
    for (const r of rules) {
      if (r.endMinute <= coveredTo) continue;
      if (r.startMinute > coveredTo) break;
      coveredTo = Math.max(coveredTo, r.endMinute);
      if (coveredTo >= seg.toMin) break;
    }
    if (coveredTo < seg.toMin) {
      conflicts.push({
        code: "OUTSIDE_AVAILABILITY",
        detail: `Outside the caregiver's weekly availability on day ${seg.dateKey}.`,
      });
    }
  }

  return conflicts;
}
