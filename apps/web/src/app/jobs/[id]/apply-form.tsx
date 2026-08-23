"use client";

import { useActionState } from "react";
import { Card, Field, Textarea, Input } from "@adera/ui/primitives";
import { SubmitButton } from "@/components/submit-button";
import { applyToJobAction } from "@/server/actions/marketplace.actions";

export function ApplyForm({ jobId }: { jobId: string }) {
  const [state, action] = useActionState(applyToJobAction, null);

  if (state && Object.keys(state).length === 1 && state.ok) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm font-medium text-emerald-800">
        Application sent ✓ — the family will see your profile and note. Good luck!
      </div>
    );
  }

  return (
    <Card className="bg-cream-100/50 p-5">
      <h2 className="font-display text-lg font-semibold text-pine-950">Apply for this job</h2>
      <form action={action} className="mt-3 space-y-4">
        <input type="hidden" name="jobId" value={jobId} />
        <Field label="Introduce yourself" hint="why you're a great fit (30+ chars)" required error={state?.fieldErrors?.coverNote}>
          <Textarea name="coverNote" rows={4} required minLength={30} maxLength={1500}
            placeholder="Relevant experience with this family's needs, your approach, availability…" />
        </Field>
        <Field label="Your proposed rate (ETB/hr)" hint="optional — leave blank to keep your profile rate">
          <Input type="number" name="proposedRateBirr" min={30} max={2000} step={10} />
        </Field>
        {state?.error && !state.fieldErrors && <p className="text-sm text-red-700">{state.error}</p>}
        <SubmitButton>Send application</SubmitButton>
      </form>
    </Card>
  );
}
