import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import type { SearchQuery } from "@adera/validation";
import { searchCaregivers } from "@/server/services/search.service";
import { parseSearch } from "@/lib/search-params";
import { CaregiverCard as CaregiverCardView } from "@/components/caregiver-card";
import { SearchFilters } from "@/components/search-filters";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find a verified nanny or housemaid in Addis Ababa",
  description:
    "Browse ID-verified nannies and housemaids across Addis Ababa. Filter by sub-city, language, rate and reviews. Book securely in ETB on Adera.",
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const query = parseSearch(sp);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950 sm:text-4xl">
          Verified caregivers in Addis Ababa
        </h1>
        <p className="text-sm text-pine-900/55">Every profile below passed document verification.</p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <Suspense fallback={<div className="h-64 rounded-2xl bg-white/60" />}>
            <SearchFilters />
          </Suspense>
          <div className="mt-4 rounded-2xl border border-pine-900/10 bg-pine-900/[0.04] p-5 text-sm leading-relaxed text-pine-900/70">
            <strong className="text-pine-950">Looking for work instead?</strong>{" "}
            Families post jobs with real budgets.{" "}
            <Link href="/dashboard/jobs" className="font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2 hover:text-pine-950">
              Browse job posts →
            </Link>
          </div>
        </aside>

        <Results query={query} />
      </div>
    </div>
  );
}

async function Results({ query }: { query: SearchQuery }) {
  const results = await searchCaregivers(query);

  if (results.total === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-16 text-center">
        <p className="font-display text-xl text-pine-950">No caregivers match those filters yet</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-pine-900/60">
          Try widening the sub-city or rate range — new verified caregivers join every week.
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-4 text-sm text-pine-900/55">
        <strong className="text-pine-950">{results.total}</strong> caregiver{results.total === 1 ? "" : "s"} found
        {results.pages > 1 && <> · page {results.page} of {results.pages}</>}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {results.items.map((c) => (
          <CaregiverCardView key={c.slug} c={c} />
        ))}
      </div>
      {results.pages > 1 && (
        <nav className="mt-8 flex justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: results.pages }, (_, i) => i + 1).map((p) => {
            const params = new URLSearchParams();
            for (const [k, v] of Object.entries(query)) {
              if (v !== undefined && v !== null && k !== "page") params.set(k, String(v));
            }
            params.set("page", String(p));
            return (
              <Link
                key={p}
                href={`/search?${params.toString()}`}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium transition ${
                  p === results.page
                    ? "bg-pine-900 text-cream-50"
                    : "border border-pine-900/12 bg-white text-pine-900 hover:border-pine-900/40"
                }`}
              >
                {p}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

