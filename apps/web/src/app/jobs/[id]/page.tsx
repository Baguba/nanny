import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, StatusBadge, Stars, Avatar } from "@adera/ui/primitives";
import { getCurrentUser } from "@/server/auth/session";
import { prisma } from "@adera/database";
import { getJobForViewer } from "@/server/services/jobs.service";
import { ApplyForm } from "./apply-form";
import { ApplicationActions } from "./application-actions";
import { formatETB, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, getCurrentUser()]);
  const job = await getJobForViewer(id, user ?? { id: "", role: "" });
  if (!job) notFound();

  const isOwner = user?.id === job.parentId;
  let myApplication = null;
  if (user?.role === "CAREGIVER") {
    myApplication = await prisma.jobApplication.findUnique({
      where: { jobId_caregiverId: { jobId: job.id, caregiverId: user.id } },
    });
  }
  const canApply =
    user?.role === "CAREGIVER" && !myApplication && job.status === "OPEN" && !isOwner;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      {!user ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-900">
          <Link href="/login?next=/jobs/{id}" className="font-semibold underline underline-offset-2">Log in</Link>
          {" "}to apply — new here? Joining as a caregiver takes ~5 minutes.
        </div>
      ) : null}

      <Card className="p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-pine-950 sm:text-3xl">{job.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-pine-900/60">
              <span>{job.parent.firstName} {job.parent.lastName.charAt(0)}.</span>
              <span>·</span>
              <span>{job.subcity}, {job.city}</span>
              <span>·</span>
              <span>posted {formatDate(job.createdAt)}</span>
            </p>
          </div>
          <StatusBadge status={job.status} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="green">{job.serviceType === "NANNY" ? "Nanny & childcare" : "Housekeeping"}</Badge>
          {job.scheduleNote && <Badge>{job.scheduleNote}</Badge>}
          {job.budgetMinCents && (
            <Badge tone="amber">
              Budget {formatETB(job.budgetMinCents)}{job.budgetMaxCents ? `–${formatETB(job.budgetMaxCents)}` : "+"}/hr
            </Badge>
          )}
        </div>

        <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-pine-950/85">{job.description}</p>

        {canApply && (
          <div className="mt-6 border-t border-pine-900/10 pt-6">
            <ApplyForm jobId={job.id} />
          </div>
        )}

        {myApplication && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <p className="flex items-center justify-between text-sm font-semibold text-pine-950">
              You applied to this job
              <StatusBadge status={myApplication.status} />
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-pine-900/70">“{myApplication.coverNote}”</p>
            {myApplication.proposedRateCents && (
              <p className="mt-1 text-xs text-pine-900/55">Your proposed rate: {formatETB(myApplication.proposedRateCents)}/hr</p>
            )}
          </div>
        )}

        {isOwner && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-pine-900/10 pt-5">
            <p className="text-sm font-medium text-pine-950">{job.applications.length} applicant{job.applications.length === 1 ? "" : "s"}</p>
            <Link href="/dashboard/jobs" className="text-sm font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
              Manage in dashboard →
            </Link>
          </div>
        )}
      </Card>

      {/* Applicants (owner only) */}
      {isOwner && job.applications.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-xl font-semibold text-pine-950">Applicants</h2>
          <ul className="space-y-3">
            {job.applications.map((a) => {
              const cp = a.caregiver.caregiverProfile;
              return (
                <li key={a.id}>
                  <Card className="p-5">
                    <div className="flex items-start gap-4">
                      <Avatar name={`${a.caregiver.firstName} ${a.caregiver.lastName}`} src={a.caregiver.avatarKey} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/caregivers/${cp?.slug ?? ""}`} className="font-display text-lg font-semibold text-pine-950 hover:underline">
                            {a.caregiver.firstName} {a.caregiver.lastName.charAt(0)}.
                          </Link>
                          {cp && <Stars value={cp.ratingCount > 0 ? Math.round((cp.ratingSum / cp.ratingCount) * 10) / 10 : 0} count={cp.ratingCount} />}
                          <span className="text-xs text-pine-900/45">{cp?.yearsExperience ?? 0}+ yrs</span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-pine-950/80">{a.coverNote}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                          {a.proposedRateCents && <Badge tone="amber">Proposes {formatETB(a.proposedRateCents)}/hr</Badge>}
                          <span className="text-xs text-pine-900/45">applied {formatDate(a.createdAt)}</span>
                        </div>
                        {a.status === "PENDING" && <ApplicationActions applicationId={a.id} />}
                        {(a.status === "SHORTLISTED" || a.status === "HIRED") && (
                          <p className="mt-2"><StatusBadge status={a.status} /></p>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
