import { NextResponse } from "next/server";
import { handleProviderCallback } from "@/server/services/payments.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = req.headers.get("x-webhook-secret");
  if (secret !== (process.env.PAYMENT_WEBHOOK_SECRET ?? "dev-webhook-secret")) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let body: { providerRef?: string; outcome?: string; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.providerRef || !body.outcome) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }
  try {
    const result = await handleProviderCallback({
      providerRef: body.providerRef,
      outcome: body.outcome === "success" ? "success" : "failure",
      payload: body as Record<string, unknown>,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Processing failed" },
      { status: 400 },
    );
  }
}
