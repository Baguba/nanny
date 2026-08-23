import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarCheck2, HandCoins, ShieldCheck, Sparkles } from "lucide-react";
import { Card, LinkButton, SectionHeading } from "@adera/ui/primitives";
import { getFeaturedCaregivers, type CaregiverCard } from "@/server/services/search.service";
import { CaregiverCard as CaregiverCardView } from "@/components/caregiver-card";
import { formatETB } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const featured = await getFeaturedCaregivers(6).catch(() => [] as CaregiverCard[]);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="grain relative overflow-hidden bg-pine-950 text-cream-50">
        <div
          aria-hidden
          className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full opacity-25"
          style={{ background: "radial-gradient(closest-side, #3f805f, transparent)" }}
        />
        <div
          aria-hidden
          className="absolute -bottom-52 -left-32 h-[420px] w-[420px] rounded-full opacity-20"
          style={{ background: "radial-gradient(closest-side, #c96f4a, transparent)" }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-cream-50/20 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-cream-100/90">
              <Sparkles className="h-3.5 w-3.5 text-clay-300" />
              Every caregiver ID-verified by our Addis team
            </p>
            <h1 className="mt-6 font-display text-5xl font-medium leading-[1.05] tracking-tight sm:text-6xl">
              Care you&rsquo;d trust with your{" "}
              <em className="font-light italic text-clay-300">own family.</em>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-cream-100/70">
              Adera connects Ethiopian families with verified nannies and housemaids — booked in minutes,
              paid securely in birr, backed by a real safety team.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <LinkButton href="/search" size="lg" variant="secondary">
                Find a caregiver <ArrowRight className="h-4 w-4" />
              </LinkButton>
              <LinkButton href="/become-a-caregiver" size="lg" variant="outline" className="border-cream-50/30 text-cream-50 hover:border-cream-50/60">
                Become a caregiver
              </LinkButton>
            </div>

            <form action="/search" method="get" className="mt-10 flex max-w-md flex-wrap gap-2 rounded-2xl border border-white/10 bg-white/[0.06] p-2 backdrop-blur sm:flex-nowrap">
              <select name="type" aria-label="Service type" className="h-11 min-w-0 flex-1 rounded-xl border-0 bg-transparent px-3 text-sm text-cream-50 focus:outline-none [&>option]:text-pine-950">
                <option value="">Any service</option>
                <option value="NANNY">Nanny &amp; childcare</option>
                <option value="HOUSEMAID">Housekeeping</option>
              </select>
              <select name="subcity" aria-label="Sub-city" className="h-11 min-w-0 flex-1 rounded-xl border-0 bg-transparent px-3 text-sm text-cream-50 focus:outline-none [&>option]:text-pine-950">
                <option value="">All Addis Ababa</option>
                <option value="Bole">Bole</option>
                <option value="Yeka">Yeka</option>
                <option value="Kirkos">Kirkos</option>
                <option value="Arada">Arada</option>
                <option value="Gullele">Gullele</option>
                <option value="Nifas Silk-Lafto">Nifas Silk</option>
                <option value="Akaky Kaliti">Akaky Kaliti</option>
              </select>
              <button type="submit" className="h-11 shrink-0 rounded-xl bg-clay-500 px-6 text-sm font-semibold text-white transition hover:bg-clay-400">
                Search
              </button>
            </form>
          </div>

          {/* Trust panel */}
          <div className="relative hidden animate-fade-up lg:block" style={{ animationDelay: "120ms" }}>
            <Card className="absolute inset-x-4 top-8 p-7 shadow-2xl shadow-pine-950/40 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-pine-950">Why families choose Adera</h3>
                <BadgeCheck className="h-5 w-5 text-emerald-600" />
              </div>
              <ul className="mt-5 space-y-5">
                {[
                  {
                    icon: <ShieldCheck className="h-5 w-5" />,
                    title: "Verified, not just listed",
                    body: "National ID + education documents reviewed by humans before anyone appears in search.",
                  },
                  {
                    icon: <HandCoins className="h-5 w-5" />,
                    title: "Money held safely",
                    body: `Your payment is confirmed instantly but released to the caregiver only after the session is done. Average rate ${formatETB(24000)}/hr.`,
                  },
                  {
                    icon: <CalendarCheck2 className="h-5 w-5" />,
                    title: "Real calendars",
                    body: "Caregivers block their own time off — double-bookings are blocked by the system itself.",
                  },
                ].map((item) => (
                  <li key={item.title} className="flex gap-3.5">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine-900/[0.06] text-pine-800">
                      {item.icon}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-pine-950">{item.title}</span>
                      <span className="mt-1 block text-[13px] leading-relaxed text-pine-900/60">{item.body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        <div className="relative border-t border-white/10">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-white/10 px-4 py-8 text-center sm:grid-cols-4 sm:divide-x sm:px-6">
            {[
              ["ID-checked caregivers", "100%"],
              ["Avg. response", "< 2 hours"],
              ["Secure ETB payments", "Telebirr · Chapa · Card"],
              ["Safety team", "Human, 7 days a week"],
            ].map(([v, l]) => (
              <div key={l} className="py-3 sm:py-0">
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-2xl font-semibold">{v}</dd>
                <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-cream-100/50">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Categories ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="What do you need?" title="Two kinds of help. One trusted standard." />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <CategoryCard
            href="/search?type=NANNY"
            emoji="🧸"
            title="Nanny & childcare"
            body="Patient, vetted caregivers for babies, toddlers and school-age kids — from date nights to full work weeks."
          />
          <CategoryCard
            href="/search?type=HOUSEMAID"
            emoji="🏡"
            title="Housekeeping"
            body="Reliable home help — deep cleaning, laundry, Ethiopian cooking, errands and elder companionship."
          />
        </div>
      </section>

      {/* ── Featured ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Meet a few of them" title="Featured caregivers this week" />
          <Link href="/search" className="group inline-flex items-center gap-1 text-sm font-semibold text-pine-800 hover:text-pine-950">
            Browse all <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((c) => (
              <CaregiverCardView key={c.slug} c={c} />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-2xl border border-dashed border-pine-900/15 p-8 text-center text-sm text-pine-900/50">
            New caregiver profiles go live after verification — check back soon.
          </p>
        )}
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className="bg-pine-900/[0.04] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading align="center" eyebrow="How it works" title="From search to session in four steps" />
          <ol className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Search & compare", "Filter by service, neighbourhood, language, rate and real reviews."],
              ["Request a time", "Pick a slot that fits their calendar. Chat before you commit."],
              ["Pay securely", "Confirm with Telebirr, Chapa or card. Funds are held until completion."],
              ["Review & repeat", "Rate the session. Great caregivers stay one tap away in favourites."],
            ].map(([title, body], i) => (
              <li key={title} className="relative rounded-2xl bg-white/80 p-5 shadow-sm">
                <span className="font-display text-3xl font-semibold text-clay-400">0{i + 1}</span>
                <h3 className="mt-2 text-sm font-semibold text-pine-950">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-pine-900/60">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="Word of mouth" title="Families tell it best" />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              quote: "Hanna has been with us three months now. The ID checks and escrow payment are what convinced my husband — now she's basically family.",
              name: "Sara M.", area: "Bole, mother of two",
            },
            {
              quote: "I posted a job on Sunday night and had two great applicants by morning. Found our housemaid without asking around at church.",
              name: "Kalkidan T.", area: "Ayat, mother of one",
            },
            {
              quote: "As a nanny, getting paid right after each session instead of chasing families changed everything for me.",
              name: "Meron A.", area: "Caregiver since 2025",
            },
          ].map((t) => (
            <figure key={t.name} className="rounded-2xl border border-pine-900/10 bg-white/85 p-6">
              <blockquote className="text-[15px] leading-relaxed text-pine-950/85">“{t.quote}”</blockquote>
              <figcaption className="mt-4 text-sm font-semibold text-pine-950">
                {t.name}
                <span className="ml-1 font-normal text-pine-900/55">— {t.area}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="grain relative overflow-hidden rounded-3xl bg-pine-950 px-6 py-14 text-center text-cream-50 sm:px-12">
          <div
            aria-hidden
            className="absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25"
            style={{ background: "radial-gradient(closest-side, #c96f4a, transparent)" }}
          />
          <h2 className="relative mx-auto max-w-2xl font-display text-3xl font-medium sm:text-4xl">
            Whether you need care — or you <em className="italic text-clay-300">are</em> the care — there&rsquo;s a place for you here.
          </h2>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton href="/register?role=PARENT" size="lg" variant="secondary">Find a caregiver</LinkButton>
            <LinkButton href="/register?role=CAREGIVER" size="lg" variant="outline" className="border-cream-50/30 text-cream-50 hover:border-cream-50/60">
              Apply to join as a caregiver
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}

function CategoryCard({ href, emoji, title, body }: { href: string; emoji: string; title: string; body: string }) {
  return (
    <Link href={href} className="group">
      <Card className="flex h-full items-start gap-4 p-6 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lg group-hover:shadow-pine-950/8">
        <span className="text-3xl">{emoji}</span>
        <span>
          <span className="flex items-center gap-1.5 font-display text-xl font-semibold text-pine-950">
            {title}
            <ArrowRight className="h-4 w-4 text-clay-500 transition-transform group-hover:translate-x-1" />
          </span>
          <span className="mt-1.5 block text-sm leading-relaxed text-pine-900/65">{body}</span>
        </span>
      </Card>
    </Link>
  );
}
