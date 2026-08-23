import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth/guards";
import { getCurrentUser } from "@/server/auth/guards";
import { ParentOnboardingForm } from "./form";

export const metadata: Metadata = { title: "Parent onboarding" };
export const dynamic = "force-dynamic";

export default async function ParentOnboardingPage() {
  const user = await requireUser();
  if (user.role !== "PARENT") redirect("/dashboard");

  const dbUser = await getCurrentUser();
  void dbUser;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay-600">Welcome · step 1 of 1</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pine-950 sm:text-4xl">
        Set up your family profile
      </h1>
      <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-pine-900/65">
        Caregivers see your first name and neighbourhood before accepting a booking — and our team verifies your ID
        before you can send requests. This takes two minutes.
      </p>
      <div className="mt-8">
        <ParentOnboardingForm />
      </div>
    </div>
  );
}
