import Link from "next/link";
import { Badge, Card, StatusBadge } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { listMyJobPosts, listApplicationsForCaregiver, browseJobs } from "@/server/services/jobs.service";
import { formatETB, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardJobsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser("/dashboard/jobs");
  const { tab } = await searchParams;

  if (user.role === "PARENT") {
    return <ParentJobs />;
  }
  return <CaregiverJobs tab={tab ?? "browse"} />;
}

async function ParentJobs() {
  const user = await requireUser();
  const jobs = await listMyJobPosts(user.id);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">My job posts</h1>
          <p className="mt-1 text-sm text-pine-900/55">Describe what you need — let verified caregivers apply.</p>
        </div>
        <Link href="/jobs/new" className="inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50 transition hover:bg-pine-800">
          + Post a job
        </Link>
      </header>

      {jobs.length === 0 ? (
        <EmptyJobs
          title="No job posts yet"
          body="Posting is free — most families get 3+ applicants within a day."
          ctaHref="/jobs/new"
          ctaLabel="Post your first job"
        />
      ) : (
        <ul className="space-y-3">
          {jobs.map((j) => {
            const applicants = j.applications.length;
            const shortlisted = j.applications.filter((a) => ["SHORTLISTED", "HIRED"].includes(a.status)).length;
            return (
              <li key={j.id}>
                <Card className="p-5 transition hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-semibold text-pine-950">{j.title}</h2>
                        <StatusBadge status={j.status} />
                      </div>
                      <p className="mt-1 text-[13px] text-pine-900/55">
                        {j.subcity}, {j.city} · posted {formatDate(j.createdAt)} · {j.serviceType === "NANNY" ? "Nanny" : "Housekeeping"}
                        {j.budgetMinCents && j.budgetMaxCents
                          ? ` · ${formatETB(j.budgetMinCents)}–${formatETB(j.budgetMaxCents)}/hr`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-display text-xl font-semibold text-pine-950">{applicants}</p>
                        <p className="text-[11px] uppercase tracking-wide text-pine-900/45">applicants</p>
                      </div>
                      <Link href={`/jobs/${j.id}`} className="inline-flex h-9 items-center rounded-lg bg-pine-900 px-3.5 text-sm font-medium text-cream-50 hover:bg-pine-800">
                        Manage
                      </Link>
                    </div>
                  </div>
                  {shortlisted > 0 && (
                    <p className="mt-2 text-xs font-medium text-emerald-700">{shortlisted} shortlisted</p>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

async function CaregiverJobs({ tab }: { tab: string }) {
  const user = await requireUser();
  const [openJobs, applications] = await Promise.all([browseJobs({}), listApplicationsForCaregiver(user.id)]);
  void tab;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Find jobs</h1>
        <p className="mt-1 text-sm text-pine-900/55">Families posting what they need — apply with your rate.</p>
      </header>

      {applications.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-pine-900/50">My applications</h2>
          <ul className="space-y-2">
            {applications.slice(0, 6).map((a) => (
              <li key={a.id}>
                <Link href={`/jobs/${a.job.id}`}>
                  <Card className="flex items-center justify-between gap-3 p-4 transition hover:shadow-md">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-pine-950">{a.job.title}</span>
                      <span className="block text-xs text-pine-900/50">{a.job.subcity} · applied {formatDate(a.createdAt)}</span>
                    </span>
                    <StatusBadge status={a.status} />
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-pine-900/50">Open posts ({openJobs.length})</h2>
        {openJobs.length === 0 ? (
          <EmptyJobs title="No open jobs right now" body="Check back soon — families post daily." ctaHref="/dashboard/profile" ctaLabel="Polish my profile instead" />
        ) : (
          <ul className="space-y-3">
            {openJobs.map((j) => (
              <li key={j.id}>
                <Card className="p-5 transition hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-semibold text-pine-950">{j.title}</h3>
                        <Badge>{j.serviceType === "NANNY" ? "Nanny" : "Housekeeping"}</Badge>
                      </div>
                      <p className="mt-1 text-[13px] text-pine-900/55">
                        {j.parent.firstName} {j.parent.lastName.charAt(0)}. · {j.subcity}, {j.city}
                        {j.scheduleNote ? ` · ${j.scheduleNote}` : ""}
                      </p>
                    </div>
                    {j.budgetMinCents && (
                      <p className="text-right">
                        <span className="block font-display text-lg font-semibold text-pine-950">{formatETB(j.budgetMinCents)}{j.budgetMaxCents ? `–${formatETB(j.budgetMaxCents)}` : "+"}</span>
                        <span className="text-[11px] uppercase tracking-wide text-pine-900/45">budget/hr</span>
                      </p>
                    )}
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-pine-900/70">{j.description}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs text-pine-900/45">{j._count.applications} applicants · posted {formatDate(j.createdAt)}</span>
                    <Link href={`/jobs/${j.id}`} className="inline-flex h-9 items-center rounded-lg bg-pine-900 px-4 text-sm font-medium text-cream-50 hover:bg-pine-800">
                      View &amp; apply
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function EmptyJobs({ title, body, ctaHref, ctaLabel }: { title: string; body: string; ctaHref: string; ctaLabel: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
      <p className="font-display text-xl text-pine-950">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-pine-900/55">{body}</p>
      <Link href={ctaHref} className="mt-4 inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50">
        {ctaLabel}
      </Link>
    </div>
  );
}
