import Link from "next/link";
import { Card } from "@adera/ui/primitives";
import { listVerificationQueue } from "@/server/services/admin.service";
import { VerificationCard } from "./verification-card";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminVerificationsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const valid = status === "VERIFIED" || status === "REJECTED" ? (status as "VERIFIED" | "REJECTED") : undefined;
  const queue = await listVerificationQueue(valid);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Verifications</h1>
          <p className="mt-1 text-sm text-pine-900/55">
            Approve the National ID <em>and</em> education document before verifying a caregiver.
          </p>
        </div>
        <nav className="flex gap-2">
          {[
            ["", "Queue"],
            ["VERIFIED", "Verified"],
            ["REJECTED", "Rejected"],
          ].map(([v, l]) => (
            <Link
              key={v}
              href={v ? `/admin/verifications?status=${v}` : "/admin/verifications"}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                (status ?? "") === v ? "bg-pine-900 text-cream-50" : "border border-pine-900/12 bg-white text-pine-900/70 hover:border-pine-900/35"
              }`}
            >
              {l}
            </Link>
          ))}
        </nav>
      </header>

      {queue.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">All clear 🎉</p>
          <p className="mt-1 text-sm text-pine-900/55">No caregivers in this queue.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {queue.map((c) => (
            <li key={c.userId}>
              <VerificationCard
                caregiver={{
                  userId: c.userId,
                  name: `${c.user.firstName} ${c.user.lastName}`,
                  email: c.user.email,
                  phone: c.user.phone,
                  city: c.user.city,
                  subcity: c.user.subcity,
                  avatarKey: c.user.avatarKey,
                  memberSince: formatDate(c.user.createdAt),
                  serviceTypes: c.serviceTypes,
                  yearsExperience: c.yearsExperience,
                  educationLevel: c.educationLevel,
                  educationDetail: c.educationDetail,
                  verification: c.verification,
                  submittedAt: c.submittedAt ? formatDate(c.submittedAt) : null,
                  documents: c.user.documents.map((d) => ({
                    id: d.id,
                    type: d.type,
                    label: d.label,
                    storageKey: d.storageKey,
                    mimeType: d.mimeType,
                    status: d.status,
                    notes: d.notes,
                  })),
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
