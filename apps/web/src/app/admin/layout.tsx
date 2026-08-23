import Link from "next/link";
import { redirect } from "next/navigation";
import { FileCheck2, Flag, LayoutDashboard, LogOut, Mail, Users, Wallet, BriefcaseBusiness } from "lucide-react";
import { requireAdmin } from "@/server/auth/guards";
import { logoutAction } from "@/server/actions/auth.actions";
import { NotificationBell } from "@/components/notification-bell";

export const dynamic = "force-dynamic";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: <LayoutDashboard className="h-[17px] w-[17px]" /> },
  { href: "/admin/verifications", label: "Verifications", icon: <FileCheck2 className="h-[17px] w-[17px]" /> },
  { href: "/admin/users", label: "Users", icon: <Users className="h-[17px] w-[17px]" /> },
  { href: "/admin/reports", label: "Safety reports", icon: <Flag className="h-[17px] w-[17px]" /> },
  { href: "/admin/payments", label: "Payments & payouts", icon: <Wallet className="h-[17px] w-[17px]" /> },
  { href: "/admin/jobs", label: "Job posts", icon: <BriefcaseBusiness className="h-[17px] w-[17px]" /> },
  { href: "/admin/emails", label: "Email outbox", icon: <Mail className="h-[17px] w-[17px]" /> },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-pine-900/10 bg-pine-950 p-4 text-cream-100 lg:flex">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cream-50 font-display text-sm text-pine-950">A</span>
          <span>
            <span className="block font-display text-lg font-semibold leading-none">Adera</span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-cream-100/50">Trust Console</span>
          </span>
        </Link>

        <nav className="space-y-0.5">
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-cream-100/70 transition hover:bg-white/10 hover:text-cream-50"
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/10 pt-3">
          <p className="px-3 pb-2 text-xs text-cream-100/45">{admin.email}</p>
          <form action={logoutAction}>
            <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-cream-100/70 transition hover:bg-white/10 hover:text-cream-50">
              <LogOut className="h-[17px] w-[17px]" /> Log out
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-pine-900/10 bg-cream-50/90 px-4 backdrop-blur-md sm:px-6">
          <nav className="flex gap-1 overflow-x-auto lg:hidden">
            {ADMIN_NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-label={item.label}
                className="rounded-lg p-2 text-pine-900/60 hover:bg-pine-100">
                {item.icon}
              </Link>
            ))}
          </nav>
          <span className="hidden font-display text-lg font-semibold text-pine-950 lg:block">Adera Trust Console</span>
          <NotificationBell />
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 pb-20">{children}</main>
      </div>
    </div>
  );
}
