import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, CheckCircle2, Heart, MessageSquareText, ShieldCheck, Star, Wallet } from "lucide-react";
import { Card, StatCard, StatusBadge } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { prisma } from "@adera/database";
import { listBookings } from "@/server/services/bookings.service";
import { unreadCount } from "@/server/services/notifications.service";
import { formatETB, formatDate, timeRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardHome() {
  const user = await requireUser("/dashboard");

  const [unreadNotifications, messagesUnread] = await Promise.all([
    unreadCount(user.id),
    prisma.message.count({
      where: {
        readAt: null,
        senderId: { not: user.id },
        conversation: { OR: [{ parentUserId: user.id }, { caregiverUserId: user.id }] },
      },
    }),
  ]);

  if (user.role === "PARENT") {
    const bookings = await listBookings(user.id, "parent");
    const upcoming = bookings.filter((b) => ["REQUESTED", "ACCEPTED", "PAID"].includes(b.status)).slice(0, 3);
    const [favourites] = await Promise.all([prisma.favourite.count({ where: { parentId: user.id } })]);

    return (
      <div className="space-y-6">
        <Header title={`Selam, ${user.firstName} 👋`} subtitle="Here's what's happening with your family's care." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Upcoming bookings" value={upcoming.length} icon={<CalendarDays className="h-4 w-4" />} tone="green" />
          <StatCard label="Favourites saved" value={favourites} icon={<Heart className="h-4 w-4" />} tone="amber" />
          <StatCard label="Unread messages" value={messagesUnread} icon={<MessageSquareText className="h-4 w-4" />} tone="blue" />
          <StatCard label="Safety team" value="24/7" icon={<ShieldCheck className="h-4 w-4" />} />
        </div>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-pine-950">Next sessions</h2>
            <Link href="/dashboard/bookings" className="text-sm font-medium text-pine-700 hover:underline">View all</Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyHint text="No upcoming sessions yet." ctaHref="/search" ctaLabel="Find a caregiver →" />
          ) : (
            <ul className="space-y-3">
              {upcoming.map((b) => (
                <BookingRow key={b.id} id={b.id} name={`${b.caregiver.firstName} ${b.caregiver.lastName}`} avatarKey={b.caregiver.avatarKey}
                  when={`${formatDate(b.startAt)} · ${timeRange(b.startAt, b.endAt)}`} status={b.status} total={b.totalCents} />
              ))}
            </ul>
          )}
        </section>

        <QuickLinks links={[
          ["/search", "Browse caregivers", "Verified nannies & housemaids near you"],
          ["/dashboard/jobs", "Post a job", "Let caregivers come to you with their best offer"],
          ["/safety", "Safety promise", "How we protect your family"],
        ]} />
      </div>
    );
  }

  if (user.role === "CAREGIVER") {
    const profile = await prisma.caregiverProfile.findUnique({ where: { userId: user.id } });
    if (!profile) redirect("/onboarding/caregiver");
    if (!user.emailVerifiedAt) redirect("/verify-email");
    if (profile.verification === "DRAFT") redirect("/onboarding/caregiver");

    const bookings = await listBookings(user.id, "caregiver");
    const pendingRequests = bookings.filter((b) => b.status === "REQUESTED").length;
    const earningsAgg = await prisma.payout.aggregate({
      where: { caregiverId: user.id, status: "RELEASED" },
      _sum: { amountCents: true },
    });

    return (
      <div className="space-y-6">
        <Header title={`Selam, ${user.firstName} 👋`} subtitle={profile.verification === "VERIFIED" ? "Your profile is live — families can find you." : "Your verification is in progress."} />

        {profile.verification !== "VERIFIED" && (
          <Card className="flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50/70 p-5">
            <p className="text-sm text-amber-900">
              <strong>Verification {profile.verification === "REJECTED" ? "needs attention." : "in progress."}</strong>{" "}
              {profile.verification === "REJECTED"
                ? profile.verificationNote ?? "Please update and resubmit."
                : "You'll be visible in search the moment it clears."}
            </p>
            <Link href="/dashboard/profile" className="text-sm font-semibold text-amber-900 underline underline-offset-2">Review profile</Link>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Pending requests" value={pendingRequests} icon={<CalendarDays className="h-4 w-4" />} tone="amber" />
          <StatCard label="Rating" value={profile.ratingCount ? (profile.ratingSum / profile.ratingCount).toFixed(1) : "New"} icon={<Star className="h-4 w-4" />} />
          <StatCard label="Completed sessions" value={profile.completedBookings} icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
          <StatCard label="Paid out" value={formatETB(earningsAgg._sum.amountCents ?? 0)} icon={<Wallet className="h-4 w-4" />} tone="violet" />
        </div>

        {pendingRequests > 0 && (
          <Card className="border-clay-300 bg-clay-50/60 p-5">
            <p className="font-display text-lg font-semibold text-pine-950">{pendingRequests} booking request{pendingRequests > 1 ? "s" : ""} waiting</p>
            <p className="mt-1 text-sm text-pine-900/65">Families are waiting — respond within a day to keep your response badge.</p>
            <Link href="/dashboard/bookings?tab=upcoming" className="mt-3 inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50">Review requests</Link>
          </Card>
        )}

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-pine-950">Upcoming</h2>
            <Link href="/dashboard/bookings" className="text-sm font-medium text-pine-700 hover:underline">View all</Link>
          </div>
          {(() => {
            const upcoming = bookings.filter((b) => ["ACCEPTED", "PAID", "IN_PROGRESS"].includes(b.status)).slice(0, 3);
            if (upcoming.length === 0) {
              return <EmptyHint text="Nothing scheduled yet." ctaHref="/dashboard/jobs" ctaLabel="Find jobs →" />;
            }
            return (
              <ul className="space-y-3">
                {upcoming.map((b) => (
                  <BookingRow key={b.id} id={b.id} name={`${b.parent.firstName} ${b.parent.lastName}`} avatarKey={b.parent.avatarKey}
                    when={`${formatDate(b.startAt)} · ${timeRange(b.startAt, b.endAt)}`} status={b.status} total={b.subtotalCents} />
                ))}
              </ul>
            );
          })()}
        </section>

        <QuickLinks links={[
          ["/dashboard/availability", "Update availability", "Keep your calendar accurate to avoid conflicts"],
          ["/dashboard/jobs", "Browse job posts", "Families looking for exactly your skills"],
          ["/dashboard/profile", "Improve my profile", "Complete profiles get up to 3× more bookings"],
        ]} />
      </div>
    );
  }

  redirect("/admin");
}

function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">{title}</h1>
      {subtitle && <p className="mt-1 text-[15px] text-pine-900/60">{subtitle}</p>}
    </header>
  );
}

