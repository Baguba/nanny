import { redirect } from "next/navigation";
import { prisma } from "@adera/database";
import { requireUser } from "@/server/auth/guards";
import { JobPostForm } from "./job-post-form";

export const dynamic = "force-dynamic";

export default async function NewJobPage() {
  const user = await requireUser("/jobs/new");
  if (user.role !== "PARENT") redirect("/dashboard/jobs");
  if (!user.emailVerifiedAt) redirect("/verify-email");

  const dbUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { city: true, subcity: true, addressLine: true, nationalIdNumber: true },
  });
  const hasIdDoc = Boolean(
    await prisma.document.findFirst({ where: { userId: user.id, type: "NATIONAL_ID", status: { not: "REJECTED" } }, select: { id: true } }),
  );

  if (!dbUser.addressLine || !hasIdDoc) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-semibold text-pine-950">Verify your identity first</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-pine-900/60">
          To keep caregivers safe, only ID-verified parents can post jobs. Complete your parent profile first — it takes
          two minutes.
        </p>
        <a href="/onboarding/parent" className="mt-5 inline-flex h-11 items-center rounded-xl bg-pine-900 px-6 text-sm font-medium text-cream-50 hover:bg-pine-800">
          Complete verification
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay-600">Reverse job post</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pine-950 sm:text-4xl">
        Describe your ideal caregiver
      </h1>
      <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-pine-900/65">
        Verified nannies and housemaids in your area will apply with a personal note and their rate.
      </p>
      <div className="mt-8">
        <JobPostForm defaultCity={dbUser.city ?? "Addis Ababa"} defaultSubcity={dbUser.subcity ?? ""} />
      </div>
    </div>
  );
}
