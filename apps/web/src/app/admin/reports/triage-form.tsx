"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@adera/ui/primitives";

const ACTIONS: { status: "INVESTIGATING" | "RESOLVED" | "DISMISSED"; label: string; variant: "primary" | "outline" | "ghost"; prompt?: string }[] = [
  { status: "INVESTIGATING", label: "Take & investigate", variant: "primary" },
  { status: "RESOLVED", label: "Resolve", variant: "outline", prompt: "Resolution notes (required):" },
  { status: "DISMISSED", label: "Dismiss", variant: "ghost", prompt: "Why dismiss? (required):" },
];

export function TriageForm({ reportId }: { reportId: string }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function act(a: (typeof ACTIONS)[number]) {
    setError(null);
    let notes = "";
    if (a.prompt) {
      notes = window.prompt(a.prompt) ?? "";
      if (!notes.trim()) return;
    }
    await new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const res = await fetch("/api/admin/reports", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reportId, status: a.status, resolutionNotes: notes }),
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
    <div>
      <div className="flex flex-wrap gap-2">
        {ACTIONS.map((a) => (
          <Button key={a.status} size="sm" variant={a.variant} onClick={() => act(a)} disabled={busy}>
            {busy ? "…" : a.label}
          </Button>
        ))}
      </div>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
