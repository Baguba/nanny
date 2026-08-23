import Link from "next/link";
import { Card } from "@adera/ui/primitives";
import { CaregiverCard as CaregiverCardView } from "@/components/caregiver-card";
import { requireRole } from "@/server/auth/guards";
import { listFavourites } from "@/server/services/favourites.service";

export const dynamic = "force-dynamic";

export default async function FavouritesPage() {
  const user = await requireRole("PARENT", "/dashboard/favourites");
  const favourites = await listFavourites(user.id);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Favourites</h1>
        <p className="mt-1 text-sm text-pine-900/55">Caregivers you saved — compare and book when ready.</p>
      </header>

      {favourites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
          <p className="font-display text-xl text-pine-950">No favourites yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-pine-900/55">
            Tap the heart on any caregiver profile to save them here.
          </p>
          <Link href="/search" className="mt-4 inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50">
            Browse caregivers
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {favourites.map((c) => (
            <div key={c.slug} className="relative">
              <CaregiverCardView c={c} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

async function requireUser() {
  const mod = await import("@/server/auth/session");
  return mod.getSessionUser();
}
