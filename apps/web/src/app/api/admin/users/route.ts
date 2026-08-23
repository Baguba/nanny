import { NextResponse } from "next/server";
import { userAdminActionSchema } from "@adera/validation";
import { getSessionUser } from "@/server/auth/session";
import { setUserStatus } from "@/server/services/admin.service";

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
  const parsed = userAdminActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }
  await setUserStatus(admin.id, parsed.data);
  return NextResponse.json({ ok: true });
}
