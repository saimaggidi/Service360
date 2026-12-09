import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileText, ListFilter, Plus, RefreshCw, ShoppingBag } from "lucide-react";
import type { SalesPeriodPreset } from "../utils/sales-analytics";

const PERIOD_OPTIONS: Array<{ value: SalesPeriodPreset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "month", label: "This Month" },
  { value: "90d", label: "90D" },
];

interface SalesCommandHeaderProps {
  preset: SalesPeriodPreset;
  onPresetChange: (next: SalesPeriodPreset) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

/**
 * Period selector and quick-create launchpad for the Sales Command Center.
 */
export function SalesCommandHeader({
  preset,
  onPresetChange,
  onRefresh,
  isRefreshing,
}: SalesCommandHeaderProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-[var(--shadow-elegant)] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted-foreground">Period:</span>
        {PERIOD_OPTIONS.map((opt) => {
          const active = preset === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onPresetChange(opt.value)}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          );
        })}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="ml-1 h-8 px-2.5 text-xs text-muted-foreground"
        >
          <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", isRefreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" asChild className="h-8 text-xs">
          <Link to="/billing">
            <ListFilter className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
            All Orders
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild className="h-8 text-xs">
          <Link to="/quotations/new">
            <FileText className="mr-1.5 h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            New Quotation
          </Link>
        </Button>
        <Button size="sm" asChild className="h-8 text-xs">
          <Link to="/sales/new">
            <Plus className="mr-1 h-3.5 w-3.5" />
            <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
            New Sales Order
          </Link>
        </Button>
      </div>
    </div>
  );
}
