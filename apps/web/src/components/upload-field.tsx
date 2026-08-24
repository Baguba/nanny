"use client";

import { useRef, useState } from "react";
import { UploadCloud, FileCheck2, Loader2 } from "lucide-react";
import { cn } from "@adera/ui/primitives";

export function UploadField({
  kind,
  label,
  hint,
  name = "storageKey",
  accept = "image/png,image/jpeg,image/webp,application/pdf",
  onUploaded,
}: {
  kind: string;
  label: string;
  hint?: string;
  name?: string;
  accept?: string;
  onUploaded?: () => void;
}) {
  const [key, setKey] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("kind", kind);
      fd.set("label", file.name.slice(0, 80));
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { key?: string; error?: string };
      if (!res.ok || !data.key) throw new Error(data.error ?? "Upload failed");
      setKey(data.key);
      setFileName(file.name);
      onUploaded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-pine-950">{label}</span>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border border-dashed px-4 py-3.5 text-left transition",
          key
            ? "border-emerald-300 bg-emerald-50/60"
            : "border-pine-900/25 bg-white/60 hover:border-pine-600 hover:bg-pine-50/40",
          error && "border-red-300 bg-red-50",
        )}
      >
        {busy ? (
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-pine-700" />
        ) : key ? (
          <FileCheck2 className="h-5 w-5 shrink-0 text-emerald-700" />
        ) : (
          <UploadCloud className="h-5 w-5 shrink-0 text-pine-700" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-pine-950">
            {busy ? "Uploading…" : fileName ?? "Choose a file — PNG, JPG or PDF"}
          </span>
          <span className="block text-xs text-pine-900/50">
            {error ?? hint ?? "Max 8MB. Stored privately; only our verification team can view it."}
          </span>
        </span>
      </button>
      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={onChange} />
      <input type="hidden" name={name} value={key ?? ""} data-uploaded={key ? "true" : "false"} />
    </div>
  );
}

export function AvatarUploadField() {
  return <UploadField kind="avatar" label="Profile photo" hint="A warm, clear photo builds trust. Max 8MB." name="avatarKey" accept="image/png,image/jpeg,image/webp" />;
}
