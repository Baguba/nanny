"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Flag } from "lucide-react";
import { Button, Field, Select, Textarea } from "@adera/ui/primitives";
import { SubmitButton } from "./submit-button";

const CATEGORIES = [
  ["CHILD_SAFETY", "Child safety concern"],
  ["HARASSMENT", "Harassment or abuse"],
  ["INAPPROPRIATE_CONDUCT", "Inappropriate conduct"],
  ["PAYMENT_FRAUD", "Payment fraud or scam"],
  ["IMPERSONATION", "Impersonation"],
  ["FALSE_INFORMATION", "False information"],
  ["OTHER", "Something else"],
] as const;

export function ReportDialog({
  targetType,
  targetId,
  label = "Report a problem",
}: {
  targetType: "USER" | "BOOKING" | "MESSAGE" | "JOB_POST" | "PROFILE";
  targetId: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const { createReportAction } = await import("@/server/actions/marketplace.actions");
      fd.set("targetType", targetType);
      fd.set("targetId", targetId);
      const res = await createReportAction({}, fd);
      if (res.error) {
        setError(res.error);
        return;
      }
      setDone(true);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-pine-900/50 transition hover:text-red-700"
      >
        <Flag className="h-3.5 w-3.5" />
        {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-pine-950/40 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-pine-900/10 bg-white p-6 shadow-2xl">
            <h3 className="font-display text-xl font-semibold text-pine-950">Report a safety concern</h3>
            <p className="mt-1 text-sm text-pine-900/60">
              Our trust &amp; safety team reviews every report, usually within a few hours.
            </p>

            {done ? (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                Thank you — your report is with our safety team. We may contact you for more detail.
                <div className="mt-4">
                  <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>Close</Button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="mt-5 space-y-4">
                <Field label="What's happening?" required>
                  <Select name="category" required defaultValue="">
                    <option value="" disabled>Select a category…</option>
                    {CATEGORIES.map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Describe what happened" hint="30+ characters helps us act fast" required>
                  <Textarea name="description" rows={4} required minLength={30} maxLength={4000}
                    placeholder="Include times, what was said or done, and anything our team should check." />
                </Field>
                {error && <p className="text-sm text-red-700">{error}</p>}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
                  <SubmitButton size="sm" pendingLabel="Sending…">Send report</SubmitButton>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {pending && null}
    </>
  );
}
