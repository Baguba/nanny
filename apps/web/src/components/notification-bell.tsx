"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { cn } from "@adera/ui/primitives";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  linkUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export function NotificationBell() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { items: NotificationItem[]; unread: number };
        if (!active) return;
        setItems(data.items);
        setUnread(data.unread);
      } catch {}
    }
    poll();
    const id = setInterval(poll, 25_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-pine-900/12 bg-white/70 text-pine-900 transition hover:border-pine-900/30"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-clay-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-pine-900/10 bg-white shadow-xl shadow-pine-950/10">
          <div className="flex items-center justify-between border-b border-pine-900/8 px-4 py-3">
            <p className="text-sm font-semibold text-pine-950">Notifications</p>
            <Link href="/dashboard/notifications" className="text-xs text-pine-700 hover:underline">
              View all
            </Link>
          </div>
          <ul className="max-h-96 divide-y divide-pine-900/6 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-pine-900/50">You're all caught up 🌿</li>
            )}
            {items.slice(0, 6).map((n) => (
              <li key={n.id}>
                <Link
                  href={n.linkUrl ?? "/dashboard/notifications"}
                  onClick={() => setOpen(false)}
                  className={cn("block px-4 py-3 transition hover:bg-cream-100/60", !n.readAt && "bg-pine-50/60")}
                >
                  <p className="text-[13px] font-semibold text-pine-950">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-pine-900/60">{n.body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
