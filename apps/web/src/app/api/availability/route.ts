import { NextResponse } from "next/server";
import { availabilityUpdateSchema } from "@adera/validation";
import { getCurrentUser } from "@/server/auth/guards";
import { replaceRules } from "@/server/services/availability.service";

export const dynamic = "force-dynamic";

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "CAREGIVER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = availabilityUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid rules" }, { status: 400 });
  }
  await replaceRules(user.id, parsed.data);
  return NextResponse.json({ ok: true, count: parsed.data.rules.length });
}
