import "server-only";
import path from "node:path";
import { prisma } from "@adera/database";

const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);
const EXT_BY_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

function safeKey(key: string): string | null {
  const normalized = path.normalize(key).replace(/^([.]{2}(\/|\\|$))+/, "");
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) return null;
  return normalized;
}

export async function saveUpload(opts: {
  file: File;
  visibility: "public" | "private";
}): Promise<{ key: string; mimeType: string; sizeBytes: number }> {
  const maxMb = Number(process.env.MAX_UPLOAD_MB ?? 8);
  if (!ALLOWED_MIME.has(opts.file.type)) {
    throw new Error("Unsupported file type. Use PNG, JPG, WEBP or PDF.");
  }
  if (opts.file.size > maxMb * 1024 * 1024) {
    throw new Error(`File too large (max ${maxMb}MB).`);
  }
  const buffer = Buffer.from(await opts.file.arrayBuffer());
  if (!magicBytesOk(buffer, opts.file.type)) {
    throw new Error("File content does not match its type.");
  }

  const folder = opts.visibility === "public" ? "public" : "private";
  const key = `${folder}/${crypto.randomUUID()}${EXT_BY_MIME[opts.file.type]}`;
  await prisma.storedFile.create({
    data: { key, mimeType: opts.file.type, sizeBytes: buffer.byteLength, data: buffer },
  });
  return { key, mimeType: opts.file.type, sizeBytes: buffer.byteLength };
}

function magicBytesOk(buf: Buffer, mime: string): boolean {
  switch (mime) {
    case "image/png":
      return buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    case "image/jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8;
    case "image/webp":
      return buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
    case "application/pdf":
      return buf.subarray(0, 5).toString() === "%PDF-";
    default:
      return false;
  }
}

export async function readUpload(key: string): Promise<Buffer | null> {
  const clean = safeKey(key);
  if (!clean) return null;
  try {
    const file = await prisma.storedFile.findUnique({ where: { key: clean } });
    return file ? Buffer.from(file.data) : null;
  } catch {
    return null;
  }
}

export function contentTypeFor(key: string): string {
  const ext = path.extname(key).toLowerCase();
  return (
    { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".pdf": "application/pdf" }[
      ext
    ] ?? "application/octet-stream"
  );
}
