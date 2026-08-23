"use client";

import { useActionState, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Card, Field, Select, Textarea } from "@adera/ui/primitives";
import { SubmitButton } from "./submit-button";
import { formatETB } from "@/lib/utils";

const DURATIONS = [2, 4, 6, 8, 10, 12];

export function BookingWidget({
  caregiverId,
  caregiverName,
  serviceTypes,
  rateCents,
}: {
  caregiverId: string;
  caregiverName: string;
  serviceTypes: string[];
  rateCents: number;
}) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [hours, setHours] = useState(4);

  const subtotal = Math.round((hours * rateCents));
  const fee = Math.round(subtotal * 0.12);

  const minDate = useMemo(() => {
    const d = new Date(Date.now() + 3 * 3_600_000);
    return d.toISOString().slice(0, 10);
  }, []);

  const [state, action] = useActionState(
    async (prev: unknown, fd: FormData) => {
      const { createBookingAction } = await import("@/server/actions/marketplace.actions");
      return createBookingAction(prev, fd);
    },
    null,
  );

  return (
    <Card className="p-6">
      <h3 className="font-display text-xl font-semibold text-pine-950">Book {caregiverName.split(" ")[0]}</h3>
      <p className="mt-1 text-sm text-pine-900/60">
        Request a time — they confirm, you pay securely, funds release after the session.
      </p>

      <form action={action} className="mt-5 space-y-4">
        <input type="hidden" name="caregiverId" value={caregiverId} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" required>
            <input
              type="date"
              name="date"
              required
              min={minDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl border border-pine-900/15 bg-white/80 focus:outline-none focus:border-pine-600 focus:ring-2 focus:ring-pine-600/15"
            />
          </Field>
          <Field label="Start time" required>
            <Select name="time" value={time} onChange={(e) => setTime(e.target.value)}>
              {Array.from({ length: 22 }, (_, i) => {
                const hour = 6 + Math.floor(i / 2);
                const min = i % 2 === 0 ? "00" : "30";
                return (
                  <option key={i} value={`${String(hour).padStart(2, "0")}:${min}`}>
                    {String(hour).padStart(2, "0")}:{min}
                  </option>
                );
              })}
            </Select>
          </Field>
        </div>
        <Field label="Duration">
          <Select name="durationHours" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {DURATIONS.map((d) => (
              <option key={d} value={d}>{d} hours</option>
            ))}
          </Select>
        </Field>
        {serviceTypes.length > 1 ? (
          <Field label="Service needed">
            <Select name="serviceType">
              {serviceTypes.map((t) => (
                <option key={t} value={t}>{t === "NANNY" ? "Nanny & childcare" : "Housekeeping"}</option>
              ))}
            </Select>
          </Field>
        ) : (
          <input type="hidden" name="serviceType" value={serviceTypes[0] ?? "NANNY"} />
        )}
        <Field label="Note to caregiver" hint="optional">
          <Textarea name="notes" rows={2} placeholder="Kids' ages, routines, gate code…" maxLength={600} />
        </Field>

        <div className="rounded-xl bg-cream-100/70 px-4 py-3 text-sm">
          <Row label={`${hours}h × ${formatETB(rateCents)}/hr`} value={formatETB(subtotal)} />
          <Row label="Adera service fee (12%)" value={formatETB(fee)} muted />
          <div className="mt-2 flex items-baseline justify-between border-t border-pine-900/10 pt-2">
            <span className="font-medium text-pine-950">Total</span>
            <span className="font-display text-xl font-semibold text-pine-950">{formatETB(subtotal + fee)}</span>
          </div>
        </div>

        {state?.error && <p className="text-sm text-red-700">{state.error}</p>}

        <button type="submit" className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-pine-900 font-medium text-cream-50 shadow-sm transition hover:bg-pine-800 disabled:opacity-45">
          <CalendarDays className="h-[18px] w-[18px]" />
          Send booking request
        </button>
        <p className="text-center text-xs text-pine-900/45">You won't be charged until the caregiver accepts.</p>
      </form>
    </Card>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className={muted ? "text-pine-900/55" : "text-pine-900/75"}>{label}</span>
      <span className={muted ? "text-pine-900/55" : "font-medium text-pine-950"}>{value}</span>
    </div>
  );
}
