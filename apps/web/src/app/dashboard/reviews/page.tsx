import Link from "next/link";
import { Card, Stars } from "@adera/ui/primitives";
import { requireRole } from "@/server/auth/guards";
import { listReviewsForCaregiver } from "@/server/services/reviews.service";
import { ReviewReplyForm } from "@/components/review-reply-form";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const user = await requireRole("CAREGIVER", "/dashboard/reviews");
  const reviews = await listReviewsForCaregiver(user.id);

  const avg = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Reviews</h1>
          <p className="mt-1 text-sm text-pine-900/55">Replying to feedback shows professionalism — keep it kind.</p>
        </div>
        {reviews.length > 0 && (
          <div className="text-right">
            <Stars value={Math.round(avg * 10) / 10} count={reviews.length} size={16} />
          </div>
        )}
      </header>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">No reviews yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-pine-900/55">Complete sessions to earn your first five stars.</p>
          <Link href="/dashboard/jobs" className="mt-4 inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50">
            Find work
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-pine-950">{r.author.firstName} · parent</span>
                  <Stars value={r.rating} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-pine-950/80">{r.comment}</p>
                <p className="mt-1.5 text-xs text-pine-900/45">
                  {formatDate(r.createdAt)} · {r.booking.serviceType === "NANNY" ? "Nanny session" : "Housekeeping"}
                </p>
                {r.reply ? (
                  <div className="mt-3 rounded-xl bg-cream-100/80 px-4 py-3 text-sm text-pine-900/75">
                    <span className="font-semibold text-pine-950">Your reply:</span> {r.reply}
                  </div>
                ) : (
                  <ReviewReplyForm reviewId={r.id} />
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
