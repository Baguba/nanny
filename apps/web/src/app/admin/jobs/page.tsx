import { Badge, Card, StatusBadge } from "@adera/ui/primitives";
import { adminListJobs } from "@/server/services/jobs.service";
import { AdminJobActions } from "./admin-job-actions";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  const jobs = await adminListJobs();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Job posts</h1>
        <p className="mt-1 text-sm text-pine-900/55">Moderate reverse job posts — close anything violating community rules.</p>
      </header>

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">No job posts yet</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {jobs.map((j) => (
            <li key={j.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-pine-950">{j.title}</h2>
                      <StatusBadge status={j.status} />
                      <Badge>{j.serviceType === "NANNY" ? "Nanny" : "Housekeeping"}</Badge>
                    </div>
                    <p className="mt-1 text-[13px] text-pine-900/55">
                      by {j.parent.firstName} {j.parent.lastName} ({j.parent.email}) · {j.subcity} · {formatDate(j.createdAt)} ·{" "}
                      {j._count.applications} applicants
                    </p>
                    <p className="mt-2 line-clamp-2 max-w-3xl text-sm text-pine-900/70">{j.description}</p>
                  </div>
                  {j.status !== "CLOSED" && <AdminJobActions jobId={j.id} />}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
