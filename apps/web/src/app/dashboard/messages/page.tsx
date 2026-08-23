import Link from "next/link";
import { Avatar, Card } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { listConversations } from "@/server/services/messaging.service";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const user = await requireUser("/dashboard/messages");
  const conversations = await listConversations(user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Messages</h1>
        <p className="mt-1 text-sm text-pine-900/55">Chat before you book. Contact details stay private.</p>
      </header>

      {conversations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">No conversations yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-pine-900/55">
            {user.role === "PARENT"
              ? "Message any caregiver from their profile to start."
              : "When a family reaches out, it lands here."}
          </p>
          <Link
            href={user.role === "PARENT" ? "/search" : "/dashboard/jobs"}
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50"
          >
            {user.role === "PARENT" ? "Browse caregivers" : "Find families hiring"}
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link href={`/dashboard/messages/${c.id}`}>
                <Card className={c.unreadCount > 0 ? "border-pine-700/40 bg-pine-50/50 p-4 transition hover:shadow-md" : "p-4 transition hover:-translate-y-0.5 hover:shadow-md"}>
                  <div className="flex items-center gap-3.5">
                    <Avatar name={`${c.counterpart.firstName} ${c.counterpart.lastName}`} src={c.counterpart.avatarKey} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-pine-950">
                          {c.counterpart.firstName} {c.counterpart.lastName.charAt(0)}.
                        </p>
                        <span className="shrink-0 text-[11px] text-pine-900/45">{relativeTime(c.lastMessageAt)}</span>
                      </div>
                      <p className={`mt-0.5 truncate text-[13px] ${c.unreadCount > 0 ? "font-semibold text-pine-950" : "text-pine-900/55"}`}>
                        {c.lastMessage?.body ?? "No messages yet"}
                      </p>
                    </div>
                    {c.unreadCount > 0 && (
                      <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-clay-500 px-1.5 text-[11px] font-bold text-white">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
