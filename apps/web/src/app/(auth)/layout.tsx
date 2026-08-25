import Link from "next/link";
import { HeartHandshake } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-pine-950 p-10 text-cream-50 lg:flex">
        <div
          aria-hidden
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/hero-family.jpg')" }}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-pine-950/70 via-pine-950/55 to-pine-950/85" />

        <Link href="/" className="relative flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream-50 text-pine-950">
            <HeartHandshake className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <span className="font-display text-xl font-semibold">Adera</span>
        </Link>

        <div className="relative">
          <blockquote className="max-w-md font-display text-3xl font-light leading-snug drop-shadow-md">
            &ldquo;The ID checks and escrow payment are what convinced my husband. Now she&rsquo;s basically family.&rdquo;
          </blockquote>
          <p className="mt-4 text-sm text-cream-100/75">Sara M. — Bole, mother of two</p>
        </div>

        <p className="relative text-xs text-cream-100/60">Verified, trusted care — entrusted across Addis Ababa</p>
      </aside>

      <main className="flex items-center justify-center bg-cream-50 px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
