"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { cn } from "@adera/ui/primitives";

interface MethodOption {
  value: string;
  label: string;
  hint: string;
}

export function PayForm({ bookingId, mock, methods }: { bookingId: string; mock: boolean; methods: MethodOption[] }) {
  const [selected, setSelected] = useState(methods[0]?.value ?? "TELEBIRR");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function pay() {
    setError(null);
    setBusy(true);
    try {
      const { payBookingAction, mockSettlePaymentAction } = await import("@/server/actions/marketplace.actions");
      const fd = new FormData();
      fd.set("bookingId", bookingId);
      fd.set("method", selected);
      const res = await payBookingAction({}, fd);
      if (res?.error) {
        setError(res.error);
        return;
      }

      if (res?.redirectUrl) {
        if (mock) {
          // Simulated hosted-gateway step: the mock provider instantly fires its callback.
          const ref = new URLSearchParams(res.redirectUrl.split("?")[1] ?? "").get("ref");
          if (ref) {
            await mockSettlePaymentAction(ref);
          }
          router.push(`/dashboard/bookings/${bookingId}?paid=1`);
          router.refresh();
        } else {
          // Real gateway: send the parent to the hosted checkout page.
          window.location.href = res.redirectUrl;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5">
      <div className="space-y-2">
        {methods.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => setSelected(m.value)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition",
              selected === m.value ? "border-pine-700 bg-pine-50/60" : "border-pine-900/12 hover:border-pine-900/35",
            )}
          >
            <span className={cn("h-4 w-4 rounded-full border-[5px] transition", selected === m.value ? "border-pine-700 bg-white" : "border-pine-900/20 bg-white")} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-pine-950">{m.label}</span>
              <span className="block text-xs text-pine-900/55">{m.hint}</span>
            </span>
          </button>
        ))}
      </div>

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-clay-500 font-semibold text-white shadow-sm transition hover:bg-clay-400 disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-[18px] w-[18px]" />}
        {busy ? "Contacting gateway…" : "Pay securely"}
      </button>
    </div>
  );
}
