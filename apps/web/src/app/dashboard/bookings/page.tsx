import Link from "next/link";
import { cn } from "@adera/ui/primitives";
import { Card, StatusBadge } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { listBookings } from "@/server/services/bookings.service";
import { formatETB, formatDate, timeRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TABS = [
  ["", "All"],
  ["upcoming", "Upcoming"],
  ["active", "In progress"],
  ["past", "Past"],
] as const;

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser("/dashboard/bookings");
  const side = user.role === "PARENT" ? "parent" : "caregiver";
  const { tab } = await searchParams;
  const bookings = await listBookings(user.id, side, tab);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Bookings</h1>
        {user.role === "PARENT" && (
          <Link href="/search" className="inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50 transition hover:bg-pine-800">
            + New booking
          </Link>
        )}
      </header>

      <nav className="flex gap-2 overflow-x-auto">
        {TABS.map(([value, label]) => (
          <Link
            key={value}
            href={`/dashboard/bookings${value ? `?tab=${value}` : ""}`}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition",
              (tab ?? "") === value
                ? "bg-pine-900 text-cream-50"
                : "border border-pine-900/12 bg-white text-pine-900/70 hover:border-pine-900/35",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">Nothing here yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-pine-900/55">
            {user.role === "PARENT"
              ? "Find a verified caregiver and send your first request."
              : "Requests from families will appear here."}
          </p>
          <Link
            href={user.role === "PARENT" ? "/search" : "/dashboard/jobs"}
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50"
          >
            {user.role === "PARENT" ? "Browse caregivers" : "Find jobs"}
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {bookings.map((b) => {
            const other = side === "parent" ? b.caregiver : b.parent;
            return (
              <li key={b.id}>
                <Link href={`/dashboard/bookings/${b.id}`}>
                  <Card className="flex flex-wrap items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:flex-nowrap">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pine-800 text-sm font-semibold text-cream-50">
                      {other.firstName.charAt(0)}{other.lastName.charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-pine-950">
                        {other.firstName} {other.lastName.charAt(0)}.
                        <span className="ml-2 font-normal text-pine-900/55">
                          {b.serviceType === "NANNY" ? "Nanny" : "Housekeeping"}
                        </span>
                      </span>
                      <span className="block text-[13px] text-pine-900/60">
                        {formatDate(b.startAt)} · {timeRange(b.startAt, b.endAt)} · {Math.round(b.durationMinutes / 60)}h
                      </span>
                    </span>
                    <StatusBadge status={b.status} />
                    <span className="text-right">
                      <span className="block font-display text-lg font-semibold text-pine-950">{formatETB(b.totalCents)}</span>
                      <span className="block text-[11px] text-pine-900/45">
                        {side === "parent" ? "you pay" : "you earn"}
                      </span>
                    </span>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
