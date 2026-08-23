import type { Metadata } from "next";
import { BadgeCheck, HandCoins, CalendarClock, Star } from "lucide-react";
import { LinkButton, SectionHeading } from "@adera/ui/primitives";

export const metadata: Metadata = {
  title: "Become a caregiver on Adera",
  description:
    "Earn with families who value your work. Verified profiles, fair rates you set, secure payouts to your bank — nanny and housemaid jobs across Addis Ababa.",
};

export default function BecomeCaregiverPage() {
  return (
    <div>
      <section className="grain relative overflow-hidden bg-pine-950 py-20 text-center text-cream-50">
        <div
          aria-hidden
          className="absolute -left-32 top-0 h-96 w-96 rounded-full opacity-25"
          style={{ background: "radial-gradient(closest-side, #3f805f, transparent)" }}
        />
        <div className="relative mx-auto max-w-2xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay-300">For nannies &amp; housemaids</p>
          <h1 className="mt-4 font-display text-4xl font-medium leading-tight sm:text-5xl">
            Your work is skilled. Start getting paid like it.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-cream-100/70">
            Set your own rate. Choose your hours. Get verified once — then let families come to you.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton href="/register?role=CAREGIVER" size="lg" variant="secondary">Start my application</LinkButton>
            <LinkButton href="/search" size="lg" variant="outline" className="border-cream-50/30 text-cream-50 hover:border-cream-50/60">See who&rsquo;s already here</LinkButton>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <SectionHeading align="center" title="Why caregivers join Adera" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: <HandCoins />, title: "Guaranteed payment", body: "Funds are held before your session starts. No more chasing families after a long day." },
            { icon: <BadgeCheck />, title: "The verified badge", body: "One ID check puts you ahead of word-of-mouth searching — families filter for verified only." },
            { icon: <CalendarClock />, title: "Your calendar rules", body: "Set weekly hours and block time off. The system blocks double-bookings for you." },
            { icon: <Star />, title: "Reviews build your career", body: "Every session adds a review. Top-rated caregivers get featured on the homepage." },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-pine-900/10 bg-white/85 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-clay-50 text-clay-600">{f.icon}</span>
              <h3 className="mt-3 text-sm font-semibold text-pine-950">{f.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-pine-900/60">{f.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-3xl bg-pine-900/[0.04] p-8 sm:p-10">
          <h2 className="font-display text-2xl font-semibold text-pine-950">What verification needs from you</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              "A clear photo of your national ID",
              "Education or training document",
              "Emergency contact details",
              "Bank account for payouts (CBE, Awash, Dashen…)",
              "A short bio about how you work",
              "Two skills at minimum — cooking, newborn care, anything real",
            ].map((item, i) => (
              <li key={item} className="flex gap-3 text-sm text-pine-950/80">
                <span className="font-display font-semibold text-clay-500">{i + 1}.</span> {item}
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-pine-900/55">Review usually takes under 24 hours. We&rsquo;ll notify you the moment you&rsquo;re live.</p>
        </div>
      </section>
    </div>
  );
}
