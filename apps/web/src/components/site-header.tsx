import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { getCurrentUser } from "@/server/auth/guards";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const initial = user ? `${user.firstName} ${user.lastName.charAt(0)}.` : null;

  return (
    <header className="sticky top-0 z-40 border-b border-pine-900/10 bg-cream-50/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pine-900 text-cream-50">
            <HeartHandshake className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <span className="font-display text-[22px] font-semibold tracking-tight text-pine-950">Adera</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-pine-900/75 md:flex">
          <Link href="/search" className="transition hover:text-pine-950">Find a caregiver</Link>
          <Link href="/become-a-caregiver" className="transition hover:text-pine-950">Become a caregiver</Link>
          <Link href="/safety" className="transition hover:text-pine-950">Trust &amp; safety</Link>
          <Link href="/faq" className="transition hover:text-pine-950">FAQ</Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              {initial && (
                <span className="hidden text-sm font-medium text-pine-900 sm:inline">{initial}</span>
              )}
              <Link
                href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                className="inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50 shadow-sm transition hover:bg-pine-800"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-medium text-pine-900 transition hover:bg-pine-100/60">
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-10 items-center rounded-xl bg-pine-900 px-4 text-sm font-medium text-cream-50 shadow-sm transition hover:bg-pine-800"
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
