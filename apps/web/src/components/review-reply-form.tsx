"use client";

import { useActionState } from "react";
import { Field, Textarea } from "@adera/ui/primitives";
import { SubmitButton } from "@/components/submit-button";
import { replyReviewAction } from "@/server/actions/marketplace.actions";

export function ReviewReplyForm({ reviewId }: { reviewId: string }) {
  const [state, action] = useActionState(replyReviewAction, null);

  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="reviewId" value={reviewId} />
      <Field label="Reply publicly" hint="families considering you will see this">
        <Textarea name="reply" rows={2} required minLength={5} maxLength={800}
          placeholder="Thank the family or add context…" />
      </Field>
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
      <SubmitButton size="sm" variant="outline">Post reply</SubmitButton>
    </form>
  );
}
