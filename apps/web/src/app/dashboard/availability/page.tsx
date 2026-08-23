import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/guards";
import { getAvailability } from "@/server/services/availability.service";
import { prisma } from "@adera/database";
import { AvailabilityEditor } from "@/components/availability-editor";

export const dynamic = "force-dynamic";

export default async function AvailabilityPage() {
  const user = await requireRole("CAREGIVER", "/dashboard/availability");
  if (!user.emailVerifiedAt) redirect("/verify-email");

  const [{ rules, blocks }, bookings] = await Promise.all([
    getAvailability(user.id),
    prisma.booking.findMany({
      where: {
        caregiverId: user.id,
        status: { in: ["ACCEPTED", "PAID", "IN_PROGRESS"] as never[] },
        startAt: { gt: new Date() },
      },
      orderBy: { startAt: "asc" },
      take: 5,
    }),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Availability</h1>
        <p className="mt-1 max-w-xl text-sm text-pine-900/55">
          Families can only request times inside your weekly hours. Confirmed bookings and time-off blocks are
          automatically protected from double-booking.
        </p>
      </header>

      {bookings.length > 0 && (
        <section className="rounded-2xl border border-pine-900/10 bg-white/85 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-pine-900/50">Confirmed commitments</h2>
          <ul className="mt-2 space-y-1 text-sm text-pine-950">
            {bookings.map((b) => (
              <li key={b.id} className="flex items-center justify-between">
                <span>
                  {new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(b.startAt)}
                  {" – "}
                  {new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(b.endAt)}
                </span>
                <span className="text-xs text-pine-900/50">with {b.parentId === user.id ? "" : "family"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AvailabilityEditor initialRules={rules} />

      {blocks.length > 0 && (
        <section className="rounded-2xl border border-pine-900/10 bg-white/85 p-5">
          <h2 className="font-display text-lg font-semibold text-pine-950">Upcoming time off</h2>
          <ul className="mt-3 space-y-2">
            {blocks.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream-100/70 px-4 py-2.5 text-sm">
                <span className="text-pine-950">
                  {new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(b.startAt)}
                  {" → "}
                  {new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(b.endAt)}
                </span>
                <span className="flex items-center gap-3">
                  {b.reason && <span className="text-pine-900/55">{b.reason}</span>}
                  <form action={`/api/availability/blocks?method=delete&id=${b.id}`}>
                    <button type="button"
                      onClick={async () => {
                        await fetch(`/api/availability/blocks?id=${b.id}`, { method: "DELETE" });
                        window.location.reload();
                      }}
                      className="text-xs font-medium text-red-700 hover:underline">
                      Remove
                    </button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
