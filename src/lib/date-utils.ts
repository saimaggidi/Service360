/**
 * Standard Reusable Date Utilities
 * Handles epoch seconds, epoch milliseconds, ISO strings, and Date objects safely.
 */

export function isDateOnlyValue(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ||
    /^\d{4}-\d{2}-\d{2}T00:00:00(?:\.000)?Z$/i.test(trimmed)
  );
}

export function toSafeDate(value?: number | string | Date | null): Date | null {
  if (value === undefined || value === null || value === "") return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const num = Number(value);
  if (!isNaN(num) && num > 0) {
    // If epoch seconds (< 1e10), convert to milliseconds
    const ms = num < 1e10 ? num * 1000 : num;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/i);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]);
      const day = Number(dateOnlyMatch[3]);
      const d = new Date(year, month - 1, day, 12, 0, 0);
      return isNaN(d.getTime()) ? null : d;
    }
  }
  const d = new Date(String(value));
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Format date for display: e.g. "02 Oct 2026"
 */
export function formatDisplayDate(
  value?: number | string | Date | null,
  options?: Intl.DateTimeFormatOptions,
  fallback = "—"
): string {
  const d = toSafeDate(value);
  if (!d) return fallback;
  const defaultOpts: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  };
  return d.toLocaleDateString("en-IN", defaultOpts);
}

/**
 * Format date and time for display: e.g. "02 Oct 2026, 08:30 PM"
 */
export function formatDisplayDateTime(
  value?: number | string | Date | null,
  fallback = "—"
): string {
  if (value === undefined || value === null || value === "") return fallback;
  // Date-only strings (or UTC midnight ISO strings) have no real clock time; avoid artificial 05:30 am in IST
  if (isDateOnlyValue(value)) {
    return formatDisplayDate(value, undefined, fallback);
  }
  const d = toSafeDate(value);
  if (!d) return fallback;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Format date and optional time into separate strings for stacked table cells.
 * Returns `time: null` for date-only values so UTC midnight never renders as 05:30 am.
 */
export function formatDateTimeParts(
  value?: number | string | Date | null,
  fallback = "—"
): { date: string; time: string | null } {
  if (value === undefined || value === null || value === "") {
    return { date: fallback, time: null };
  }
  const d = toSafeDate(value);
  if (!d) return { date: String(value), time: null };
  const date = d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  if (isDateOnlyValue(value)) {
    return { date, time: null };
  }
  const time = d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return { date, time };
}

/**
 * Format date to standard ISO format "YYYY-MM-DD" for inputs and query params
 */
export function formatDateISO(
  value?: number | string | Date | null,
  fallback = ""
): string {
  const d = toSafeDate(value);
  if (!d) return fallback;
  return d.toISOString().split("T")[0];
}

/**
 * Format 24-hour time string ("09:00" or "09:00:00") to 12-hour format ("09:00 AM")
 */
export function formatTime12h(timeStr?: string | null, fallback = "—"): string {
  if (!timeStr) return fallback;
  const parts = timeStr.trim().split(":");
  if (parts.length < 2) return timeStr;
  const h = parseInt(parts[0], 10);
  const m = parts[1].padStart(2, "0");
  if (isNaN(h)) return timeStr;
  const ampm = h >= 12 ? "PM" : "AM";
  const dispHour = h % 12 || 12;
  return `${String(dispHour).padStart(2, "0")}:${m} ${ampm}`;
}

/**
 * Format shift start and end times into a readable range (e.g. "09:00 AM – 06:00 PM")
 */
export function formatShiftRange(start?: string | null, end?: string | null, fallback = "—"): string {
  const s = start ? formatTime12h(start, "") : "";
  const e = end ? formatTime12h(end, "") : "";
  if (s && e) return `${s} – ${e}`;
  if (s) return `From ${s}`;
  if (e) return `Until ${e}`;
  return fallback;
}

