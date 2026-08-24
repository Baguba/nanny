import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@adera/database";
import { requireUser } from "@/server/auth/guards";
import { CaregiverWizard } from "./wizard";

export const metadata: Metadata = { title: "Caregiver onboarding" };
export const dynamic = "force-dynamic";

export default async function CaregiverOnboardingPage() {
  const user = await requireUser();
  if (user.role !== "CAREGIVER") redirect("/dashboard");

  const [dbUser, profile] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id } }),
    prisma.caregiverProfile.findUnique({ where: { userId: user.id } }),
  ]);
  const docs = await prisma.document.findMany({
    where: { userId: user.id, type: { in: ["NATIONAL_ID", "EDUCATION"] }, status: { not: "REJECTED" } },
    select: { type: true },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay-600">Caregiver application</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pine-950 sm:text-4xl">
        Build a profile families trust
      </h1>
      <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-pine-900/65">
        Six short steps. Your details stay private — families only see what you&rsquo;d want them to see. After you
        submit, our team verifies your documents (usually under 24 hours) and your profile goes live.
      </p>
      <div className="mt-8">
        <CaregiverWizard
          initial={{
            firstName: dbUser.firstName,
            hasIdDoc: docs.some((d) => d.type === "NATIONAL_ID"),
            hasEduDoc: docs.some((d) => d.type === "EDUCATION"),
            verification: profile?.verification ?? null,
            profile: {
              serviceTypes: profile?.serviceTypes ?? [],
              yearsExperience: profile?.yearsExperience ?? 1,
              hourlyRateBirr: profile ? Math.round(profile.hourlyRateCents / 100) : 150,
              tagline: profile?.tagline ?? "",
              bio: profile?.bio ?? "",
              languages: profile?.languages ?? [],
              skills: profile?.skills ?? [],
              educationLevel: profile?.educationLevel ?? "",
              educationDetail: profile?.educationDetail ?? "",
            },
            contact: {
              emergencyName: profile?.emergencyName ?? "",
              emergencyPhone: profile?.emergencyPhone ?? "",
            },
            payout: {
              bankName: profile?.bankName ?? "",
              bankAccountName: profile?.bankAccountName ?? "",
              bankAccountNumber: profile?.bankAccountNumber ?? "",
            },
          }}
        />
      </div>
    </div>
  );
}
