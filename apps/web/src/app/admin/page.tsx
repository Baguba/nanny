import Link from "next/link";
import { AlertTriangle, BadgeCheck, CalendarDays, FileCheck2, Flag, Users } from "lucide-react";
import { Card, StatCard, StatusBadge } from "@adera/ui/primitives";
import { AreaChart, BarChart, DonutChart } from "@adera/ui/charts";
import { metricsOverview } from "@/server/services/admin.service";
import { formatETB, relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const m = await metricsOverview();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Overview</h1>
        <p className="mt-1 text-sm text-pine-900/55">Marketplace health · last 14 days</p>
      </header>

      {/* Queue alerts */}
      <div className="grid gap-4 sm:grid-cols-3">
        <QueueCard
          href="/admin/verifications"
          icon={<FileCheck2 className="h-5 w-5" />}
          label="Verifications waiting"
          value={m.totals.pendingVerifications}
          urgent={m.totals.pendingVerifications > 0}
        />
        <QueueCard
          href="/admin/verifications"
          icon={<BadgeCheck className="h-5 w-5" />}
          label="Documents pending"
          value={m.totals.pendingDocs}
          urgent={m.totals.pendingDocs > 0}
        />
        <QueueCard
          href="/admin/reports"
          icon={<Flag className="h-5 w-5" />}
          label="Open safety reports"
          value={m.totals.openReports}
          urgent={m.totals.openReports > 0}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Parents" value={m.totals.parents} icon={<Users className="h-4 w-4" />} tone="blue" />
        <StatCard label="Caregivers (verified)" value={`${m.totals.verifiedCaregivers}/${m.totals.caregivers}`} icon={<BadgeCheck className="h-4 w-4" />} tone="green" />
        <StatCard label="Bookings paid" value={m.totals.paidBookings} icon={<CalendarDays className="h-4 w-4" />} tone="violet" />
        <StatCard label="GMV (lifetime)" value={formatETB(m.totals.gmvCents)} icon={<WalletIcon />} tone="amber" />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold text-pine-950">New signups</h2>
            <span className="text-xs text-pine-900/45">users/day</span>
          </div>
          <AreaChart data={m.signupSeries} height={190} />
        </Card>
        <Card className="p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold text-pine-950">GMV created</h2>
            <span className="text-xs text-pine-900/45">ETB/day</span>
          </div>
          <BarChart data={m.gmvSeries} height={190} accent="#1e4d3b" formatValue={(v) => `${Math.round(v / 1000)}k`} />
        </Card>
        <Card className="p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold text-pine-950">Booking requests</h2>
            <span className="text-xs text-pine-900/45">per day</span>
          </div>
          <AreaChart data={m.bookingSeries} height={190} accent="#c96f4a" />
        </Card>
        <Card className="p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold text-pine-950">Review quality</h2>
            <span className="text-xs text-pine-900/45">star distribution</span>
          </div>
          <div className="mt-4">
            <DonutChart
              data={m.ratingsDistribution.length ? m.ratingsDistribution : [{ label: "No reviews yet", value: 1 }]}
              centerValue={m.ratingsDistribution.length ? String(
                Math.round(
                  (m.ratingsDistribution.reduce((s, r) => s + Number(r.label.split("★")[0]) * r.value, 0) /
                    Math.max(m.ratingsDistribution.reduce((s, r) => s + r.value, 0), 1)) * 10,
                ) / 10,
              ) + "★" : "—"}
              centerLabel="avg"
            />
          </div>
        </Card>
      </div>

      {/* Funnel + recent users */}
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-pine-950">Booking pipeline</h2>
          <ul className="mt-4 space-y-2.5">
            {Object.entries(m.totals.bookingsByStatus).map(([status, count]) => {
              const max = Math.max(...Object.values(m.totals.bookingsByStatus), 1);
              return (
                <li key={status} className="flex items-center gap-3">
                  <span className="w-28 shrink-0"><StatusBadge status={status} /></span>
                  <span className="h-5 flex-1 overflow-hidden rounded-md bg-pine-900/[0.06]">
                    <span className="block h-full rounded-md bg-pine-700/80" style={{ width: `${(count / max) * 100}%` }} />
                  </span>
                  <span className="w-8 text-right text-sm font-semibold tabular-nums">{count}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-pine-950">Newest members</h2>
          <ul className="mt-3 divide-y divide-pine-900/8">
            {m.recentUsers.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-pine-950">{u.firstName} {u.lastName}</span>
                  <span className="block text-xs text-pine-900/45">{relativeTime(u.createdAt)}</span>
                </span>
                <StatusBadge status={u.role} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function QueueCard({ href, icon, label, value, urgent }: { href: string; icon: React.ReactNode; label: string; value: number; urgent?: boolean }) {
  return (
    <Link href={href}>
      <Card className={`flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md ${urgent ? "border-clay-400 bg-clay-50/70" : ""}`}>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${urgent ? "bg-clay-500 text-white" : "bg-pine-900/[0.06] text-pine-800"}`}>
          {icon}
        </span>
        <span>
          <span className="block font-display text-2xl font-semibold text-pine-950">{value}</span>
          <span className="block text-[13px] text-pine-900/60">{label}{urgent && value > 0 ? " — action needed" : ""}</span>
        </span>
        {urgent && value > 0 && <AlertTriangle className="ml-auto h-5 w-5 shrink-0 text-clay-600" />}
      </Card>
    </Link>
  );
}

function WalletIcon() {
  return <CalendarDays className="h-4 w-4" />;
}
