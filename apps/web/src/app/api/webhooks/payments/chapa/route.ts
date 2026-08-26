import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { handleProviderCallback } from "@/server/services/payments.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Chapa sends: header "chapa-signature: t=<timestamp>,v1=<hmac-sha256(body, secret)>"
function verifySignature(raw: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const [k, ...rest] = kv.split("=");
      return [k?.trim() ?? "", rest.join("=").trim()];
    }),
  );
  const received = parts.v1;
  if (!received) return false;
  const expected = createHmac("sha256", secret).update(`${parts.t ?? ""}${raw}`).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(received, "utf8"));
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.CHAPA_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }
  if (!verifySignature(raw, req.headers.get("chapa-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: { event?: string; data?: { tx_ref?: string; status?: string } };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const txRef = body.data?.tx_ref;
  if (!txRef) return NextResponse.json({ error: "Missing tx_ref" }, { status: 400 });

  const succeeded = body.event === "charge.success" || body.data?.status === "success";
  try {
    const result = await handleProviderCallback({
      providerRef: txRef,
      outcome: succeeded ? "success" : "failure",
      payload: (body.data ?? {}) as Record<string, unknown>,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Processing failed" },
      { status: 400 },
    );
  }
}
