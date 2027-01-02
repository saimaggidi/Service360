export interface ParsedHistoricalSpare {
  id: string;
  name: string;
  quantity: number;
  remark?: string;
  unitPrice: number;
  gstRate: number;
  lineTotal: number;
}

const SPARE_ENTRY_PATTERN = /^(.*?)\s+x(\d+(?:\.\d+)?)(?:\s*\(([^)]+)\))?$/i;

/**
 * Parses read-only spare parts / chemicals recorded in historical service call
 * `internal_notes` (e.g. `... | Spares: RO Membrane x1 (amc); Pipe Roll x1 (amc) | ...`).
 * Never touches inventory stock or creates database rows.
 */
export function parseHistoricalSparesFromNotes(
  internalNotes?: string | null,
): ParsedHistoricalSpare[] {
  if (!internalNotes || typeof internalNotes !== "string") return [];
  const match = internalNotes.match(/(?:^|\|\s*)Spares:\s*([^|]+)/i);
  if (!match || !match[1]) return [];

  const rawSegment = match[1].trim();
  if (!rawSegment) return [];

  const entries = rawSegment
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  return entries.map((entry, idx) => {
    const parsed = entry.match(SPARE_ENTRY_PATTERN);
    if (parsed) {
      const name = parsed[1].trim();
      const qty = Number(parsed[2]);
      const remark = parsed[3]?.trim() || undefined;
      return {
        id: `hist-spare-${idx}`,
        name: remark ? name : name,
        quantity: Number.isFinite(qty) && qty > 0 ? qty : 1,
        remark,
        unitPrice: 0,
        gstRate: 0,
        lineTotal: 0,
      };
    }
    return {
      id: `hist-spare-${idx}`,
      name: entry,
      quantity: 1,
      remark: undefined,
      unitPrice: 0,
      gstRate: 0,
      lineTotal: 0,
    };
  });
}
