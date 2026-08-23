import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/guards";
import { listNotifications, unreadCount } from "@/server/services/notifications.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [], unread: 0 }, { status: 200 });
  const [items, unread] = await Promise.all([listNotifications(user.id, 10), unreadCount(user.id)]);
  return NextResponse.json({
    items: items.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      linkUrl: n.linkUrl,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
    unread,
  });
}
