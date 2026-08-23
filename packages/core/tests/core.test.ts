import { describe, it, expect } from "vitest";
import { checkConflicts, overlaps, transition, canTransition } from "../src/booking";
import { quote, formatETB } from "../src/money";
import { caregiverCompleteness, isParentOnboarded } from "../src/profile";
import { can, canViewPrivateDocuments, publicNameForCaregiver } from "../src/permissions";
import { DomainError } from "../src/errors";

const T = (iso: string) => new Date(iso);
const NOW = T("2026-08-20T10:00:00Z");

const weekdayRules = [1, 2, 3, 4, 5].map((weekday) => ({
  weekday,
  startMinute: 8 * 60,
  endMinute: 18 * 60,
}));

describe("booking conflict engine", () => {
  const base = {
    rules: weekdayRules,
    now: NOW,
    minLeadMinutes: 120,
  };

  it("allows a clean future slot inside availability", () => {
    const conflicts = checkConflicts({
      ...base,
      requested: { startAt: T("2026-08-24T09:00:00Z"), endAt: T("2026-08-24T13:00:00Z") },
    });
    expect(conflicts).toEqual([]);
  });

  it("rejects invalid ranges", () => {
    const conflicts = checkConflicts({
      ...base,
      requested: { startAt: T("2026-08-24T15:00:00Z"), endAt: T("2026-08-24T13:00:00Z") },
    });
    expect(conflicts[0]?.code).toBe("INVALID_RANGE");
  });

  it("enforces minimum lead time", () => {
    const conflicts = checkConflicts({
      ...base,
      requested: { startAt: T("2026-08-20T11:00:00Z"), endAt: T("2026-08-20T14:00:00Z") },
    });
    expect(conflicts[0]?.code).toBe("TOO_SOON");
  });

  it("detects double booking against confirmed commitments", () => {
    const conflicts = checkConflicts({
      ...base,
      requested: { startAt: T("2026-08-24T12:00:00Z"), endAt: T("2026-08-24T16:00:00Z") },
      busy: [{ id: "b1", startAt: T("2026-08-24T14:00:00Z"), endAt: T("2026-08-24T17:00:00Z") }],
    });
    expect(conflicts.some((c) => c.code === "DOUBLE_BOOKED")).toBe(true);
  });

  it("treats back-to-back bookings as non-conflicting", () => {
    const conflicts = checkConflicts({
      ...base,
      requested: { startAt: T("2026-08-24T09:00:00Z"), endAt: T("2026-08-24T13:00:00Z") },
      busy: [{ id: "b1", startAt: T("2026-08-24T13:00:00Z"), endAt: T("2026-08-24T16:00:00Z") }],
    });
    expect(conflicts).toEqual([]);
  });

  it("flags blocked periods with reason", () => {
    const conflicts = checkConflicts({
      ...base,
      requested: { startAt: T("2026-08-24T09:00:00Z"), endAt: T("2026-08-24T13:00:00Z") },
      blocks: [
        { startAt: T("2026-08-24T00:00:00Z"), endAt: T("2026-08-25T00:00:00Z"), reason: "Family event" },
      ],
    });
    const blocked = conflicts.find((c) => c.code === "BLOCKED");
    expect(blocked?.detail).toContain("Family event");
  });

  it("rejects time outside weekly availability", () => {
    const saturday = T("2026-08-22T10:00:00Z"); // Saturday (UTC)
    expect(saturday.getUTCDay()).toBe(6);
    const conflicts = checkConflicts({
      ...base,
      requested: { startAt: saturday.toISOString(), endAt: T("2026-08-22T12:00:00Z").toISOString() },
    });
    expect(conflicts.some((c) => c.code === "OUTSIDE_AVAILABILITY")).toBe(true);
  });

  it("supports split-day rules (morning + evening only)", () => {
    const rules = [
      { weekday: 1, startMinute: 480, endMinute: 720 },
      { weekday: 1, startMinute: 900, endMinute: 1140 },
    ];
    const ok = checkConflicts({
      ...base,
      rules,
      requested: { startAt: T("2026-08-24T08:30:00Z"), endAt: T("2026-08-24T11:30:00Z") },
    });
    expect(ok).toEqual([]);
    const bad = checkConflicts({
      ...base,
      rules,
      requested: { startAt: T("2026-08-24T07:00:00Z"), endAt: T("2026-08-24T09:00:00Z") },
    });
    expect(bad.some((c) => c.code === "OUTSIDE_AVAILABILITY")).toBe(true);
  });

  it("handles ranges spanning midnight across days", () => {
    const rules = [
      { weekday: 1, startMinute: 0, endMinute: 1440 },
      { weekday: 2, startMinute: 0, endMinute: 600 },
    ];
    const conflicts = checkConflicts({
      ...base,
      rules,
      requested: {
        startAt: T("2026-08-24T20:00:00Z"),
        endAt: T("2026-08-25T09:00:00Z"),
      },
    });
    expect(conflicts.filter((c) => c.code === "OUTSIDE_AVAILABILITY")).toHaveLength(0);
  });

  it("overlaps util is strict on boundaries", () => {
    expect(
      overlaps(
        { startAt: T("2026-01-01T09:00:00Z"), endAt: T("2026-01-01T12:00:00Z") },
        { startAt: T("2026-01-01T12:00:00Z"), endAt: T("2026-01-01T14:00:00Z") },
      ),
    ).toBe(false);
    expect(
      overlaps(
        { startAt: T("2026-01-01T09:00:00Z"), endAt: T("2026-01-01T12:00:00Z") },
        { startAt: T("2026-01-01T11:59:59Z"), endAt: T("2026-01-01T14:00:00Z") },
      ),
    ).toBe(true);
  });
});

