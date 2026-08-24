"use client";

import { useMemo, useState } from "react";
import { Button, Card, Field, Input } from "@adera/ui/primitives";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6);

interface Rule {
  weekday: number;
  startMinute: number;
  endMinute: number;
}

function covers(rules: Rule[], weekday: number, hour: number): boolean {
  const minute = hour * 60;
  return rules.some((r) => r.weekday === weekday && r.startMinute <= minute && minute + 30 <= r.endMinute);
}

export function AvailabilityEditor({ initialRules }: { initialRules: Rule[] }) {
  const [rules, setRules] = useState<Rule[]>(initialRules);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockReason, setBlockReason] = useState("");

  function toggle(weekday: number, hour: number) {
    setSaved(false);
    const minute = hour * 60;
    const idx = rules.findIndex((r) => r.weekday === weekday && r.startMinute <= minute && minute < r.endMinute);
    if (idx >= 0) {
      const next: Rule[] = [];
      for (let i = 0; i < rules.length; i++) {
        const r = rules[i]!;
        if (i !== idx) {
          next.push(r);
          continue;
        }
        const on = r.startMinute <= minute && minute < r.endMinute;
        if (!on) {
          next.push(r);
          continue;
        }
        if (minute - r.startMinute >= 30) next.push({ weekday, startMinute: r.startMinute, endMinute: minute });
        if (r.endMinute - (minute + 30) >= 30) next.push({ weekday, startMinute: minute + 30, endMinute: r.endMinute });
      }
      setRules(next);
    } else {
      setRules((rs) => [...rs, { weekday, startMinute: minute, endMinute: minute + 30 }]);
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setSaved(true);
      setTimeout(() => window.location.reload(), 400);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  function selectAll() {
    setSaved(false);
    setRules(DAYS.flatMap((_, wd) => HOURS.map((hour) => ({ weekday: wd, startMinute: hour * 60, endMinute: hour * 60 + 30 }))));
  }

  function selectWeekdays() {
    setSaved(false);
    const inHours = HOURS.filter((h) => h >= 8 && h < 18);
    setRules(DAYS.slice(1, 6).flatMap((_, i) => inHours.map((hour) => ({ weekday: i + 1, startMinute: hour * 60, endMinute: hour * 60 + 30 }))));
  }

  function clearAll() {
    setSaved(false);
    setRules([]);
  }

  async function addBlock() {
    setError(null);
    try {
      const res = await fetch("/api/availability/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAt: blockStart, endAt: blockEnd, reason: blockReason }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to add time off");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  const totalHours = useMemo(
    () => rules.reduce((s, r) => s + (r.endMinute - r.startMinute), 0) / 60,
    [rules],
  );

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-pine-950">Weekly availability</h2>
            <p className="text-sm text-pine-900/55">
              Tap cells to toggle 30-minute slots. Families can only book inside these hours. Currently{" "}
              <strong>{Math.round(totalHours)}h/week</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {saved && <span className="text-sm font-medium text-emerald-700">Saved ✓</span>}
            {error && <span className="text-sm text-red-700">{error}</span>}
            <Button variant="secondary" onClick={selectAll} disabled={busy}>Select all</Button>
            <Button variant="secondary" onClick={selectWeekdays} disabled={busy}>Weekdays 8–18</Button>
            <Button variant="secondary" onClick={clearAll} disabled={busy}>Clear</Button>
            <Button onClick={save} disabled={busy}>
              {busy ? "Saving…" : "Save availability"}
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-[3px]">
            <thead>
              <tr>
                <th className="w-14" />
                {DAYS.map((d, wd) => (
                  <th key={d} className={`pb-1 text-xs font-semibold ${wd === 0 || wd === 6 ? "text-pine-900/40" : "text-pine-950"}`}>
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HOURS.map((hour) => (
                <tr key={hour}>
                  <td className="pr-2 text-right text-[10px] tabular-nums text-pine-900/45">{String(hour).padStart(2, "0")}:00</td>
                  {DAYS.map((_, wd) => {
                    const on = covers(rules, wd, hour);
                    return (
                      <td key={wd}>
                        <button
                          type="button"
                          aria-label={`${DAYS[wd]} ${hour}:00`}
                          onClick={() => toggle(wd, hour)}
                          className={`h-6 w-full rounded-md transition-colors ${
                            on ? "bg-pine-600 hover:bg-pine-500" : "bg-pine-900/[0.06] hover:bg-pine-200"
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-xl font-semibold text-pine-950">Block time off</h2>
        <p className="mt-1 text-sm text-pine-900/55">
          Going away or busy? Blocking prevents new bookings in this period — even inside your weekly hours.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1.2fr_auto] sm:items-end">
          <Field label="From">
            <Input type="datetime-local" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} />
          </Field>
          <Field label="Until">
            <Input type="datetime-local" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} />
          </Field>
          <Field label="Reason" hint="shown to families">
            <Input value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="e.g. Family event out of town" maxLength={140} />
          </Field>
          <Button variant="secondary" onClick={addBlock} disabled={!blockStart || !blockEnd}>Add block</Button>
        </div>
      </Card>
    </div>
  );
}
