"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@adera/ui/primitives";
import { FormError } from "@/components/submit-button";

export function ResendButton() {
  const [state, setState] = useState<{ error?: string; ok?: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="mt-6 space-y-3">
      {state?.ok && <p className="text-sm font-medium text-emerald-700">Email sent — check your inbox.</p>}
      {state?.error && <FormError error={state.error} />}
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="text-sm text-pine-900/60 hover:text-pine-950">Skip for now</Link>
        <Button
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const { resendVerificationAction } = await import("@/server/actions/auth.actions");
              setState(await resendVerificationAction());
            })
          }
        >
          {pending ? "Sending…" : "Resend email"}
        </Button>
      </div>
    </div>
  );
}
