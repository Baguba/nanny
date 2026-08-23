import { NextResponse } from "next/server";
import { blockCreateSchema } from "@adera/validation";
import { getCurrentUser } from "@/server/auth/guards";
import { addBlock } from "@/server/services/availability.service";
import { removeBlockAction } from "@/server/actions/onboarding.actions";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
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
  const parsed = blockCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }
  await addBlock({
    caregiverId: user.id,
    startAt: new Date(parsed.data.startAt),
    endAt: new Date(parsed.data.endAt),
    reason: parsed.data.reason || undefined,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "CAREGIVER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await removeBlockAction(id);
  return NextResponse.json({ ok: true });
}