describe("booking state machine", () => {
  it("auto-approves booking on successful payment (ACCEPTED → PAID)", () => {
    expect(transition("ACCEPTED", "payment_succeeded")).toEqual({ to: "PAID" });
  });

  it("refunds when a paid booking is cancelled", () => {
    expect(transition("PAID", "parent_cancel")).toEqual({ to: "CANCELLED", sideEffect: "REFUND" });
  });

  it("rejects illegal transitions", () => {
    expect(() => transition("REQUESTED", "payment_succeeded")).toThrow(DomainError);
    expect(() => transition("COMPLETED", "start_service")).toThrow(DomainError);
    expect(canTransition("REQUESTED", "caregiver_accept")).toBe(true);
    expect(canTransition("REQUESTED", "complete_service")).toBe(false);
  });

  it("walks the full happy path", () => {
    let status = "REQUESTED" as const;
    status = transition(status, "caregiver_accept").to;
    status = transition(status, "payment_succeeded").to;
    status = transition(status, "start_service").to;
    status = transition(status, "complete_service").to;
    expect(status).toBe("COMPLETED");
  });
});

describe("money", () => {
  it("rounds up to half hours and applies the service fee", () => {
    const q = quote({ durationMinutes: 130, rateCents: 35000 });
    expect(q.billableMinutes).toBe(150);
    expect(q.subtotalCents).toBe(Math.round((150 / 60) * 35000));
    expect(q.feeCents).toBe(Math.round(q.subtotalCents * 0.12));
    expect(q.totalCents).toBe(q.subtotalCents + q.feeCents);
  });

  it("formats ETB without trailing zeros by default", () => {
    expect(formatETB(35000)).toMatch(/ETB 350/);
    expect(formatETB(123456, { decimals: true })).toMatch(/ETB 1,234\.56/);
  });
});

describe("profile completeness", () => {
  it("blocks submission until critical fields exist", () => {
    const partial = caregiverCompleteness({ bio: "", serviceTypes: [], hourlyRateCents: 0 });
    expect(partial.canSubmitForReview).toBe(false);
    expect(partial.percent).toBeLessThan(50);

    const complete = caregiverCompleteness({
      phone: "+251911000000",
      city: "Addis Ababa",
      avatarKey: "k",
      serviceTypes: ["NANNY"],
      yearsExperience: 3,
      hourlyRateCents: 20000,
      tagline: "Caring nanny in Bole",
      bio: "x".repeat(100),
      languages: ["Amharic"],
      skills: ["a", "b"],
      emergencyName: "n",
      emergencyPhone: "p",
      bankName: "CBE",
      bankAccountNumber: "1000",
      hasNationalIdDoc: true,
      hasEducationDoc: true,
    });
    expect(complete.canSubmitForReview).toBe(true);
    expect(complete.percent).toBe(100);
  });

  it("requires ID document before parents pass onboarding gate", () => {
    expect(isParentOnboarded({ firstName: "A", lastName: "B", phone: "p", city: "c", addressLine: "a", nationalIdNumber: "id", hasNationalIdDoc: false })).toBe(false);
    expect(isParentOnboarded({ firstName: "A", lastName: "B", phone: "p", city: "c", addressLine: "a", nationalIdNumber: "id", hasNationalIdDoc: true })).toBe(true);
  });
});

describe("permissions", () => {
  it("parents cannot verify caregivers; admins can do everything admin-y", () => {
    expect(can("PARENT", "admin.verify")).toBe(false);
    expect(can("ADMIN", "admin.verify")).toBe(true);
    expect(can("CAREGIVER", "availability.manage")).toBe(true);
    expect(can("PARENT", "availability.manage")).toBe(false);
  });

  it("documents are private to owner + admins", () => {
    expect(canViewPrivateDocuments("PARENT", "u2", "u1")).toBe(false);
    expect(canViewPrivateDocuments("PARENT", "u1", "u1")).toBe(true);
    expect(canViewPrivateDocuments("ADMIN", "admin", "u1")).toBe(true);
  });

  it("masks caregiver last names publicly", () => {
    expect(publicNameForCaregiver("Hanna", "Tesfaye")).toBe("Hanna T.");
  });
});
