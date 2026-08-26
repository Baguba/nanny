"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@adera/ui/primitives";

type Result = { error?: string };

export function BookingActionButton({
  action,
  args,
  label,
  variant = "primary",
  confirmText,
  promptLabel,
}: {
  action: string;
  args: string[];
  label: string;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  confirmText?: string;
  promptLabel?: string;
}) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    const reason = promptLabel ? window.prompt(promptLabel) ?? undefined : undefined;

    let result: Result | undefined;
    await new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          if (action === "accept") {
            const { respondBookingAction } = await import("@/server/actions/marketplace.actions");
            result = await respondBookingAction(args[0]!, true);
          } else if (action === "decline") {
            const { respondBookingAction } = await import("@/server/actions/marketplace.actions");
            result = await respondBookingAction(args[0]!, false, reason);
          } else if (action === "cancel") {
            const { cancelBookingAction } = await import("@/server/actions/marketplace.actions");
            result = await cancelBookingAction(args[0]!, reason);
          } else if (action === "start") {
            const { lifecycleBookingAction } = await import("@/server/actions/marketplace.actions");
            result = await lifecycleBookingAction(args[0]!, "start_service");
          } else if (action === "complete") {
            const { lifecycleBookingAction } = await import("@/server/actions/marketplace.actions");
            result = await lifecycleBookingAction(args[0]!, "complete_service");
          } else if (action === "dispute") {
            const { disputeBookingAction } = await import("@/server/actions/marketplace.actions");
            result = await disputeBookingAction(args[0]!, reason ?? "Issue reported");
          } else if (action === "approve_completion") {
            const { approveCompletionAction } = await import("@/server/actions/marketplace.actions");
            result = await approveCompletionAction(args[0]!);
          }
        } finally {
          resolve();
        }
      });
    });

    if (result?.error) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <>
      <Button variant={variant} onClick={run} disabled={busy}>
        {busy ? "…" : label}
      </Button>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </>
  );
}
