import * as React from "react";
import { Filter, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FilterToggleButtonProps {
  isOpen: boolean;
  onToggle: () => void;
  activeCount?: number;
  label?: string;
  className?: string;
}

export function FilterToggleButton({
  isOpen,
  onToggle,
  activeCount = 0,
  label = "Filters",
  className,
}: FilterToggleButtonProps) {
  const hasActive = activeCount > 0;
  return (
    <Button
      variant={isOpen || hasActive ? "secondary" : "outline"}
      size="sm"
      onClick={onToggle}
      className={cn(
        "h-10 px-3 flex items-center gap-1.5 cursor-pointer shrink-0 font-semibold",
        className
      )}
      title="Toggle Advanced Filters"
    >
      <Filter className={cn("h-4 w-4", (isOpen || hasActive) && "text-primary")} />
      <span>{label}</span>
      {hasActive && (
        <span className="ml-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground px-1">
          {activeCount}
        </span>
      )}
    </Button>
  );
}

export interface FilterFieldProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

export function FilterField({ label, children, className }: FilterFieldProps) {
  return (
    <div className={className}>
      <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
        {label}
      </label>
      {children}
    </div>
  );
}

export interface FilterExpandablePanelProps {
  isOpen: boolean;
  children: React.ReactNode;
  activeCount?: number;
  onReset?: () => void;
  resetLabel?: string;
  cols?: 1 | 2 | 3 | 4 | 5;
  className?: string;
  customDateRange?: React.ReactNode;
}

export function FilterExpandablePanel({
  isOpen,
  children,
  activeCount = 0,
  onReset,
  resetLabel = "Reset All Filters",
  cols = 4,
  className,
  customDateRange,
}: FilterExpandablePanelProps) {
  if (!isOpen) return null;

  const colsClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
    5: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-5",
  }[cols];

  return (
    <div
      className={cn(
        "mt-3 border-t border-border/60 pt-3 animate-in fade-in slide-in-from-top-2 duration-200",
        className
      )}
    >
      <div className={cn("grid gap-3", colsClass)}>{children}</div>

      {customDateRange && (
        <div className="mt-3 pt-2 border-t border-dashed border-border/60 flex flex-wrap items-center gap-3 animate-in fade-in duration-200">
          {customDateRange}
        </div>
      )}

      {activeCount > 0 && onReset && (
        <div className="mt-3 flex items-center justify-between pt-2 border-t border-border/50 text-xs">
          <span className="text-muted-foreground font-medium">
            Showing results with{" "}
            <strong className="text-foreground">{activeCount}</strong> active filter
            {activeCount > 1 ? "s" : ""}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer gap-1 font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" /> {resetLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

const DEFAULT_DATE_PRESET_LABELS: Record<string, string> = {
  today: "Today",
  yesterday: "Yesterday",
  before_yesterday: "Before Yesterday",
  this_week: "This Week",
  week: "This Week",
  last_7: "Last 7 Days",
  this_month: "This Month",
  past_month: "Past Month",
  next_month: "Next Month",
  last_month: "Last Month",
  this_fy: "This FY",
  overdue: "Overdue Only",
};

/** Formats a filter date preset or custom date range into a concise chip label. */
export function formatFilterDateLabel(
  preset: string,
  startDate?: string,
  endDate?: string,
  overrides?: Record<string, string>
): string {
  if (preset === "custom") {
    if (startDate && endDate) return `${startDate} – ${endDate}`;
    return startDate || endDate || "Custom Range";
  }
  return overrides?.[preset] ?? DEFAULT_DATE_PRESET_LABELS[preset] ?? preset;
}

export interface ActiveFilterChipItem {
  id: string;
  label: string;
  value: string;
  onRemove: () => void;
}

export interface ActiveFilterChipsProps {
  chips: ActiveFilterChipItem[];
  onClearAll: () => void;
  className?: string;
}

export function ActiveFilterChips({
  chips,
  onClearAll,
  className,
}: ActiveFilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div
      className={cn(
        "mt-2.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border/70 bg-card px-3.5 py-2.5 shadow-2xs",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-0.5">
          Active Filters:
        </span>
        {chips.map((chip) => (
          <span
            key={chip.id}
            className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/80 bg-background px-3 py-1 text-xs text-foreground shadow-2xs"
          >
            <span className="shrink-0 font-medium text-muted-foreground">{chip.label}:</span>
            <span className="max-w-[180px] sm:max-w-[260px] truncate font-semibold" title={chip.value}>
              {chip.value}
            </span>
            <button
              type="button"
              onClick={chip.onRemove}
              aria-label={`Remove ${chip.label} filter`}
              className="ml-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={onClearAll}
        className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
      >
        Clear All
      </button>
    </div>
  );
}
