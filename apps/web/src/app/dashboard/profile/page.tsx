import { redirect } from "next/navigation";
import { Badge, Card, Stars, VerifiedTick } from "@adera/ui/primitives";
import { requireRole } from "@/server/auth/guards";
import { prisma } from "@adera/database";
import { caregiverCompleteness } from "@adera/core";

export const dynamic = "force-dynamic";

const STATUS_COPY: Record<string, { tone: "green" | "amber" | "red" | "neutral"; title: string; body: string }> = {
  VERIFIED: { tone: "green", title: "Verified & live", body: "Families can find and book you in search." },
  SUBMITTED: { tone: "amber", title: "Submitted — under review", body: "Our team is checking your documents (usually < 24h)." },
  UNDER_REVIEW: { tone: "amber", title: "Documents being reviewed", body: "Almost there — we'll notify you the moment you're live." },
  REJECTED: { tone: "red", title: "Action needed", body: "Please update the flagged items below and resubmit." },
};

export default async function CaregiverProfilePage() {
  const user = await requireRole("CAREGIVER", "/dashboard/profile");
  if (!user.emailVerifiedAt) redirect("/verify-email");

  const profile = await prisma.caregiverProfile.findUnique({ where: { userId: user.id } });
  if (!profile) redirect("/onboarding/caregiver");

  const dbUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { phone: true, city: true, avatarKey: true, documents: true },
  });

  const completeness = caregiverCompleteness({
    serviceTypes: profile.serviceTypes,
    yearsExperience: profile.yearsExperience,
    hourlyRateCents: profile.hourlyRateCents,
    tagline: profile.tagline,
    bio: profile.bio,
    languages: profile.languages,
    skills: profile.skills,
    educationLevel: profile.educationLevel,
    emergencyName: profile.emergencyName,
    emergencyPhone: profile.emergencyPhone,
    bankName: profile.bankName,
    bankAccountNumber: profile.bankAccountNumber,
    phone: dbUser.phone,
    city: dbUser.city,
    avatarKey: dbUser.avatarKey,
    hasNationalIdDoc: dbUser.documents.some((d) => d.type === "NATIONAL_ID" && d.status !== "REJECTED"),
    hasEducationDoc: dbUser.documents.some((d) => d.type === "EDUCATION" && d.status !== "REJECTED"),
  });

  const status = STATUS_COPY[profile.verification] ?? STATUS_COPY.DRAFT!;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">My caregiver profile</h1>
      </header>

      {/* Verification status banner */}
      <Card className={`flex flex-wrap items-center justify-between gap-4 border p-5 ${
        status.tone === "green" ? "border-emerald-200 bg-emerald-50/60"
          : status.tone === "red" ? "border-red-200 bg-red-50/60"
          : "border-amber-200 bg-amber-50/60"}`}>
        <div>
          <p className="flex items-center gap-2 font-display text-lg font-semibold text-pine-950">
            {status.tone === "green" && <VerifiedTick className="h-5 w-5" />}
            {status.title}
          </p>
          <p className="mt-0.5 text-sm text-pine-900/65">{status.body}</p>
          {(profile.verification === "DRAFT" || profile.verification === "REJECTED") &&
            completeness.missing.length > 0 && (
              <ul className="mt-2 list-inside list-disc text-[13px] text-red-800">
                {completeness.missing.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
        </div>
        {(profile.verification === "DRAFT" || profile.verification === "REJECTED") && (
          <a href="/onboarding/caregiver" className="inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50 hover:bg-pine-800">
            {profile.verification === "REJECTED" ? "Fix & resubmit" : "Complete application"}
          </a>
        )}
      </Card>

      {/* Live preview of what families see */}
      <Card className="p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-pine-900/50">What families see</h2>

        <div className="mt-4 rounded-2xl border border-pine-900/10 bg-white p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 font-display text-xl font-semibold text-pine-950">
                {user.firstName} {user.lastName.charAt(0)}.
                {profile.verification === "VERIFIED" && <VerifiedTick />}
              </p>
              <p className="mt-1 text-sm text-pine-900/55">{dbUser.city ?? "Addis Ababa"} · {profile.yearsExperience}+ yrs</p>
              <p className="mt-2 text-[15px] text-pine-950/85">{profile.tagline || <em className="text-pine-900/40">Add a headline in your application…</em>}</p>
            </div>
            <p className="shrink-0 font-display text-2xl font-semibold">ETB {Math.round(profile.hourlyRateCents / 100).toLocaleString()}<span className="text-xs font-normal text-pine-900/50">/hr</span></p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {profile.serviceTypes.map((t) => (
              <Badge key={t} tone="green">{t === "NANNY" ? "Nanny" : "Housekeeping"}</Badge>
            ))}
            <Stars
              value={profile.ratingCount > 0 ? Math.round((profile.ratingSum / profile.ratingCount) * 10) / 10 : 0}
              count={profile.ratingCount}
            />
          </div>
        </div>

        {/* Completeness meter */}
        <div className="mt-6">
          <div className="flex items-baseline justify-between">
            <p className="text-sm font-semibold text-pine-950">Profile strength</p>
            <p className="font-display text-xl font-semibold text-clay-500">{completeness.percent}%</p>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-pine-900/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-clay-400 to-pine-700 transition-all"
              style={{ width: `${completeness.percent}%` }}
            />
          </div>
          {completeness.missing.length > 0 ? (
            <p className="mt-2 text-[13px] text-pine-900/55">
              To reach 100%: {completeness.missing.slice(0, 4).join(", ")}
              {completeness.missing.length > 4 ? ` +${completeness.missing.length - 4} more` : ""}.
            </p>
          ) : (
            <p className="mt-2 text-[13px] font-medium text-emerald-700">Complete — nice work!</p>
          )}
        </div>

        <a href="/onboarding/caregiver" className="mt-5 inline-flex h-10 items-center rounded-xl border border-pine-900/20 px-4 text-sm font-medium text-pine-900 transition hover:border-pine-900/50">
          Edit my details
        </a>
      </Card>

      {/* Documents */}
      <Card className="p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-pine-900/50">Verification documents</h2>
        <ul className="mt-3 space-y-2">
          {dbUser.documents.length === 0 && (
            <li className="rounded-xl border border-dashed border-pine-900/20 px-4 py-6 text-center text-sm text-pine-900/50">
              No documents uploaded yet.
            </li>
          )}
          {dbUser.documents.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream-100/70 px-4 py-3">
              <span className="text-sm font-medium text-pine-950">
                {d.type === "NATIONAL_ID" ? "National ID" : d.type === "EDUCATION" ? "Education document" : d.label ?? d.type}
                {d.notes && <span className="ml-2 text-xs text-pine-900/55">— {d.notes}</span>}
              </span>
              <Badge tone={d.status === "APPROVED" ? "green" : d.status === "REJECTED" ? "red" : "amber"}>{d.status}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
