import { NextResponse } from "next/server";
import { reportTriageSchema } from "@adera/validation";
import { getSessionUser } from "@/server/auth/session";
import { triageReport } from "@/server/services/reports.service";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = reportTriageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }
  await triageReport(admin.id, parsed.data);
  return NextResponse.json({ ok: true });
}
