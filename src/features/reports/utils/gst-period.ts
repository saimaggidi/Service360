import type { GstInvoiceRowDto, GstSegment } from "../../../types/gst-filing.types.ts";

export type GstPeriodPreset =
  | "all"
  | "today"
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "this_fy"
  | "last_fy"
  | "month_pick"
  | "custom";

export interface GstSelectionTotals {
  count: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  tax: number;
  grand: number;
  inferredSegment: GstSegment;
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function getIstParts(date = new Date()): { year: number; month: number; day: number } {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m, day: d };
}

export function istStartSec(isoDate: string): number {
  return Math.floor(new Date(`${isoDate}T00:00:00+05:30`).getTime() / 1000);
}

export function istEndSec(isoDate: string): number {
  return Math.floor(new Date(`${isoDate}T23:59:59+05:30`).getTime() / 1000);
}

export function monthBounds(year: number, month: number): { fromSec: number; toSec: number } {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return {
    fromSec: istStartSec(`${year}-${mm}-01`),
    toSec: istEndSec(`${year}-${mm}-${String(lastDay).padStart(2, "0")}`),
  };
}

export function resolveGstPeriodBounds(
  preset: GstPeriodPreset,
  selectedMonth: string,
  customFrom: string,
  customTo: string,
  referenceDate = new Date(),
): { fromSec: number; toSec: number; label: string } {
  const { year, month, day } = getIstParts(referenceDate);

  if (preset === "all") {
    return {
      label: "All Time",
      fromSec: 0,
      toSec: istEndSec("2099-12-31"),
    };
  }
  if (preset === "today") {
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return {
      label: "Today",
      fromSec: istStartSec(iso),
      toSec: istEndSec(iso),
    };
  }
  if (preset === "this_month") {
    return { label: "This Month", ...monthBounds(year, month) };
  }
  if (preset === "last_month") {
    const lmYear = month === 1 ? year - 1 : year;
    const lmMonth = month === 1 ? 12 : month - 1;
    return { label: "Last Month", ...monthBounds(lmYear, lmMonth) };
  }
  if (preset === "this_quarter") {
    const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
    const qEndMonth = qStartMonth + 2;
    const start = monthBounds(year, qStartMonth);
    const end = monthBounds(year, qEndMonth);
    return { label: "This Quarter", fromSec: start.fromSec, toSec: end.toSec };
  }
  if (preset === "this_fy") {
    const fyStartYear = month >= 4 ? year : year - 1;
    return {
      label: `FY ${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, "0")}`,
      fromSec: istStartSec(`${fyStartYear}-04-01`),
      toSec: istEndSec(`${fyStartYear + 1}-03-31`),
    };
  }
  if (preset === "last_fy") {
    const fyStartYear = (month >= 4 ? year : year - 1) - 1;
    return {
      label: `FY ${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, "0")}`,
      fromSec: istStartSec(`${fyStartYear}-04-01`),
      toSec: istEndSec(`${fyStartYear + 1}-03-31`),
    };
  }
  if (preset === "month_pick") {
    const [yStr, mStr] = selectedMonth.split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    if (Number.isFinite(y) && Number.isFinite(m) && m >= 1 && m <= 12) {
      return { label: selectedMonth, ...monthBounds(y, m) };
    }
    return { label: "This Month", ...monthBounds(year, month) };
  }
  const fromIso = customFrom || `${year}-${String(month).padStart(2, "0")}-01`;
  const toIso = customTo && customTo >= fromIso ? customTo : fromIso;
  return {
    label: `${fromIso} -> ${toIso}`,
    fromSec: istStartSec(fromIso),
    toSec: istEndSec(toIso),
  };
}

export function computeGstSelectionTotals(rows: Iterable<GstInvoiceRowDto>): GstSelectionTotals {
  let count = 0;
  let taxable = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  let tax = 0;
  let grand = 0;
  let hasB2b = false;
  let hasB2c = false;

  for (const r of rows) {
    count += 1;
    taxable += r.taxableAmount;
    cgst += r.cgstAmount;
    sgst += r.sgstAmount;
    igst += r.igstAmount;
    tax += r.taxAmount;
    grand += r.grandTotal;
    if (r.segment === "B2B") hasB2b = true;
    else hasB2c = true;
  }

  const inferredSegment: GstSegment = hasB2b && hasB2c ? "MIXED" : hasB2b ? "B2B" : "B2C";
  return {
    count,
    taxable: round2(taxable),
    cgst: round2(cgst),
    sgst: round2(sgst),
    igst: round2(igst),
    tax: round2(tax),
    grand: round2(grand),
    inferredSegment,
  };
}
