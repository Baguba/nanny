export const ADDIS_SUBCITIES = [
  "Bole",
  "Yeka",
  "Kirkos",
  "Arada",
  "Gullele",
  "Lideta",
  "Nifas Silk-Lafto",
  "Kolfe Keranio",
  "Akaky Kaliti",
  "Addis Ketema",
] as const;

export const LANGUAGES = ["Amharic", "English", "Afaan Oromo", "Tigrigna", "Guragigna", "French", "Arabic"] as const;

export const SKILL_SUGGESTIONS: Record<"NANNY" | "HOUSEMAID", string[]> = {
  NANNY: [
    "Newborn care", "Toddler care", "Homework help", "First aid certified", "CPR certified",
    "Montessori method", "Sleep training", "Cooking (kid-friendly)", "Outdoor play", "Special needs experience",
    "Bilingual education", "Tutoring (math)", "Learning through play",
  ],
  HOUSEMAID: [
    "Deep cleaning", "Laundry & ironing", "Ethiopian cooking", "Meal prep", "Organisation",
    "Grocery shopping", "Elderly companionship", "Pet care", "Windows & floors", "Household management",
    "Market shopping", "Childcare support",
  ],
};

export const SERVICE_META: Record<string, { label: string; blurb: string; emoji: string }> = {
  NANNY: {
    label: "Nanny & childcare",
    blurb: "Patient, vetted caregivers for babies, toddlers and school-age kids.",
    emoji: "🧸",
  },
  HOUSEMAID: {
    label: "Housekeeping",
    blurb: "Reliable home help — cleaning, laundry, cooking, errands.",
    emoji: "🏡",
  },
};

export function formatETB(cents: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(cents / 100);
}

export function formatDate(d: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
}

export function formatDateTime(d: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

export function timeRange(start: Date | string, end: Date | string): string {
  const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${f.format(new Date(start))} – ${f.format(new Date(end))}`;
}

export function minutesLabel(m: number): string {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h === 0) return `${mm}m`;
  if (mm === 0) return `${h}h`;
  return `${h}h ${mm}m`;
}

export function relativeTime(d: Date | string): string {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(d);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
