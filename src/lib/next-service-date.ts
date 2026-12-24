export const NEXT_SERVICE_DURATION_OPTIONS = [
  { value: "30d", label: "30 days", days: 30 },
  { value: "45d", label: "45 days", days: 45 },
  { value: "60d", label: "60 days", days: 60 },
  { value: "90d", label: "90 days", days: 90 },
  { value: "120d", label: "120 days", days: 120 },
  { value: "180d", label: "180 days", days: 180 },
  { value: "6m", label: "6 months", months: 6 },
  { value: "9m", label: "9 months", months: 9 },
  { value: "12m", label: "12 months", months: 12 },
  { value: "18m", label: "18 months", months: 18 },
  { value: "24m", label: "24 months", months: 24 },
  { value: "custom", label: "Custom Date" },
] as const;

export type NextServiceDurationKey = (typeof NEXT_SERVICE_DURATION_OPTIONS)[number]["value"];

/** Returns today's YYYY-MM-DD in Asia/Kolkata timezone. */
export function getTodayIstIso(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + 19800 * 1000);
  return ist.toISOString().slice(0, 10);
}

/** Computes a YYYY-MM-DD date from a quick duration key anchored on anchorDateIso. */
export function computeDateFromDuration(
  durationKey: NextServiceDurationKey,
  anchorDateIso: string = getTodayIstIso(),
): string {
  if (durationKey === "custom") return "";
  const opt = NEXT_SERVICE_DURATION_OPTIONS.find((o) => o.value === durationKey);
  if (!opt) return "";

  const base = /^\d{4}-\d{2}-\d{2}$/.test(anchorDateIso)
    ? new Date(`${anchorDateIso}T00:00:00Z`)
    : new Date(`${getTodayIstIso()}T00:00:00Z`);

  if ("days" in opt && typeof opt.days === "number") {
    base.setUTCDate(base.getUTCDate() + opt.days);
    return base.toISOString().slice(0, 10);
  }
  if ("months" in opt && typeof opt.months === "number") {
    base.setUTCMonth(base.getUTCMonth() + opt.months);
    return base.toISOString().slice(0, 10);
  }
  return "";
}
