import { searchQuerySchema } from "@adera/validation";

export function parseSearch(sp: Record<string, string | string[] | undefined>) {
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string" && v !== "") flat[k] = v;
    else if (Array.isArray(v) && v[0]) flat[k] = v[0];
  }
  const parsed = searchQuerySchema.safeParse(flat);
  return parsed.success ? parsed.data : searchQuerySchema.parse({});
}
