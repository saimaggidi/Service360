import { LayoutGrid, List, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WORK_QUEUE_TABS } from "../../utils/work-queue";
import type {
  WorkQueueSummaryDto,
  WorkQueueTab,
  WorkQueueViewMode,
} from "@/types/service-work-queue.types";

interface WorkQueueTabsProps {
  activeTab: WorkQueueTab;
  onTabChange: (tab: WorkQueueTab) => void;
  summary: WorkQueueSummaryDto | null;
  viewMode: WorkQueueViewMode;
  allowedViews: WorkQueueViewMode[];
  onViewModeChange: (mode: WorkQueueViewMode) => void;
}

function getTabCount(summary: WorkQueueSummaryDto | null, tab: WorkQueueTab): number {
  if (!summary) return 0;
  switch (tab) {
    case "all":
      return summary.tabs.all;
    case "assigned":
      return summary.tabs.assigned;
    case "pending_list":
      return summary.tabs.pendingList;
    case "pending_payment":
      return summary.tabs.pendingPayment;
    case "work_complete":
      return summary.tabs.workComplete;
    case "cancelled":
      return summary.tabs.cancelled;
  }
}

export function WorkQueueTabs({
  activeTab,
  onTabChange,
  summary,
  viewMode,
  allowedViews,
  onViewModeChange,
}: WorkQueueTabsProps) {
  return (
    <div className="flex flex-col gap-3 border-b pb-3 lg:flex-row lg:items-center lg:justify-between">
      <div
        role="tablist"
        aria-label="Service Call Status Tabs"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
      >
        {WORK_QUEUE_TABS.map((t) => {
          const isActive = activeTab === t.key;
          const count = getTabCount(summary, t.key);
          const isPendingList = t.key === "pending_list";

          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(t.key)}
              title={t.description}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                isActive
                  ? isPendingList
                    ? "border-destructive bg-destructive/10 text-destructive shadow-xs"
                    : "border-primary bg-primary text-primary-foreground shadow-xs"
                  : isPendingList && count > 0
                    ? "border-destructive/40 bg-destructive/5 text-destructive hover:bg-destructive/10"
                    : "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              )}
            >
              <span>{t.label}</span>
              <Badge
                variant={isActive ? "secondary" : "outline"}
                className={cn(
                  "h-5 min-w-[22px] justify-center px-1.5 text-[11px] font-bold tabular-nums",
                  isPendingList && count > 0 && !isActive && "border-destructive/40 bg-destructive text-white",
                  isPendingList && isActive && "bg-destructive text-white",
                )}
              >
                {count}
              </Badge>
            </button>
          );
        })}
      </div>

      {/* View Switcher (top-right, remembered per tab) */}
      <div className="flex shrink-0 items-center gap-1 self-end rounded-lg border bg-muted/40 p-1 lg:self-auto">
        {(
          [
            { key: "list", label: "List", icon: List },
            { key: "cards", label: "Cards", icon: LayoutGrid },
            { key: "tech", label: "Technician Board", icon: Users },
          ] as Array<{ key: WorkQueueViewMode; label: string; icon: typeof List }>
        ).map((v) => {
          const allowed = allowedViews.includes(v.key);
          if (!allowed) return null;
          const Icon = v.icon;
          const active = viewMode === v.key;
          return (
            <Button
              key={v.key}
              type="button"
              size="sm"
              variant={active ? "default" : "ghost"}
              onClick={() => onViewModeChange(v.key)}
              className="h-7 cursor-pointer gap-1.5 px-2.5 text-xs"
            >
              <Icon className="h-3.5 w-3.5" />
              {v.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
