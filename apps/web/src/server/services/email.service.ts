import "server-only";
import { prisma } from "@adera/database";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export async function queueEmail(to: string, subject: string, body: string): Promise<void> {
  const mail = await prisma.emailOutbox.create({ data: { to, subject, body } });
  if (process.env.RESEND_API_KEY) {
    try {
      await sendViaResend(to, subject, body);
      await prisma.emailOutbox.update({ where: { id: mail.id }, data: { status: "SENT", sentAt: new Date() } });
    } catch {
      // leave QUEUED; processOutbox (admin jobs) will retry
    }
  } else if (process.env.NODE_ENV === "development") {
    console.log(`[email] to=${to} subject="${subject}"`);
  }
}

async function sendViaResend(to: string, subject: string, text: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
  const from = process.env.EMAIL_FROM || "Adera <onboarding@resend.dev>";
  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, text }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend error ${res.status}: ${detail}`);
  }
}

export async function processOutbox(limit = 25): Promise<number> {
  const queued = await prisma.emailOutbox.findMany({
    where: { status: "QUEUED" },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  for (const mail of queued) {
    try {
      if (process.env.RESEND_API_KEY) {
        await sendViaResend(mail.to, mail.subject, mail.body);
      } else {
        console.log(`[email:queued-no-transport] ${mail.to} — ${mail.subject}`);
      }
      await prisma.emailOutbox.update({
        where: { id: mail.id },
        data: { status: "SENT", sentAt: new Date() },
      });
    } catch (err) {
      await prisma.emailOutbox.update({
        where: { id: mail.id },
        data: { status: "FAILED", error: String(err) },
      });
    }
  }
  return queued.length;
}
