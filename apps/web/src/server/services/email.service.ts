import "server-only";
import { prisma } from "@adera/database";

export async function queueEmail(to: string, subject: string, body: string): Promise<void> {
  await prisma.emailOutbox.create({ data: { to, subject, body } });
  if (process.env.NODE_ENV === "development") {
    console.log(`[email] to=${to} subject="${subject}"`);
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
      // Transport adapter point: wire SMTP/SES here in production.
      console.log(`[email:sent] ${mail.to} — ${mail.subject}`);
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
