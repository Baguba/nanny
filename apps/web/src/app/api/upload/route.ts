import { NextResponse } from "next/server";
import { prisma } from "@adera/database";
import { getCurrentUser } from "@/server/auth/guards";
import { saveUpload } from "@/server/services/uploads.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file." }, { status: 400 });
  }

  try {
    const saved = await saveUpload({ file, visibility: "private" });
    const kind = String(form.get("kind") ?? "");
    if (kind === "avatar") {
      await prisma.user.update({ where: { id: user.id }, data: { avatarKey: saved.key } });
    } else {
      const docType = ["NATIONAL_ID", "EDUCATION"].includes(kind) ? kind : "NATIONAL_ID";
      await prisma.document.create({
        data: {
          userId: user.id,
          type: docType as never,
          label: String(form.get("label") ?? docType),
          storageKey: saved.key,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
        },
      });
    }
    return NextResponse.json({ key: saved.key });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload failed." }, { status: 400 });
  }
}
