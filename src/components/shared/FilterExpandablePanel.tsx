import * as React from "react";
import { Filter, RotateCcw } from "lucide-react";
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
