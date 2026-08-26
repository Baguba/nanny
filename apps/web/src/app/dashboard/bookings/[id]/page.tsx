import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, ReceiptText, ShieldCheck } from "lucide-react";
import { Badge, Card, StatusBadge } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { getBookingForViewer } from "@/server/services/bookings.service";
import { settlePendingChapaPayment } from "@/server/services/payments.service";
import { BookingActionButton } from "@/components/booking-action-button";
import { ReportDialog } from "@/components/report-dialog";
import { ReviewForm } from "@/components/review-form";
import { formatETB, formatDate, formatDateTime, minutesLabel, timeRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TIMELINE: [string, (b: TimelineBooking) => string | null][] = [
  ["Request sent", (b) => formatDate(b.requestedAt)],
  ["Response", (b) => (b.respondedAt ? formatDate(b.respondedAt) : null)],
  ["Payment", (b) => (b.paidAt ? `Paid ${formatDate(b.paidAt)}` : null)],
  ["Session started", (b) => (b.startedAt ? formatDate(b.startedAt) : null)],
  ["Completed", (b) => (b.completedAt ? formatDate(b.completedAt) : null)],
];

interface TimelineBooking {
  status: string;
  requestedAt: Date;
  respondedAt: Date | null;
  paidAt: Date | null;
  startedAt: Date | null;
  completedAt: Date | null;
}

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, requireUser("/dashboard/bookings")]);
  const booking = await getBookingForViewer(id, user);
  if (!booking) notFound();

  // If the parent just paid via Chapa but the gateway redirect lost its
  // parameters, settle it here so the booking shows as PAID.
  if (booking.status === "ACCEPTED" && user.id === booking.parentId) {
    if (await settlePendingChapaPayment(booking.id)) {
      redirect(`/dashboard/bookings/${booking.id}?paid=1`);
    }
  }

  const isParent = user.id === booking.parentId;
  const isCaregiver = user.id === booking.caregiverId;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/dashboard/bookings" className="inline-flex items-center gap-1.5 text-sm text-pine-900/55 hover:text-pine-950">
        <ArrowLeft className="h-4 w-4" /> All bookings
      </Link>

      {/* Header */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold text-pine-950">
                {booking.serviceType === "NANNY" ? "Nanny session" : "Housekeeping session"}
              </h1>
              <StatusBadge status={booking.status} />
            </div>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-pine-900/60">
              <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" />{formatDateTime(booking.startAt)}</span>
              <span>·</span>
              <span>{timeRange(booking.startAt, booking.endAt)} ({minutesLabel(booking.durationMinutes)})</span>
            </p>
            {isParent && (
              <p className="mt-2 flex items-center gap-1 text-[13px] text-pine-900/55">
                with{" "}
                <Link href={`/caregivers/${booking.caregiver.caregiverProfile?.slug ?? ""}`} className="font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
                  {booking.caregiver.firstName} {booking.caregiver.lastName.charAt(0)}.
                </Link>
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-semibold text-pine-950">{formatETB(booking.totalCents)}</p>
            <p className="text-xs text-pine-900/50">{isParent ? "total incl. fees" : `${formatETB(booking.subtotalCents)} your earnings`}</p>
          </div>
        </div>

        {booking.notes && (
          <div className="mt-4 rounded-xl bg-cream-100/70 px-4 py-3 text-sm text-pine-900/80">
            <strong className="text-pine-950">Note:</strong> {booking.notes}
          </div>
        )}
      </Card>

      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        {/* Left column */}
        <div className="space-y-6">
          {/* Actions by role & state */}
          {isCaregiver && booking.status === "REQUESTED" && (
            <ActionCard title="Respond to this request" body={`${booking.parent.firstName} is waiting for your answer.`}>
              <BookingActionButton action="accept" args={[booking.id]} label="Accept request" />
              <BookingActionButton action="decline" args={[booking.id]} label="Decline" variant="outline"
                promptLabel="Optional reason for declining:" />
            </ActionCard>
          )}

          {isParent && booking.status === "ACCEPTED" && (
            <ActionCard title="Your request was accepted 🎉" body={`Pay now to lock in ${booking.caregiver.firstName}'s time. Funds are held safely until the session completes.`}>
              <Link href={`/dashboard/bookings/${booking.id}/pay`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-clay-500 px-6 font-medium text-white transition hover:bg-clay-400">
                Pay {formatETB(booking.totalCents)} securely
              </Link>
              <BookingActionButton action="cancel" args={[booking.id]} label="Cancel" variant="ghost"
                confirmText="Cancel this booking? The caregiver will be notified." promptLabel="Optional reason:" />
            </ActionCard>
          )}

          {(isParent || isCaregiver) && ["REQUESTED", "ACCEPTED", "PAID"].includes(booking.status) && (
            <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
              <p className="text-sm text-pine-900/65">Plans changed?</p>
              <BookingActionButton action="cancel" args={[booking.id]} label={booking.status === "PAID" ? "Cancel & refund" : "Cancel"} variant="ghost"
                confirmText={booking.status === "PAID" ? "Cancel this paid booking? A refund will be issued automatically." : undefined}
                promptLabel="Optional reason:" />
            </Card>
          )}

          {isCaregiver && booking.status === "PAID" && (
            <ActionCard title="Ready to start?" body="Mark the session as started when you arrive." >
              <BookingActionButton action="start" args={[booking.id]} label="Start session" />
            </ActionCard>
          )}

          {isCaregiver && booking.status === "IN_PROGRESS" && (
            <ActionCard title="All done?" body="Mark complete to release your payment within 24 hours.">
              <BookingActionButton action="complete" args={[booking.id]} label="Complete session" confirmText="Confirm the session is finished? Your payout will be scheduled." />
            </ActionCard>
          )}

          {(isParent || isCaregiver) && ["PAID", "IN_PROGRESS"].includes(booking.status) && (
            <Card className="border-red-200 bg-red-50/40 p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-red-900"><ShieldCheck className="h-4 w-4" /> Something wrong?</p>
              <p className="mt-1 text-[13px] text-red-800/75">Pause payments and alert our team.</p>
              <div className="mt-3">
                <BookingActionButton action="dispute" args={[booking.id]} label="Raise a dispute" variant="danger" promptLabel="Describe the problem:" />
              </div>
            </Card>
          )}

          {isParent && booking.status === "COMPLETED" && !booking.review && (
            <ReviewForm bookingId={booking.id} caregiverName={booking.caregiver.firstName} />
          )}
          {isParent && booking.status === "COMPLETED" && !booking.review && (
            <ActionCard title="Session completed" body="The caregiver has marked the session complete. Approve to release payment.">
              <BookingActionButton action="approve_completion" args={[booking.id]} label="Approve & release payment" variant="secondary" />
            </ActionCard>
          )}
          {isParent && booking.review && (
            <Card className="p-6">
              <p className="flex items-center gap-2 font-display text-lg font-semibold text-pine-950"><ReceiptText className="h-5 w-5 text-clay-500" /> Your review</p>
              <Stars value={booking.review.rating} />
              <p className="mt-2 text-sm leading-relaxed text-pine-900/75">{booking.review.comment}</p>
            </Card>
          )}

          {/* Timeline */}
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold text-pine-950">Progress</h2>
            <ol className="mt-4 space-y-0">
              {TIMELINE.map(([label], i) => {
                const value = TIMELINE[i]![1](booking);
                const done = Boolean(value);
                return (
                  <li key={label} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < TIMELINE.length - 1 && <span className={`absolute left-[7px] top-4 h-full w-px ${done ? "bg-emerald-400" : "bg-pine-900/12"}`} />}
                    <span className={`mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 ${done ? "border-emerald-500 bg-emerald-500" : "border-pine-900/20 bg-white"}`} />
                    <span>
                      <span className={`block text-sm font-medium ${done ? "text-pine-950" : "text-pine-900/45"}`}>{label}</span>
                      {value && <span className="block text-xs text-pine-900/55">{value}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            {booking.cancelReason && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">Cancelled — {booking.cancelReason}</p>
            )}
          </Card>
        </div>

        {/* Right rail */}
        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-pine-900/50">Receipt</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <Row label={`Rate (${Math.round(booking.durationMinutes / 60)}h)`} value={formatETB(booking.subtotalCents)} />
              <Row label="Service fee" value={formatETB(booking.feeCents)} muted />
              <div className="flex justify-between border-t border-pine-900/10 pt-2 font-semibold text-pine-950">
                <dt>Total</dt><dd>{formatETB(booking.totalCents)}</dd>
              </div>
              {booking.payment && (
                <>
                  <div className="!mt-3 border-t border-pine-900/10 pt-3" />
                  <Row label={`Payment · ${booking.payment.method.replace("_", " ")}`} value={""} muted />
                  <Badge tone={booking.payment.status === "SUCCEEDED" ? "green" : booking.payment.status === "REFUNDED" ? "neutral" : "amber"}>
                    {booking.payment.status}{booking.payment.autoApproved && booking.payment.status === "SUCCEEDED" ? " · auto-approved" : ""}
                  </Badge>
                </>
              )}
              {booking.payout && (
                <Row label={`Payout · ${booking.payout.status.toLowerCase()}`} value={formatETB(booking.payout.amountCents)} muted />
              )}
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-pine-900/50"><MapPin className="h-4 w-4" /> Location</h2>
            <p className="mt-2 text-sm leading-relaxed text-pine-900/75">{booking.addressLine ?? "Address shared after acceptance"}</p>
          </Card>

          <div className="px-1">
            <ReportDialog targetType="BOOKING" targetId={booking.id} label="Report an issue with this booking" />
          </div>
        </aside>
      </div>
    </div>
  );
}

function ActionCard({ title, body, children }: { title: string; body?: string; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="font-display text-xl font-semibold text-pine-950">{title}</h2>
      {body && <p className="mt-1.5 text-sm text-pine-900/60">{body}</p>}
      <div className="mt-4 flex flex-wrap items-start gap-3">{children}</div>
    </Card>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className={muted ? "text-pine-900/50" : "text-pine-900/70"}>{label}</dt>
      <dd className={muted ? "text-pine-900/50" : "font-medium text-pine-950"}>{value}</dd>
    </div>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <p className="mt-2 text-lg text-[#d99a2b]" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span className="text-pine-900/20">{"★".repeat(5 - value)}</span>
    </p>
  );
}
