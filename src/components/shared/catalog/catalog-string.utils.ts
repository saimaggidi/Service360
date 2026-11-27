export type SafePrimitiveOrRecord =
  | string
  | number
  | boolean
  | null
  | undefined
  | Record<string, string | number | boolean | null | undefined>;

/** Pure helper to safely extract a primitive string from strings, numbers, or populated backend objects */
export function extractSafeProductString(val: SafePrimitiveOrRecord, fallback = ""): string {
  if (val === undefined || val === null) return fallback;
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object") {
    const candidate = val.name ?? val.label ?? val.title ?? val.code ?? val.hsn;
    if (typeof candidate === "string") return candidate.trim();
    if (typeof candidate === "number" || typeof candidate === "boolean") return String(candidate);
  }
  return fallback;
}
