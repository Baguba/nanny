"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@adera/ui/primitives";

export function ApplicationActions({ applicationId }: { applicationId: string }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function respond(status: "SHORTLISTED" | "REJECTED" | "HIRED") {
    setError(null);
    await new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const { respondApplicationAction } = await import("@/server/actions/marketplace.actions");
          const res = await respondApplicationAction(applicationId, status);
          if (res?.error) setError(res.error);
        } finally {
          resolve();
        }
      });
    });
    router.refresh();
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => respond("HIRED")} disabled={busy}>Hire</Button>
        <Button size="sm" variant="outline" onClick={() => respond("SHORTLISTED")} disabled={busy}>Shortlist</Button>
        <Button size="sm" variant="ghost" onClick={() => respond("REJECTED")} disabled={busy}>Not a fit</Button>
      </div>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
