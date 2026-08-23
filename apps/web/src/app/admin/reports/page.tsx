import Link from "next/link";
import { Badge, Card, StatusBadge } from "@adera/ui/primitives";
import { listReports } from "@/server/services/reports.service";
import { TriageForm } from "./triage-form";
import { formatDate, relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SEVERITY_TONE = { LOW: "neutral", MEDIUM: "amber", HIGH: "red", CRITICAL: "red" } as const;

export default async function AdminReportsPage() {
  const reports = await listReports();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Safety reports</h1>
        <p className="mt-1 text-sm text-pine-900/55">Every report is triaged here. Critical ones page the whole team.</p>
      </header>

      {reports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">No reports</p>
          <p className="mt-1 text-sm text-pine-900/55">A quiet day is a good day.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {reports.map((r) => (
            <li key={r.id}>
              <Card className={`p-6 ${r.severity === "CRITICAL" && r.status !== "RESOLVED" && r.status !== "DISMISSED" ? "border-red-300 bg-red-50/40" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={SEVERITY_TONE[r.severity]}>{r.severity}</Badge>
                      <h2 className="font-display text-lg font-semibold text-pine-950">{r.category.replace(/_/g, " ")}</h2>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-[13px] text-pine-900/60">
                      Reported by {r.reporter.firstName} {r.reporter.lastName.charAt(0)}. ({r.reporter.role.toLowerCase()}) ·{" "}
                      about {r.targetType === "USER" ? "a user" : r.targetType === "BOOKING" ? "a booking" : r.targetType === "MESSAGE" ? "a message" : r.targetType === "JOB_POST" ? "a job post" : "a profile"}{" "}
                      ({r.targetId}) · {relativeTime(r.createdAt)}
                    </p>
                  </div>
                  {r.assignedTo && (
                    <span className="text-xs text-pine-900/45">assigned to {r.assignedTo.firstName}</span>
                  )}
                </div>

                <blockquote className="mt-3 rounded-xl bg-cream-100/70 px-4 py-3 text-sm leading-relaxed text-pine-950/85">
                  “{r.description}”
                </blockquote>

                {r.resolutionNotes && (
                  <p className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 text-sm text-emerald-900">
                    Resolution: {r.resolutionNotes}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-pine-900/10 pt-4">
                  <span className="text-xs text-pine-900/45">{formatDate(r.createdAt)} · ref {r.id.slice(-6)}</span>
                  {r.status !== "RESOLVED" && r.status !== "DISMISSED" ? (
                    <TriageForm reportId={r.id} />
                  ) : (
                    <Link href={`/admin/users?q=${encodeURIComponent(r.reporter.email)}`} className="text-xs font-semibold text-pine-700 hover:underline">
                      Look up reporter →
                    </Link>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
