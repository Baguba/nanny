import { z } from "zod";

// ── Primitives ───────────────────────────────────────────────────────────────

export const cuid = z.string().min(1).max(64);
export const phoneET = z
  .string()
  .regex(/^(\+251|0)(9|7)\d{8}$/, "Use an Ethiopian mobile number, e.g. +251911234567");
export const passwordSchema = z
  .string()
  .min(10, "At least 10 characters")
  .regex(/[a-zA-Z]/, "Include a letter")
  .regex(/[0-9]/, "Include a number");
export const serviceType = z.enum(["NANNY", "HOUSEMAID"]);
export const etbRate = z.coerce
  .number()
  .int("Whole birr")
  .min(50, "Minimum ETB 50/hr")
  .max(2000, "Maximum ETB 2,000/hr")
  .transform((birr) => birr * 100);

const nameField = (label: string) =>
  z.string().trim().min(2, `${label} is required`).max(60);

// ── Auth ─────────────────────────────────────────────────────────────────────

export const registerSchema = z.object({
  firstName: nameField("First name"),
  lastName: nameField("Last name"),
  email: z.string().email().toLowerCase(),
  phone: phoneET,
  password: passwordSchema,
  role: z.enum(["PARENT", "CAREGIVER"]),
  acceptTerms: z.union([z.literal(true), z.literal("true")], { errorMap: () => ({ message: "You must accept the terms" }) }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({ email: z.string().email().toLowerCase() });

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: passwordSchema,
});

// ── Onboarding: parent ───────────────────────────────────────────────────────

export const parentOnboardingSchema = z.object({
  city: z.string().min(2).default("Addis Ababa"),
  subcity: z.string().min(2),
  addressLine: z.string().trim().min(5, "Give a landmark or street").max(160),
  nationalIdNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9 /-]{5,19}$/, "Enter a valid Ethiopian ID number"),
  childrenCount: z.coerce.number().int().min(0).max(15).optional(),
  emergencyName: z.string().trim().max(80).optional().or(z.literal("")),
  emergencyPhone: phoneET.optional().or(z.literal("")),
});
export type ParentOnboardingInput = z.infer<typeof parentOnboardingSchema>;

// ── Onboarding: caregiver ────────────────────────────────────────────────────

export const caregiverStepSchemas = {
  basics: z.object({
    serviceTypes: z.array(serviceType).min(1, "Pick at least one service"),
    yearsExperience: z.coerce.number().int().min(0).max(50),
    hourlyRateCents: etbRate.optional(),
  }),
  profile: z.object({
    tagline: z.string().trim().min(10).max(90),
    bio: z.string().trim().min(80, "Tell families at least a few sentences (80+ chars)").max(2000),
    languages: z.array(z.string().min(1)).min(1, "Add at least one language"),
    skills: z.array(z.string().trim().min(2)).min(2, "Add at least two skills"),
  }),
  education: z.object({
    educationLevel: z.enum(["Primary", "High school", "Certificate", "Diploma", "Bachelor's degree", "Other"]),
    educationDetail: z.string().trim().min(4).max(300),
  }),
  contact: z.object({
    emergencyName: z.string().trim().min(3).max(80),
    emergencyPhone: phoneET,
  }),
  payout: z.object({
    bankName: z.string().trim().min(2),
    bankAccountName: z.string().trim().min(3),
    bankAccountNumber: z.string().trim().regex(/^\d{8,20}$/, "Enter the account number digits only"),
  }),
} as const;

export type CaregiverBasicsInput = z.infer<typeof caregiverStepSchemas.basics>;
export type CaregiverProfileInput = z.infer<typeof caregiverStepSchemas.profile>;
export type CaregiverEducationInput = z.infer<typeof caregiverStepSchemas.education>;
export type CaregiverContactInput = z.infer<typeof caregiverStepSchemas.contact>;
export type CaregiverPayoutInput = z.infer<typeof caregiverStepSchemas.payout>;

// ── Profile updates ──────────────────────────────────────────────────────────

export const accountUpdateSchema = z.object({
  firstName: nameField("First name").optional(),
  lastName: nameField("Last name").optional(),
  phone: phoneET.optional(),
  city: z.string().trim().min(2).max(60).optional(),
  subcity: z.string().trim().min(2).max(60).optional().or(z.literal("")),
  addressLine: z.string().trim().min(5).max(160).optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

// ── Availability ─────────────────────────────────────────────────────────────

export const availabilityRuleSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
  })
  .refine((r) => r.endMinute > r.startMinute, { message: "End must be after start" })
  .refine((r) => r.endMinute - r.startMinute >= 60, { message: "Blocks must be at least one hour" });

