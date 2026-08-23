import type { Metadata } from "next";
import { LinkButton, SectionHeading } from "@adera/ui/primitives";
import { ShieldCheck, FileSearch, LockKeyhole, MessagesSquare, HandCoins, UserRoundCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Trust & Safety",
  description:
    "How Adera verifies caregivers, protects payments in escrow, and handles safety reports for childcare and home help in Ethiopia.",
};

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <SectionHeading
        eyebrow="Trust & Safety"
        title="Because this is someone's home. And someone's child."
        description="Every product decision at Adera starts with a simple question: would we feel safe using this for our own families? Here is exactly how the platform protects both sides."
      />

      <div className="mt-12 space-y-10">
        <SafetyBlock
          icon={<UserRoundCheck className="h-5 w-5" />}
          title="Human document verification"
          points={[
            "No caregiver appears in search until our team approves their national ID and education documents.",
            "Parents verify their own ID before they can send booking requests — accountability goes both ways.",
            "Documents are stored privately; even other users can never see them.",
          ]}
        />
        <SafetyBlock
          icon={<HandCoins className="h-5 w-5" />}
          title="Escrow-style payments"
          points={[
            `Families pay with Telebirr, Chapa, card or bank transfer — confirmed instantly and held by Adera.`,
            "Caregivers are paid after the session completes. If something goes wrong, funds haven't left yet.",
            "Full refund if a caregiver cancels a paid booking — automatically, no arguing.",
          ]}
        />
        <SafetyBlock
          icon={<MessagesSquare className="h-5 w-5" />}
          title="Contact details stay private"
          points={[
            "Phone numbers and exact addresses are never shown publicly — only first names and neighbourhoods.",
            "Chat happens on-platform where it's monitored and reportable.",
            "Anyone can report a profile, message, job or booking in two taps. Our team triages every report.",
          ]}
        />
        <SafetyBlock
          icon={<FileSearch className="h-5 w-5" />}
          title="Auditable moderation"
          points={[
            "Every verification decision, suspension and payout is written to an audit log.",
            "Critical reports are flagged immediately to the whole safety team.",
            "Accounts that break the rules are suspended — sessions revoked instantly.",
          ]}
        />
      </div>

      <div className="mt-14 rounded-3xl bg-pine-950 p-8 text-center text-cream-50 sm:p-12">
        <ShieldCheck className="mx-auto h-8 w-8 text-clay-300" />
        <h2 className="mt-4 font-display text-2xl font-medium">See something worrying?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-cream-100/70">
          Report it from any profile or booking — or email us directly at{" "}
          <a href="mailto:safety@adera.et" className="font-semibold underline underline-offset-2">safety@adera.et</a>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <LinkButton href="/search" variant="secondary" size="lg">Browse verified caregivers</LinkButton>
          <LockKeyhole className="hidden h-0 w-0" />
        </div>
      </div>
    </div>
  );
}

function SafetyBlock({ icon, title, points }: { icon: React.ReactNode; title: string; points: string[] }) {
  return (
    <section className="grid gap-4 sm:grid-cols-[48px_1fr]">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-pine-900/[0.06] text-pine-800">{icon}</span>
      <div>
        <h2 className="font-display text-xl font-semibold text-pine-950">{title}</h2>
        <ul className="mt-2 space-y-1.5">
          {points.map((p) => (
            <li key={p} className="text-[15px] leading-relaxed text-pine-900/70">{p}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
