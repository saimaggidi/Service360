export type SalesPeriodPreset = "today" | "7d" | "30d" | "month" | "90d";

export interface SalesPeriodBounds {
  preset: SalesPeriodPreset;
  label: string;
  fromSec: number;
  toSec: number;
  daysCount: number;
}

export interface SalesTrendPoint {
  date: string;
  label: string;
  invoiced: number;
  collected: number;
  orders: number;
}

export interface SalesFunnelStage {
  key: "leads" | "quotations" | "accepted" | "orders" | "collected";
  label: string;
  count: number;
  valueLabel: string;
  conversionPct: number;
  href: string;
  accentClass: string;
}

const IST_TIMEZONE = "Asia/Kolkata";

const PRESET_LABELS: Record<SalesPeriodPreset, string> = {
  today: "Today",
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  month: "This Month",
  "90d": "Last 90 Days",
};

/**
 * Formats an INR currency value cleanly for KPI cards, charts, and tables.
 */
export function formatInrCurrency(amount: number, compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (compact) {
    const abs = Math.abs(safe);
    const sign = safe < 0 ? "-" : "";
    if (abs >= 1_00_00_000) {
      return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
    }
    if (abs >= 1_00_000) {
      return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
    }
    if (abs >= 1_000) {
      return `${sign}₹${(abs / 1_000).toFixed(1)}K`;
    }
  }
  return `₹${Math.round(safe).toLocaleString("en-IN")}`;
}

function getIstDateParts(date: Date): { year: number; month: number; day: number } {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const [year, month, day] = formatted.split("-").map(Number);
  return { year, month, day };
}

function formatIsoYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function shiftIstCalendarDays(
  year: number,
  month: number,
  day: number,
  deltaDays: number,
): { year: number; month: number; day: number } {
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  };
}

/**
 * Resolves inclusive Asia/Kolkata (+05:30) day start/end Unix-second bounds
 * so frontend queries align with backend IST trend grouping regardless of browser timezone.
 */
export function resolveSalesPeriodBounds(
  preset: SalesPeriodPreset,
  now: Date = new Date(),
): SalesPeriodBounds {
  const endParts = getIstDateParts(now);
  let startParts = endParts;
  let daysCount = 1;

  if (preset === "7d") {
    startParts = shiftIstCalendarDays(endParts.year, endParts.month, endParts.day, -6);
    daysCount = 7;
  } else if (preset === "month") {
    startParts = { year: endParts.year, month: endParts.month, day: 1 };
    daysCount = endParts.day;
  } else if (preset === "90d") {
    startParts = shiftIstCalendarDays(endParts.year, endParts.month, endParts.day, -89);
    daysCount = 90;
  } else if (preset === "30d") {
    startParts = shiftIstCalendarDays(endParts.year, endParts.month, endParts.day, -29);
    daysCount = 30;
  }

  const startIso = formatIsoYmd(startParts.year, startParts.month, startParts.day);
  const endIso = formatIsoYmd(endParts.year, endParts.month, endParts.day);

  const fromMs = new Date(`${startIso}T00:00:00+05:30`).getTime();
  const toMs = new Date(`${endIso}T23:59:59+05:30`).getTime();

  return {
    preset,
    label: PRESET_LABELS[preset],
    fromSec: Math.floor(fromMs / 1000),
    toSec: Math.floor(toMs / 1000),
    daysCount,
  };
}
