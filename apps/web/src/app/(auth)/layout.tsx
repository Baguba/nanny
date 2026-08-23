import Link from "next/link";
import { HeartHandshake } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="grain relative hidden flex-col justify-between overflow-hidden bg-pine-950 p-10 text-cream-50 lg:flex">
        <div
          aria-hidden
          className="absolute -bottom-40 -right-24 h-96 w-96 rounded-full opacity-25"
          style={{ background: "radial-gradient(closest-side, #c96f4a, transparent)" }}
        />
        <Link href="/" className="relative flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream-50 text-pine-950">
            <HeartHandshake className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <span className="font-display text-xl font-semibold">Adera</span>
        </Link>
        <div className="relative">
          <blockquote className="max-w-md font-display text-3xl font-light leading-snug">
            “The ID checks and escrow payment are what convinced my husband. Now she&rsquo;s basically family.”
          </blockquote>
          <p className="mt-4 text-sm text-cream-100/60">Sara M. — Bole, mother of two</p>
        </div>
        <p className="relative text-xs text-cream-100/40">አደራ — entrusted care · Addis Ababa</p>
      </aside>

      <main className="flex items-center justify-center bg-cream-50 px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
