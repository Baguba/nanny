import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, BookOpenCheck, CalendarDays, Languages, MapPin, ShieldCheck } from "lucide-react";
import { Avatar, Badge, Card, Stars } from "@adera/ui/primitives";
import { getPublicCaregiverBySlug } from "@/server/services/search.service";
import { getCurrentUser } from "@/server/auth/session";
import { isFavourited } from "@/server/services/favourites.service";
import { FavouriteButton } from "@/components/favourite-button";
import { BookingWidget } from "@/components/booking-widget";
import { ReportDialog } from "@/components/report-dialog";
import { formatETB, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicCaregiverBySlug(slug).catch(() => null);
  if (!data) return { title: "Caregiver profile" };
  return {
    title: `${data.publicName} — ${data.card.serviceTypes.includes("NANNY") ? "Nanny" : "Housemaid"} in ${data.card.subcity ?? "Addis Ababa"}`,
    description: `${data.publicName} is a verified ${data.card.yearsExperience}+ year ${data.card.serviceTypes.join(", ").toLowerCase()} on Adera. ${data.card.tagline ?? ""}`.slice(0, 300),
    openGraph: {
      title: `Meet ${data.publicName} on Adera`,
      description: data.card.tagline ?? undefined,
    },
  };
}

function minutesToLabel(m: number): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(2024, 0, 1, Math.floor(m / 60), m % 60));
}

export default async function CaregiverProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, viewer] = await Promise.all([params, getCurrentUser()]);
  const data = await getPublicCaregiverBySlug(slug);
  if (!data) notFound();

  const favourited = viewer?.role === "PARENT" ? await isFavourited(viewer.id, data.card.userId) : false;
  const ratingAvg = data.card.ratingCount > 0 ? data.card.ratingAvg : 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: data.fullNameInitial,
    jobTitle: data.card.serviceTypes.map((s) => (s === "NANNY" ? "Nanny" : "Housekeeper")).join(" & "),
    address: { "@type": "PostalAddress", addressLocality: data.card.subcity ?? "", addressRegion: "Addis Ababa", addressCountry: "ET" },
    ...(ratingAvg > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: ratingAvg,
            reviewCount: data.card.ratingCount,
            bestRating: 5,
          },
        }
      : {}),
  };

  const rulesByDay = new Map<number, { startMinute: number; endMinute: number }[]>();
  for (const r of data.availabilityRules) {
    const list = rulesByDay.get(r.weekday) ?? [];
    list.push(r);
    rulesByDay.set(r.weekday, list);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="text-sm text-pine-900/50" aria-label="Breadcrumb">
        <Link href="/search" className="hover:text-pine-950">← Back to search</Link>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          {/* Identity header */}
          <Card className="p-7">
            <div className="flex flex-wrap items-start gap-5">
              <Avatar name={data.publicName} src={data.card.avatarKey} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">{data.publicName}</h1>
                  <Badge tone="green">
                    <BadgeCheck className="h-3.5 w-3.5" /> ID verified{data.verifiedAt ? ` · ${formatDate(data.verifiedAt)}` : ""}
                  </Badge>
                </div>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-pine-900/60">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{data.card.subcity ?? "Addis Ababa"}, Addis Ababa</span>
                  <span>·</span>
                  <span>{data.card.yearsExperience}+ years experience</span>
                  <span>·</span>
                  <span>{data.card.completedBookings} sessions completed</span>
                </p>
                <p className="mt-3 break-words text-[15px] leading-relaxed text-pine-950/85">{data.card.tagline}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Stars value={ratingAvg} count={data.card.ratingCount} size={16} />
                  <div className="ml-auto flex items-center gap-2">
                    <ReportDialog targetType="PROFILE" targetId={data.card.userId} label="Report this profile" />
                    {viewer?.role === "PARENT" && (
                      <FavouriteButton caregiverId={data.card.userId} initial={favourited} />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* About */}
          <Card className="p-7">
            <h2 className="font-display text-xl font-semibold text-pine-950">About</h2>
            <p className="mt-3 whitespace-pre-line break-words text-[15px] leading-relaxed text-pine-950/80">{data.bio}</p>

            {data.card.languages.length > 0 && (
              <>
                <h3 className="mt-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-pine-900/55">
                  <Languages className="h-4 w-4" /> Languages
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data.card.languages.map((l) => (
                    <Badge key={l}>{l}</Badge>
                  ))}
                </div>
              </>
            )}

            {data.card.skills.length > 0 && (
              <>
                <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-pine-900/55">Skills &amp; strengths</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data.card.skills.map((s) => (
                    <Badge key={s} tone="green">{s}</Badge>
                  ))}
                </div>
              </>
            )}

            {data.educationLevel && (
              <>
                <h3 className="mt-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-pine-900/55">
                  <BookOpenCheck className="h-4 w-4" /> Education
                </h3>
                <p className="mt-2 text-sm text-pine-950/80">
                  {data.educationLevel}
                </p>
              </>
            )}

            <div className="mt-6 rounded-xl bg-emerald-50/70 px-4 py-3 text-[13px] leading-relaxed text-emerald-900">
              <ShieldCheck className="mr-1.5 inline h-4 w-4 align-text-bottom" />
              National ID and education documents verified by the Adera team. Contact details stay private until you book.
            </div>
          </Card>

          {/* Availability preview */}
          <Card className="p-7">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-pine-950">
              <CalendarDays className="h-5 w-5 text-clay-500" /> Weekly availability
            </h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {DAY_NAMES.map((day, wd) => {
                const slots = rulesByDay.get(wd) ?? [];
                return (
                  <li key={day} className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-sm ${slots.length ? "bg-cream-100/70 text-pine-950" : "bg-pine-900/[0.03] text-pine-900/35"}`}>
                    <span className="font-medium">{day}</span>
                    <span className="tabular-nums">
                      {slots.length === 0
                        ? "Unavailable"
                        : slots.map((s) => `${minutesToLabel(s.startMinute)}–${minutesToLabel(s.endMinute)}`).join(", ")}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* Reviews */}
          <Card className="p-7">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-semibold text-pine-950">Reviews</h2>
              {data.card.ratingCount > 0 && <Stars value={ratingAvg} count={data.card.ratingCount} />}
            </div>
            {data.reviews.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-pine-900/15 px-4 py-8 text-center text-sm text-pine-900/50">
                No reviews yet — be among the first families to book.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-pine-900/8">
                {data.reviews.map((r) => (
                  <li key={r.id} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-pine-950">{r.authorFirstName} · parent</span>
                      <Stars value={r.rating} />
                    </div>
                    <p className="mt-2 text-[14px] leading-relaxed text-pine-950/80">{r.comment}</p>
                    <p className="mt-1 text-xs text-pine-900/45">{formatDate(r.createdAt)}</p>
                    {r.reply && (
                      <div className="mt-3 rounded-xl bg-cream-100/80 px-4 py-3 text-sm text-pine-900/75">
                        <span className="font-semibold text-pine-950">{data.publicName} replied:</span> {r.reply}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Sticky booking rail */}
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <BookingWidget
            caregiverId={data.card.userId}
            caregiverName={data.publicName}
            serviceTypes={[...data.card.serviceTypes]}
            rateCents={data.card.rateCents}
          />
          <p className="mt-3 text-center text-xs text-pine-900/45">
            Rate {formatETB(data.card.rateCents)}/hr · member since {data.memberSince ? formatDate(data.memberSince) : "recently"}
          </p>
        </aside>
      </div>
    </div>
  );
}
