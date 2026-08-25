import Link from "next/link";
import { HeartHandshake, UserRound } from "lucide-react";
import { getCurrentUser } from "@/server/auth/guards";
import { HeaderNav } from "./header-nav";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-pine-900/10 bg-cream-50">
      <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-pine-700 to-pine-950 text-cream-50 ring-1 ring-pine-950/15">
            <HeartHandshake className="h-5 w-5" strokeWidth={1.9} />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[19px] font-bold tracking-tight text-pine-950">Adera</span>
            <span className="block text-[11px] font-medium text-pine-900/55">Verified care · Addis Ababa</span>
          </span>
        </Link>

        <HeaderNav />

        <div className="flex shrink-0 items-center gap-2.5">
          {user ? (
            <>
              <span className="hidden text-sm font-semibold text-pine-950 sm:inline">
                {user.firstName} {user.lastName.charAt(0)}.
              </span>
              <Link
                href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-pine-800 px-5 text-[15px] font-semibold text-cream-50 shadow-sm transition hover:bg-pine-900"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-pine-900/20 bg-white px-4 text-[15px] font-semibold text-pine-950 transition hover:border-pine-900/40"
              >
                <UserRound className="h-[18px] w-[18px]" strokeWidth={1.9} />
                Sign in
              </Link>
              <Link
                href="/register"
                className="hidden h-11 items-center rounded-lg bg-pine-800 px-5 text-[15px] font-semibold text-cream-50 shadow-sm transition hover:bg-pine-900 sm:inline-flex"
              >
                Join free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
