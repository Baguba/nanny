import "server-only";
import { prisma } from "@adera/database";
import nodemailer from "nodemailer";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export async function queueEmail(to: string, subject: string, body: string): Promise<void> {
  const mail = await prisma.emailOutbox.create({ data: { to, subject, body } });
  try {
    await deliver(to, subject, body);
    await prisma.emailOutbox.update({ where: { id: mail.id }, data: { status: "SENT", sentAt: new Date() } });
  } catch (err) {
    if (process.env.NODE_ENV === "development") console.log(`[email:queued] ${to} — ${String(err)}`);
    // leave QUEUED; processOutbox (admin jobs) will retry
  }
}

function smtpTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
}

async function deliver(to: string, subject: string, text: string): Promise<void> {
  if (process.env.RESEND_API_KEY) {
    await sendViaResend(to, subject, text);
    return;
  }
  const transport = smtpTransport();
  if (transport) {
    await transport.sendMail({ from: process.env.EMAIL_FROM || process.env.SMTP_USER, to, subject, text });
    return;
  }
  throw new Error("No email transport configured");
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
      await deliver(mail.to, mail.subject, mail.body);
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
