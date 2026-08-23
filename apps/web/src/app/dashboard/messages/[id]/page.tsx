import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Avatar, Card } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { getThread } from "@/server/services/messaging.service";
import { MessageComposer } from "@/components/message-composer";
import { ThreadRefresher } from "@/components/thread-refresher";
import { ReportDialog } from "@/components/report-dialog";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, requireUser("/dashboard/messages")]);
  const thread = await getThread(id, user.id);
  if (!thread) notFound();

  return (
    <div className="mx-auto flex h-[calc(100vh-11rem)] max-w-3xl flex-col">
      <ThreadRefresher conversationId={thread.id} />

      <header className="flex items-center gap-3 border-b border-pine-900/10 pb-4">
        <Link href="/dashboard/messages" className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-pine-900/12 bg-white text-pine-900 md:hidden" aria-label="Back">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Avatar name={`${thread.counterpart.firstName} ${thread.counterpart.lastName}`} src={thread.counterpart.avatarKey} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-pine-950">
            {thread.counterpart.firstName} {thread.counterpart.lastName.charAt(0)}.
            <span className="ml-2 rounded-full bg-pine-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-pine-800">
              {thread.counterpart.role === "PARENT" ? "Parent" : "Caregiver"}
            </span>
          </p>
          {thread.contextLabel && <p className="text-xs text-pine-900/50">{thread.contextLabel}</p>}
        </div>
        <ReportDialog targetType="MESSAGE" targetId={thread.messages.at(-1)?.id ?? thread.id} label="Report" />
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto py-5">
        {thread.messages.length === 0 && (
          <p className="pt-10 text-center text-sm text-pine-900/45">Say selam 👋 — start the conversation below.</p>
        )}
        {thread.messages.map((m) => {
          const mine = m.senderId === user.id;
          return (
            <div key={m.id} className={mine ? "flex justify-end" : "flex justify-start"}>
              <div className={mine ? "max-w-[78%]" : "max-w-[78%]"}>
                <div className={
                  mine
                    ? "rounded-2xl rounded-br-md bg-pine-800 px-4 py-2.5 text-sm leading-relaxed text-cream-50"
                    : "rounded-2xl rounded-bl-md border border-pine-900/10 bg-white px-4 py-2.5 text-sm leading-relaxed text-pine-950"
                }>
                  {m.body}
                </div>
                <p className={`mt-1 text-[10px] text-pine-900/40 ${mine ? "text-right" : ""}`}>
                  {relativeTime(m.createdAt)}{mine ? (m.readAt ? " · read" : " · sent") : ""}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <Card className="overflow-hidden p-0">
        <MessageComposer conversationId={thread.id} />
      </Card>
    </div>
  );
}
