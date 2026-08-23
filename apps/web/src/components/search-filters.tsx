"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Card, Select } from "@adera/ui/primitives";
import { ADDIS_SUBCITIES, LANGUAGES } from "@/lib/utils";

export function SearchFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(patch: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    router.push(`/search?${next.toString()}`);
  }

  return (
    <Card className="p-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update({ q });
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pine-900/40" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, skill, or keyword…"
            className="h-11 w-full rounded-xl border border-pine-900/15 bg-white/80 pl-10 pr-3 text-sm placeholder:text-pine-900/35 focus:outline-none focus:border-pine-600 focus:ring-2 focus:ring-pine-600/15"
          />
        </div>
        <button type="submit" className="h-11 rounded-xl bg-pine-900 px-5 text-sm font-medium text-cream-50 transition hover:bg-pine-800">
          Search
        </button>
      </form>

      <div className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-pine-900/45">
        <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
      </div>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-pine-950">Service</span>
          <Select value={params.get("type") ?? ""} onChange={(e) => update({ type: e.target.value })}>
            <option value="">Any service</option>
            <option value="NANNY">Nanny &amp; childcare</option>
            <option value="HOUSEMAID">Housekeeping</option>
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-pine-950">Sub-city</span>
          <Select value={params.get("subcity") ?? ""} onChange={(e) => update({ subcity: e.target.value })}>
            <option value="">All Addis Ababa</option>
            {ADDIS_SUBCITIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-pine-950">Language</span>
          <Select value={params.get("language") ?? ""} onChange={(e) => update({ language: e.target.value })}>
            <option value="">Any language</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-pine-950">Max rate (ETB/hr)</span>
          <Select value={params.get("maxRateBirr") ?? ""} onChange={(e) => update({ maxRateBirr: e.target.value })}>
            <option value="">No limit</option>
            {[15000, 20000, 25000, 30000, 40000].map((v) => (
              <option key={v} value={String(v / 100)}>Up to ETB {v / 100}</option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-pine-950">Minimum rating</span>
          <Select value={params.get("minRating") ?? ""} onChange={(e) => update({ minRating: e.target.value })}>
            <option value="">Any</option>
            <option value="3">3★+</option>
            <option value="4">4★+</option>
            <option value="4.5">4.5★+</option>
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-pine-950">Sort by</span>
          <Select value={params.get("sort") ?? "recommended"} onChange={(e) => update({ sort: e.target.value })}>
            <option value="recommended">Recommended</option>
            <option value="rating">Highest rated</option>
            <option value="rate_asc">Lowest rate</option>
            <option value="experience">Most experienced</option>
          </Select>
        </label>
      </div>
    </Card>
  );
}