export const availabilityUpdateSchema = z.object({
  rules: z.array(availabilityRuleSchema).max(112),
});

export const blockCreateSchema = z
  .object({
    startAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
    endAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
    reason: z.string().trim().max(140).optional().or(z.literal("")),
  })
  .refine((b) => new Date(b.endAt) > new Date(b.startAt), { message: "End must be after start" });

// ── Bookings ─────────────────────────────────────────────────────────────────

export const bookingCreateSchema = z
  .object({
    caregiverId: cuid,
    serviceType,
    startAt: z.string().min(10),
    endAt: z.string().min(10),
    notes: z.string().trim().max(600).optional().or(z.literal("")),
  })
  .refine((v) => new Date(v.endAt) > new Date(v.startAt), { message: "End must be after start" });
export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;

export const reviewCreateSchema = z.object({
  bookingId: cuid,
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(20, "Share a bit more detail (20+ chars)").max(1200),
});

export const reviewReplySchema = z.object({
  reviewId: cuid,
  reply: z.string().trim().min(5).max(800),
});

// ── Jobs ─────────────────────────────────────────────────────────────────────

export const jobPostCreateSchema = z
  .object({
    title: z.string().trim().min(10).max(120),
    description: z.string().trim().min(40).max(3000),
    serviceType,
    city: z.string().trim().min(2).default("Addis Ababa"),
    subcity: z.string().trim().min(2),
    startAt: z.string().min(4).optional().or(z.literal("")),
    scheduleNote: z.string().trim().max(140).optional().or(z.literal("")),
    budgetMinBirr: z.coerce.number().int().min(30).max(2000).optional(),
    budgetMaxBirr: z.coerce.number().int().min(30).max(2000).optional(),
  })
  .refine(
    (v) => v.budgetMinBirr === undefined || v.budgetMaxBirr === undefined || v.budgetMaxBirr >= v.budgetMinBirr,
    { message: "Max budget must be ≥ min budget" },
  );
export type JobPostCreateInput = z.infer<typeof jobPostCreateSchema>;

export const jobApplicationSchema = z.object({
  jobId: cuid,
  coverNote: z.string().trim().min(30, "Introduce yourself in at least 30 characters").max(1500),
  proposedRateBirr: z.coerce.number().int().min(30).max(2000).optional(),
});

export const applicationRespondSchema = z.object({
  applicationId: cuid,
  status: z.enum(["SHORTLISTED", "REJECTED", "HIRED"]),
});

// ── Messaging ────────────────────────────────────────────────────────────────

export const messageSendSchema = z.object({
  conversationId: cuid.optional(),
  recipientId: cuid.optional(),
  body: z.string().trim().min(1, "Write a message").max(4000),
});

// ── Safety reports ───────────────────────────────────────────────────────────

export const reportCreateSchema = z.object({
  targetType: z.enum(["USER", "BOOKING", "MESSAGE", "JOB_POST", "PROFILE"]),
  targetId: cuid,
  category: z.enum([
    "CHILD_SAFETY",
    "HARASSMENT",
    "INAPPROPRIATE_CONDUCT",
    "PAYMENT_FRAUD",
    "IMPERSONATION",
    "FALSE_INFORMATION",
    "OTHER",
  ]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  description: z.string().trim().min(30, "Describe what happened (30+ chars)").max(4000),
});
export type ReportCreateInput = z.infer<typeof reportCreateSchema>;

// ── Admin ────────────────────────────────────────────────────────────────────

export const verificationDecisionSchema = z.object({
  userId: cuid,
  decision: z.enum(["VERIFIED", "REJECTED"]),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const documentDecisionSchema = z.object({
  documentId: cuid,
  decision: z.enum(["APPROVED", "REJECTED"]),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const userAdminActionSchema = z.object({
  userId: cuid,
  action: z.enum(["SUSPEND", "REACTIVATE"]),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

export const reportTriageSchema = z.object({
  reportId: cuid,
  status: z.enum(["OPEN", "INVESTIGATING", "RESOLVED", "DISMISSED"]),
  resolutionNotes: z.string().trim().max(2000).optional().or(z.literal("")),
});

// ── Search ───────────────────────────────────────────────────────────────────

export const searchQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  type: serviceType.optional(),
  subcity: z.string().trim().max(60).optional(),
  language: z.string().trim().max(40).optional(),
  maxRateBirr: z.coerce.number().int().min(30).max(2000).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  verifiedOnly: z.coerce.boolean().optional(),
  sort: z.enum(["recommended", "rating", "rate_asc", "experience"]).default("recommended"),
  page: z.coerce.number().int().min(1).max(200).default(1),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;
