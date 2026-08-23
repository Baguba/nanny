import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Bell, BriefcaseBusiness, CalendarClock, CalendarDays, Heart, LayoutDashboard,
  LogOut, MessageSquareText, Settings, ShieldCheck, Star, UserRound, Wallet,
} from "lucide-react";
import type { Role } from "@adera/core";
import { Avatar } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { logoutAction } from "@/server/actions/auth.actions";
import { NotificationBell } from "./notification-bell";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const PARENT_NAV: NavItem[] = [
  { href: "/dashboard/bookings", label: "Bookings", icon: <CalendarDays className="h-[18px] w-[18px]" /> },
  { href: "/search", label: "Find caregivers", icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/favourites", label: "Favourites", icon: <Heart className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/jobs", label: "My job posts", icon: <BriefcaseBusiness className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/messages", label: "Messages", icon: <MessageSquareText className="h-[18px] w-[18px]" /> },
];

const CAREGIVER_NAV: NavItem[] = [
  { href: "/dashboard/bookings", label: "Bookings & requests", icon: <CalendarDays className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/availability", label: "Availability", icon: <CalendarClock className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/jobs", label: "Find jobs", icon: <BriefcaseBusiness className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/messages", label: "Messages", icon: <MessageSquareText className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/earnings", label: "Earnings", icon: <Wallet className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/reviews", label: "Reviews", icon: <Star className="h-[18px] w-[18px]" /> },
  { href: "/dashboard/profile", label: "My profile", icon: <UserRound className="h-[18px] w-[18px]" /> },
];

export async function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser("/dashboard");
  if (user.role === "ADMIN") redirect("/admin");

  const nav = user.role === "PARENT" ? PARENT_NAV : CAREGIVER_NAV;

  return (
    <div className="min-h-screen bg-cream-50">
      <header className="sticky top-0 z-40 border-b border-pine-900/10 bg-cream-50/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-900 font-display text-sm text-cream-50">A</span>
            <span className="font-display text-xl font-semibold tracking-tight">Adera</span>
            <span className="ml-1 hidden rounded-full bg-pine-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-pine-800 sm:inline">
              {user.role === "PARENT" ? "Family" : "Caregiver"}
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            {!user.emailVerifiedAt && (
              <Link href="/verify-email" className="hidden rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 sm:block">
                Verify your email
              </Link>
            )}
            <NotificationBell />
            <span className="hidden items-center gap-2 sm:flex">
              <Avatar name={`${user.firstName} ${user.lastName}`} src={user.avatarKey} size="sm" />
              <span className="text-sm font-medium">{user.firstName}</span>
            </span>
            <form action={logoutAction}>
              <button type="submit" aria-label="Log out" className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-pine-900/12 bg-white/70 text-pine-900 transition hover:border-pine-900/30">
                <LogOut className="h-[17px] w-[17px]" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <aside className="sticky top-24 hidden h-fit w-56 shrink-0 md:block">
          <nav className="space-y-1">
            {nav.map((item) => (
              <SidebarLink key={item.href} {...item} />
            ))}
            <div className="my-3 border-t border-pine-900/10" />
            <SidebarLink href="/dashboard/settings" label="Settings" icon={<Settings className="h-[18px] w-[18px]" />} />
            <SidebarLink href="/safety" label="Trust & safety" icon={<ShieldCheck className="h-[18px] w-[18px]" />} />
          </nav>
        </aside>

        <main className="min-w-0 flex-1 pb-16">
          <MobileNav nav={nav} />
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarLink({ href, label, icon }: NavItem) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-pine-900/70 transition hover:bg-white hover:text-pine-950 hover:shadow-sm"
    >
      {icon}
      {label}
    </Link>
  );
}

function MobileNav({ nav }: { nav: NavItem[] }) {
  return (
    <nav className="mb-5 flex gap-2 overflow-x-auto pb-1 md:hidden">
      {[...nav, { href: "/dashboard/settings", label: "Settings", icon: null }].map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="shrink-0 rounded-full border border-pine-900/12 bg-white px-4 py-2 text-[13px] font-medium text-pine-900"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
