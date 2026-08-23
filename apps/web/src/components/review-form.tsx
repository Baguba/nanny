"use client";

import { useActionState, useState } from "react";
import { Card, Field, Textarea } from "@adera/ui/primitives";
import { cn } from "@adera/ui/primitives";
import { SubmitButton } from "./submit-button";
import { createReviewAction } from "@/server/actions/marketplace.actions";

export function ReviewForm({ bookingId, caregiverName }: { bookingId: string; caregiverName: string }) {
  const [rating, setRating] = useState(0);
  const [state, action] = useActionState(createReviewAction, null);

  return (
    <Card className="p-6">
      <h2 className="font-display text-xl font-semibold text-pine-950">How was your session with {caregiverName}?</h2>
      <p className="mt-1 text-sm text-pine-900/60">Honest reviews keep the community safe for every family.</p>
      <form action={action} className="mt-4 space-y-4">
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="rating" value={rating} />
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`}
              className={cn("text-3xl leading-none transition-transform hover:scale-110", n <= rating ? "text-[#d99a2b]" : "text-pine-900/20")}>
              ★
            </button>
          ))}
        </div>
        <Field label="Your review" hint="minimum 20 characters" required error={state?.fieldErrors?.comment}>
          <Textarea name="comment" rows={4} required minLength={20} maxLength={1200}
            placeholder="What went well? Anything families should know?" />
        </Field>
        {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
        {state && !state.error && Object.keys(state).length === 0 && (
          <p className="text-sm font-medium text-emerald-700">Review published — thank you!</p>
        )}
        <SubmitButton disabled={rating === 0}>Publish review</SubmitButton>
      </form>
    </Card>
  );
}
