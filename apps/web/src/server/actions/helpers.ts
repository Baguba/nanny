import { ZodError, type ZodSchema } from "zod";

export interface ActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export function parseForm<T>(schema: ZodSchema<T>, formData: FormData): { ok: true; data: T } | { ok: false; state: ActionState } {
  const raw: Record<string, unknown> = {};
  const arrayKeys = new Set<string>();
  for (const [rawKey, value] of formData.entries()) {
    if (value instanceof File) continue;
    const key = rawKey.replace(/\[\]$/, "");
    if (rawKey.endsWith("[]")) arrayKeys.add(key);
    if (!(key in raw)) {
      raw[key] = value;
      continue;
    }
    const existing = raw[key];
    raw[key] = Array.isArray(existing) ? [...existing, value] : [existing, value];
  }
  for (const key of arrayKeys) {
    if (!Array.isArray(raw[key])) raw[key] = [raw[key]];
  }
  try {
    return { ok: true, data: schema.parse(raw) };
  } catch (err) {
    if (err instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of err.issues) {
        const key = issue.path.join(".") || "form";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return {
        ok: false,
        state: { error: Object.values(fieldErrors)[0], fieldErrors },
      };
    }
    throw err;
  }
}

export function domainMessage(err: unknown): string {
  if (err instanceof DomainErrorLike) return err.message;
  if (err instanceof Error && err.name === "DomainError") return err.message;
  console.error("[action]", err);
  return "Something went wrong. Please try again.";
}

const DomainErrorLike = Error;

export function errorMessage(err: unknown): ActionState {
  return { error: domainMessage(err) };
}
