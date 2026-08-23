"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Image as ImageIcon } from "lucide-react";
import { Avatar, Card, StatusBadge } from "@adera/ui/primitives";

interface Doc {
  id: string;
  type: string;
  label: string | null;
  storageKey: string;
  mimeType: string;
  status: string;
  notes: string | null;
}

export interface VerificationCaregiver {
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  subcity: string | null;
  avatarKey: string | null;
  memberSince: string;
  serviceTypes: string[];
  yearsExperience: number;
  educationLevel: string | null;
  educationDetail: string | null;
  verification: string;
  submittedAt: string | null;
  documents: Doc[];
}

export function VerificationCard({ caregiver }: { caregiver: VerificationCaregiver }) {
  const [busyDoc, setBusyDoc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function decideDoc(documentId: string, decision: "APPROVED" | "REJECTED") {
    setBusyDoc(documentId);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("documentId", documentId);
      fd.set("decision", decision);
      if (decision === "REJECTED") {
        const notes = window.prompt("Reason shown to the caregiver:") ?? "";
        fd.set("notes", notes);
      }
      const res = await fetch("/api/admin/documents", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)), headers: { "Content-Type": "application/json" } });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusyDoc(null);
    }
  }

  async function decideVerification(decision: "VERIFIED" | "REJECTED") {
    setError(null);
    if (decision === "REJECTED") {
      const note = window.prompt("Reason for rejection (shown to the caregiver):") ?? "";
      await post({ userId: caregiver.userId, decision, note });
      return;
    }
    await post({ userId: caregiver.userId, decision });
  }

  async function post(body: Record<string, string>) {
    setError(null);
    try {
      const res = await fetch("/api/admin/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  const idApproved = caregiver.documents.some((d) => d.type === "NATIONAL_ID" && d.status === "APPROVED");
  const eduApproved = caregiver.documents.some((d) => d.type === "EDUCATION" && d.status === "APPROVED");

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Avatar name={caregiver.name} src={caregiver.avatarKey} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-semibold text-pine-950">{caregiver.name}</h2>
              <StatusBadge status={caregiver.verification} />
            </div>
            <p className="mt-1 text-[13px] text-pine-900/60">
              {caregiver.email} · {caregiver.phone ?? "no phone"} · {caregiver.subcity ?? caregiver.city ?? "—"} · joined {caregiver.memberSince}
              {caregiver.submittedAt ? ` · submitted ${caregiver.submittedAt}` : ""}
            </p>
            <p className="mt-1.5 text-[13px] text-pine-900/70">
              <strong>{caregiver.yearsExperience}y exp</strong> ·{" "}
              {caregiver.serviceTypes.map((t) => (t === "NANNY" ? "Nanny" : "Housekeeping")).join(", ")} ·{" "}
              {caregiver.educationLevel}: {caregiver.educationDetail}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!idApproved || !eduApproved || busyDoc !== null}
              onClick={() => decideVerification("VERIFIED")}
              className="inline-flex h-10 items-center rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-40"
              title={!idApproved || !eduApproved ? "Approve both critical documents first" : undefined}
            >
              Verify caregiver
            </button>
            <button
              type="button"
              onClick={() => decideVerification("REJECTED")}
              className="inline-flex h-10 items-center rounded-xl border border-red-200 px-4 text-sm font-medium text-red-800 transition hover:bg-red-50"
            >
              Reject
            </button>
          </div>
          {(!idApproved || !eduApproved) && (
            <span className="text-[11px] text-pine-900/50">Requires both documents approved</span>
          )}
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      {/* Documents */}
      <div className="mt-5 grid gap-3 border-t border-pine-900/10 pt-5 sm:grid-cols-2">
        {caregiver.documents.map((doc) => (
          <div key={doc.id} className="rounded-xl border border-pine-900/12 bg-cream-100/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-pine-950">
                {doc.mimeType.startsWith("image/") ? <ImageIcon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                {doc.type === "NATIONAL_ID" ? "National ID" : doc.type === "EDUCATION" ? "Education doc" : doc.label ?? doc.type}
              </p>
              <StatusBadge status={doc.status} />
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.open(`/api/files/${doc.storageKey}`, "_blank", "noopener")}
                className="text-xs font-semibold text-pine-700 underline underline-offset-2 hover:text-pine-950"
              >
                View document
              </button>
              <span className="text-pine-900/25">|</span>
              <button type="button" disabled={busyDoc === doc.id}
                onClick={() => decideDoc(doc.id, "APPROVED")}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 disabled:opacity-50">
                Approve
              </button>
              <button type="button" disabled={busyDoc === doc.id}
                onClick={() => decideDoc(doc.id, "REJECTED")}
                className="text-xs font-semibold text-red-700 hover:text-red-900 disabled:opacity-50">
                Reject
              </button>
              {busyDoc === doc.id && <span className="text-xs text-pine-900/45">saving…</span>}
            </div>
            {doc.notes && <p className="mt-1.5 text-xs text-pine-900/55">Note: {doc.notes}</p>}
          </div>
        ))}
        {caregiver.documents.length === 0 && (
          <p className="rounded-xl border border-dashed border-pine-900/20 px-4 py-6 text-center text-sm text-pine-900/50 sm:col-span-2">
            No documents uploaded.
          </p>
        )}
      </div>

    </Card>
  );
}