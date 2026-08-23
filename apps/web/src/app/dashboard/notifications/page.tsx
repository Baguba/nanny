import Link from "next/link";
import { BellOff, CheckCheck } from "lucide-react";
import { Card } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { listNotifications } from "@/server/services/notifications.service";
import { markNotificationsReadAction } from "@/server/actions/marketplace.actions";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser("/dashboard/notifications");
  const items = await listNotifications(user.id, 50);
  const unread = items.filter((n) => !n.readAt).length;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Notifications</h1>
          {unread > 0 && <p className="mt-1 text-sm text-pine-900/55">{unread} unread</p>}
        </div>
        {unread > 0 && (
          <form action={markNotificationsReadAction}>
            <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-xl border border-pine-900/15 bg-white px-4 text-sm font-medium text-pine-900 transition hover:border-pine-900/40">
              <CheckCheck className="h-4 w-4" /> Mark all read
            </button>
          </form>
        )}
      </header>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <BellOff className="mx-auto h-8 w-8 text-pine-700/40" />
          <p className="mt-3 font-display text-xl text-pine-950">Nothing yet</p>
          <p className="mt-1 text-sm text-pine-900/55">Booking updates and messages will appear here.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id}>
              <Link href={n.linkUrl ?? "/dashboard"} className="block">
                <Card className={`p-4 transition hover:shadow-md ${!n.readAt ? "border-pine-700/30 bg-pine-50/60" : ""}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-semibold text-pine-950">{n.title}</p>
                    <span className="shrink-0 text-[11px] text-pine-900/45">{relativeTime(n.createdAt)}</span>
                  </div>
                  {n.body && <p className="mt-0.5 text-[13px] leading-relaxed text-pine-900/65">{n.body}</p>}
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
