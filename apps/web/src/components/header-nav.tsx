"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, CircleHelp, House, Search, ShieldCheck } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Home", icon: House },
  { href: "/search", label: "Find a caregiver", icon: Search },
  { href: "/become-a-caregiver", label: "Become a caregiver", icon: BriefcaseBusiness },
  { href: "/safety", label: "Trust & safety", icon: ShieldCheck },
  { href: "/faq", label: "FAQ", icon: CircleHelp },
];

export function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-1 lg:flex">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={
              active
                ? "inline-flex items-center gap-2 rounded-lg bg-pine-800 px-4 py-2.5 text-[15px] font-semibold text-cream-50 shadow-sm"
                : "inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-[15px] font-semibold text-pine-950 transition hover:bg-pine-900/[0.06]"
            }
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.9} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
