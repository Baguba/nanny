export interface CaregiverCompletenessInput {
  serviceTypes?: string[];
  yearsExperience?: number;
  hourlyRateCents?: number;
  tagline?: string | null;
  bio?: string;
  languages?: string[];
  skills?: string[];
  educationLevel?: string | null;
  emergencyName?: string | null;
  emergencyPhone?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  phone?: string | null;
  city?: string | null;
  avatarKey?: string | null;
  hasNationalIdDoc?: boolean;
  hasEducationDoc?: boolean;
}

export interface CompletenessResult {
  percent: number;
  missing: string[];
  canSubmitForReview: boolean;
}

const CHECKS: { label: string; test: (c: CaregiverCompletenessInput) => boolean; weight: number }[] = [
  { label: "Phone number", test: (c) => Boolean(c.phone), weight: 8 },
  { label: "City", test: (c) => Boolean(c.city), weight: 6 },
  { label: "Profile photo", test: (c) => Boolean(c.avatarKey), weight: 8 },
  { label: "At least one service type", test: (c) => (c.serviceTypes?.length ?? 0) > 0, weight: 10 },
  { label: "Years of experience", test: (c) => (c.yearsExperience ?? 0) >= 0 && c.yearsExperience !== undefined, weight: 6 },
  { label: "Hourly rate", test: (c) => (c.hourlyRateCents ?? 0) > 0, weight: 10 },
  { label: "Tagline", test: (c) => Boolean(c.tagline && c.tagline.length >= 10), weight: 8 },
  { label: "Bio (80+ characters)", test: (c) => (c.bio?.length ?? 0) >= 80, weight: 12 },
  { label: "Languages", test: (c) => (c.languages?.length ?? 0) > 0, weight: 6 },
  { label: "Skills", test: (c) => (c.skills?.length ?? 0) >= 2, weight: 6 },
  { label: "Emergency contact", test: (c) => Boolean(c.emergencyName && c.emergencyPhone), weight: 6 },
  { label: "Bank details for payouts", test: (c) => Boolean(c.bankName && c.bankAccountNumber), weight: 6 },
  { label: "National ID document", test: (c) => Boolean(c.hasNationalIdDoc), weight: 4 },
  { label: "Education document", test: (c) => Boolean(c.hasEducationDoc), weight: 4 },
];

export function caregiverCompleteness(input: CaregiverCompletenessInput): CompletenessResult {
  const missing: string[] = [];
  let score = 0;
  let total = 0;
  const criticalMissing: string[] = [];
  for (const check of CHECKS) {
    total += check.weight;
    if (check.test(input)) {
      score += check.weight;
    } else {
      missing.push(check.label);
      if (
        check.label === "Bio (80+ characters)" ||
        check.label === "At least one service type" ||
        check.label === "Hourly rate" ||
        check.label === "National ID document" ||
        check.label === "Education document"
      ) {
        criticalMissing.push(check.label);
      }
    }
  }
  return {
    percent: Math.round((score / total) * 100),
    missing,
    canSubmitForReview: criticalMissing.length === 0,
  };
}

export interface ParentOnboardingCheck {
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  city?: string | null;
  addressLine?: string | null;
  avatarKey?: string | null;
  nationalIdNumber?: string | null;
  hasNationalIdDoc?: boolean;
}

export function isParentOnboarded(p: ParentOnboardingCheck): boolean {
  return Boolean(
    p.firstName &&
      p.lastName &&
      p.phone &&
      p.city &&
      p.addressLine &&
      p.nationalIdNumber &&
      p.hasNationalIdDoc,
  );
}
