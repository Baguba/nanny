import type { Metadata } from "next";
import { LinkButton, SectionHeading } from "@adera/ui/primitives";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "How Adera works — verification, payments in ETB, cancellations, and becoming a caregiver.",
};

const FAQS: [string, React.ReactNode][] = [
  [
    "How do I know a caregiver is safe?",
    <>
      Every caregiver on Adera passes a document check before appearing in search: government ID plus education or training
      documents, reviewed by our Addis-based team. Families also verify their own ID. After each session you leave a review,
      so quality is visible to everyone.
    </>,
  ],
  [
    "How do payments work?",
    <>
      You pay when the caregiver accepts your request — by Telebirr, Chapa, card or bank transfer, always in birr (ETB).
      Adera holds the money until the session completes, then pays the caregiver. If a paid booking is cancelled by the
      caregiver, you&rsquo;re refunded automatically.
    </>,
  ],
  [
    "What does Adera charge?",
    <>A 12% service fee is added to each booking total. Caregivers receive their full rate — the fee covers payment handling, verification and safety support.</>,
  ],
  [
    "Can I interview a caregiver before booking?",
    <>Yes — message any caregiver for free before requesting a time. Many families do a short call or trial visit first.</>,
  ],
  [
    "What if I need to cancel?",
    <>You can cancel free of charge while a request is still pending. Once it&rsquo;s accepted and paid, cancelling returns your money via refund. Repeated last-minute cancels affect reviews.</>,
  ],
  [
    "I'm a caregiver — how do payouts work?",
    <>
      Add your bank account during signup. After each completed session your earnings are queued and released to your bank.
      Your dashboard shows every session and payout.
    </>,
  ],
  [
    "How long does caregiver verification take?",
    <>Usually within 24 hours of submitting complete documents. You&rsquo;ll get an in-app notification and email either way.</>,
  ],
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <SectionHeading eyebrow="FAQ" title="Questions families ask us" />
      <div className="mt-10 space-y-3">
        {FAQS.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-pine-900/10 bg-white/85 px-5 open:shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-pine-950 [&::-webkit-details-marker]:hidden">
              {q}
              <span className="text-clay-500 transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="pb-5 text-[15px] leading-relaxed text-pine-900/70">{a}</p>
          </details>
        ))}
      </div>
      <div className="mt-12 rounded-2xl bg-pine-900/[0.04] p-6 text-center">
        <p className="text-sm text-pine-900/70">Still unsure about something?</p>
        <div className="mt-3 flex justify-center gap-3">
          <LinkButton href="/safety" variant="outline">Read our safety approach</LinkButton>
          <LinkButton href="mailto:support@adera.et">Email support</LinkButton>
        </div>
      </div>
    </div>
  );
}
