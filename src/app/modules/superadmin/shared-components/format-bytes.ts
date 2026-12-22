export type LimitWarningLevel =
  | "normal"
  | "warning_70"
  | "high_80"
  | "critical_90"
  | "limit_reached";

export function formatBytes(bytes: number | string | null | undefined, decimals = 2): string {
  const value = Number(bytes || 0);
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  const k = 1024;
  const dm = Math.max(0, decimals);
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(value) / Math.log(k)));
  return `${parseFloat((value / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function formatBytesBreakdown(bytes: number | string | null | undefined) {
  const value = Math.max(0, Number(bytes || 0));
  return {
    kb: (value / 1024).toFixed(1),
    mb: (value / (1024 * 1024)).toFixed(2),
    gb: (value / (1024 * 1024 * 1024)).toFixed(3),
  };
}

export function getWarningBadgeMeta(level: LimitWarningLevel | string | undefined) {
  switch (level) {
    case "limit_reached":
      return { label: "100% Limit Reached", className: "bg-rose-100 text-rose-800 border-rose-200" };
    case "critical_90":
      return { label: "90%+ Critical", className: "bg-orange-100 text-orange-800 border-orange-200" };
    case "high_80":
      return { label: "80%+ High Usage", className: "bg-amber-100 text-amber-800 border-amber-200" };
    case "warning_70":
      return { label: "70%+ Warning", className: "bg-yellow-100 text-yellow-800 border-yellow-200" };
    default:
      return { label: "Normal", className: "bg-emerald-100 text-emerald-800 border-emerald-200" };
  }
}