function BookingRow({ id, name, avatarKey, when, status, total }: {
  id: string; name: string; avatarKey: string | null; when: string; status: string; total: number;
}) {
  return (
    <li>
      <Link href={`/dashboard/bookings/${id}`}>
        <Card className="flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pine-800 text-sm font-semibold text-cream-50">
            {name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-pine-950">{name}</span>
            <span className="block text-[13px] text-pine-900/55">{when}</span>
          </span>
          <StatusBadge status={status} />
          <span className="hidden font-display text-lg font-semibold text-pine-950 sm:block">{formatETB(total)}</span>
        </Card>
      </Link>
    </li>
  );
}

function EmptyHint({ text, ctaHref, ctaLabel }: { text: string; ctaHref: string; ctaLabel: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-10 text-center">
      <p className="text-sm text-pine-900/55">{text}</p>
      <Link href={ctaHref} className="mt-2 inline-block text-sm font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
        {ctaLabel}
      </Link>
    </div>
  );
}

function QuickLinks({ links }: { links: [string, string, string][] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {links.map(([href, title, body]) => (
        <Link key={href} href={href}>
          <Card className="h-full p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-sm font-semibold text-pine-950">{title}</p>
            <p className="mt-1 text-xs leading-relaxed text-pine-900/55">{body}</p>
          </Card>
        </Link>
      ))}
    </div>
  );
}

