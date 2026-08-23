import { Card, StatusBadge } from "@adera/ui/primitives";
import { listPayments, listPayouts } from "@/server/services/admin.service";
import { PayoutActions, RefundButton } from "./payment-actions";
import { formatETB, formatDate, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const [payments, payouts] = await Promise.all([listPayments(), listPayouts()]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Payments &amp; payouts</h1>
        <p className="mt-1 text-sm text-pine-900/55">
          Digital payments auto-approve on gateway confirmation. Payouts release to caregiver banks after completion.
        </p>
      </header>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-pine-900/50">Payout queue ({payouts.filter((p) => p.status === "PENDING").length} pending)</h2>
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-pine-900/10 bg-cream-100/60 text-left text-xs uppercase tracking-wide text-pine-900/55">
                  <th className="px-5 py-3 font-semibold">Caregiver</th>
                  <th className="px-4 py-3 font-semibold">Session</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-pine-900/8">
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-medium text-pine-950">{p.caregiver.firstName} {p.caregiver.lastName}</td>
                    <td className="px-4 py-3 text-xs text-pine-900/60">{formatDate(p.booking.startAt)}</td>
                    <td className="px-4 py-3 font-semibold">{formatETB(p.amountCents)}</td>
                    <td className="px-4 py-3 text-xs text-pine-900/60">{p.scheduledFor ? formatDate(p.scheduledFor) : "—"}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-right">{p.status === "PENDING" && <PayoutActions payoutId={p.id} />}</td>
                  </tr>
                ))}
                {payouts.length === 0 && (
                  <tr><td colSpan={6} className="px-5 py-8 text-center text-sm text-pine-900/50">No payouts yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-pine-900/50">Payment ledger</h2>
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-pine-900/10 bg-cream-100/60 text-left text-xs uppercase tracking-wide text-pine-900/55">
                  <th className="px-5 py-3 font-semibold">Payer</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Fee</th>
                  <th className="px-4 py-3 font-semibold">Initiated</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-pine-900/8">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3">
                      <span className="block font-medium text-pine-950">{p.payer.firstName} {p.payer.lastName}</span>
                      <span className="block text-xs text-pine-900/50">booking {p.booking.id.slice(-6)} · {formatDate(p.booking.startAt)}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">{p.method.replace("_", " ")}</td>
                    <td className="px-4 py-3 font-semibold">{formatETB(p.amountCents)}</td>
                    <td className="px-4 py-3 text-xs text-pine-900/60">{formatETB(p.feeCents)}</td>
                    <td className="px-4 py-3 text-xs text-pine-900/60">{formatDateTime(p.initiatedAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                      {p.autoApproved && p.status === "SUCCEEDED" && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-emerald-700">auto</span>}
                      {p.failureReason && <span className="block text-xs text-red-700">{p.failureReason}</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.status === "SUCCEEDED" && ["PAID", "IN_PROGRESS", "DISPUTED"].includes(p.booking.status) && (
                        <RefundButton bookingId={p.bookingId} />
                      )}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-8 text-center text-sm text-pine-900/50">No payments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </div>
  );
}
