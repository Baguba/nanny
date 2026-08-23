import { redirect } from "next/navigation";
import { Card, StatCard, StatusBadge } from "@adera/ui/primitives";
import { Wallet } from "lucide-react";
import { requireRole } from "@/server/auth/guards";
import { prisma } from "@adera/database";
import { formatETB, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EarningsPage() {
  const user = await requireRole("CAREGIVER", "/dashboard/earnings");
  if (!user.emailVerifiedAt) redirect("/verify-email");

  const [payouts, releasedAgg, pendingAgg] = await Promise.all([
    prisma.payout.findMany({
      where: { caregiverId: user.id },
      orderBy: [{ status: "asc" }, { scheduledFor: "asc" }],
      include: { booking: { select: { startAt: true, serviceType: true } } },
    }),
    prisma.payout.aggregate({ where: { caregiverId: user.id, status: "RELEASED" }, _sum: { amountCents: true } }),
    prisma.payout.aggregate({ where: { caregiverId: user.id, status: "PENDING" }, _sum: { amountCents: true } }),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Earnings</h1>
        <p className="mt-1 text-sm text-pine-900/55">
          Funds are held by Adera during sessions and released to your bank within 24 hours after completion.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total paid out" value={formatETB(releasedAgg._sum.amountCents ?? 0)} icon={<Wallet className="h-4 w-4" />} tone="green" />
        <StatCard label="On the way" value={formatETB(pendingAgg._sum.amountCents ?? 0)} icon={<Wallet className="h-4 w-4" />} tone="amber" />
        <StatCard label="Payout account" value="Bank transfer" />
      </div>

      {payouts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">No earnings yet</p>
          <p className="mt-1 text-sm text-pine-900/55">Complete your first session to see payouts here.</p>
        </div>
      ) : (
        <Card className="divide-y divide-pine-900/8 p-0">
          {payouts.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold text-pine-950">
                  {p.booking.serviceType === "NANNY" ? "Nanny session" : "Housekeeping"} · {formatDate(p.booking.startAt)}
                </p>
                <p className="text-xs text-pine-900/50">
                  {p.status === "RELEASED"
                    ? `Released ${p.releasedAt ? formatDate(p.releasedAt) : ""}`
                    : `Scheduled ${p.scheduledFor ? formatDate(p.scheduledFor) : "after completion"}`}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <StatusBadge status={p.status} />
                <span className="font-display text-lg font-semibold text-pine-950">{formatETB(p.amountCents)}</span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
