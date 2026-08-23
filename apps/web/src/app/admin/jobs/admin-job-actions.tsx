"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@adera/ui/primitives";

export function AdminJobActions({ jobId }: { jobId: string }) {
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
          const reason = window.prompt("Reason for closing this post (logged):") ?? "";
          if (!reason.trim()) return;
          startTransition(async () => {
            try {
              const { adminCloseJobAction } = await import("@/server/actions/admin.actions");
              const res = await adminCloseJobAction(jobId, reason);
              if (res?.error) throw new Error(res.error);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed");
            }
          });
        }}
      >
        {busy ? "…" : "Close post"}
      </Button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </span>
  );
}
