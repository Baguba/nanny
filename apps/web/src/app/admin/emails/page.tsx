import { Badge, Card } from "@adera/ui/primitives";
import { prisma } from "@adera/database";
import { processOutbox } from "@/server/services/email.service";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEmailsPage() {
  await processOutbox(10);
  const emails = await prisma.emailOutbox.findMany({ orderBy: { createdAt: "desc" }, take: 50 });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Email outbox</h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-pine-900/55">
          In-app notifications come first; these are the transactional emails (verification, receipts, payouts).
          Dev transport prints to console — wire SMTP in <code>email.service.ts</code> for production.
        </p>
      </header>

      {emails.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">Outbox empty</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {emails.map((m) => (
            <li key={m.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-pine-950">{m.subject}</p>
                  <Badge tone={m.status === "SENT" ? "green" : m.status === "FAILED" ? "red" : "amber"}>{m.status}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-pine-900/55">
                  to {m.to} · queued {formatDateTime(m.createdAt)}{m.sentAt ? ` · sent ${formatDateTime(m.sentAt)}` : ""}
                  {m.error ? ` · ${m.error}` : ""}
                </p>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-cream-100/70 p-3 font-sans text-[13px] leading-relaxed text-pine-900/75">
                  {m.body}
                </pre>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
