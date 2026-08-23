import { NextResponse } from "next/server";
import { prisma } from "@adera/database";
import { releaseDuePayouts } from "@/server/services/admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const released = await releaseDuePayouts(null);
    return NextResponse.json({ status: "ok", releasedPayouts: released, time: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ status: "error", error: String(err) }, { status: 500 });
  }
}
