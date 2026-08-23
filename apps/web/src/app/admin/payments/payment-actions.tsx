"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@adera/ui/primitives";

export function PayoutActions({ payoutId }: { payoutId: string }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => {
          if (!window.confirm("Release this payout to the caregiver's bank?")) return;
          startTransition(async () => {
            try {
              const { releasePayoutAction, releaseDuePayoutsAction } = await import("@/server/actions/admin.actions");
              const res: { error?: string } | void =
                payoutId === "*" ? await releaseDuePayoutsAction() : await releasePayoutAction(payoutId);
              if (res && "error" in res && res.error) throw new Error(res.error);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed");
            }
          });
        }}
      >
        {busy ? "…" : "Release now"}
      </Button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </span>
  );
}

export function RefundButton({ bookingId }: { bookingId: string }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <Button
        size="sm"
        variant="danger"
        disabled={busy}
        onClick={() => {
          if (!window.confirm("Refund the family in full and cancel this booking?")) return;
          startTransition(async () => {
            try {
              const { adminRefundAction } = await import("@/server/actions/admin.actions");
              const res = await adminRefundAction(bookingId);
              if (res?.error) throw new Error(res.error);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed");
            }
          });
        }}
      >
        {busy ? "…" : "Refund"}
      </Button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </span>
  );
}
