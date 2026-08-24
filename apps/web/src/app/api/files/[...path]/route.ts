import { NextResponse } from "next/server";
import { prisma } from "@adera/database";
import { getCurrentUser } from "@/server/auth/session";
import { readUpload, contentTypeFor } from "@/server/services/uploads.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const key = path.join("/");

  if (key.startsWith("public/")) {
    const buf = await readUpload(key);
    if (!buf) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": contentTypeFor(key),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  // Profile photos are public by design (shown in search & profiles).
  const avatarOwner = await prisma.user.findFirst({
    where: { avatarKey: key },
    select: { id: true },
  });
  if (avatarOwner) {
    const buf = await readUpload(key);
    if (!buf) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": contentTypeFor(key),
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const doc = await prisma.document.findUnique({
    where: { storageKey: key },
    select: { userId: true, label: true },
  });
  if (!doc) return new NextResponse("Not found", { status: 404 });

  if (doc.userId !== user.id && user.role !== "ADMIN") {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const buf = await readUpload(key);
  if (!buf) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": contentTypeFor(key),
      "Cache-Control": "private, no-store",
    },
  });
}
