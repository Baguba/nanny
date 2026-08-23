"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@adera/ui/primitives";

export function UserRowActions({ userId, suspended }: { userId: string; suspended: boolean }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    setError(null);
    const reason = window.prompt(
      suspended ? "Reason for reinstatement (optional):" : "Reason for suspension (logged for audit):"
    ) ?? "";
    await new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const res = await fetch("/api/admin/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, action: suspended ? "REACTIVATE" : "SUSPEND", reason }),
          });
          const data = (await res.json()) as { error?: string };
          if (!res.ok) throw new Error(data.error ?? "Failed");
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed");
        } finally {
          resolve();
        }
      });
    });
  }

  return (
    <>
      <Button size="sm" variant={suspended ? "outline" : "danger"} onClick={run} disabled={busy}>
        {busy ? "…" : suspended ? "Reinstate" : "Suspend"}
      </Button>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </>
  );
}
