import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatHourLabel } from "@/features/calendar/utils/calendar-grid-utils";
import { cn } from "@/lib/utils";
import type {
  CalendarEvent,
  CalendarEventStatus,
} from "@/types/calendar.types";
import { CalendarDays, Clock, Plus, Users } from "lucide-react";

const TONE_BORDER: Record<string, string> = {
  indigo: "border-l-indigo-500 bg-indigo-500/[0.06] hover:bg-indigo-500/[0.11]",
  amber: "border-l-amber-500 bg-amber-500/[0.07] hover:bg-amber-500/[0.12]",
  rose: "border-l-rose-500 bg-rose-500/[0.06] hover:bg-rose-500/[0.11]",
  emerald:
    "border-l-emerald-500 bg-emerald-500/[0.06] hover:bg-emerald-500/[0.11]",
};

function statusTone(status: CalendarEventStatus): StatusTone {
  if (status === "Completed" || status === "Resolved") return "success";
  if (status === "Cancelled") return "destructive";
  if (status === "In Progress") return "primary";
  if (status === "Assigned") return "info";
  return "warning";
}

function formatDayHeading(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface DayScheduleDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dateStr: string | null;
  events: CalendarEvent[];
  highlightHour?: number | null;
  onEventClick: (event: CalendarEvent) => void;
  onAddEvent?: (dateStr: string) => void;
}

export function DayScheduleDrawer({
  open,
  onOpenChange,
  dateStr,
  events,
  highlightHour,
  onEventClick,
  onAddEvent,
}: DayScheduleDrawerProps) {
  const sorted = [...events].sort(
    (a, b) => a.start - b.start || a.title.localeCompare(b.title),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0 gap-0"
      >
        <SheetHeader className="px-5 py-4 border-b bg-muted/20">
          <div className="flex items-start justify-between gap-2 pr-6">
            <div>
              <SheetTitle className="text-base font-semibold flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                {dateStr ? formatDayHeading(dateStr) : "Day Schedule"}
              </SheetTitle>
              <SheetDescription className="text-xs mt-1">
                {sorted.length}{" "}
                {sorted.length === 1 ? "scheduled item" : "scheduled items"} in
                this view
              </SheetDescription>
            </div>
            {dateStr && onAddEvent && (
              <Button
                size="sm"
                className="h-8 text-xs font-semibold gap-1 shrink-0 cursor-pointer"
                onClick={() => {
                  onOpenChange(false);
                  onAddEvent(dateStr);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          {sorted.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No matching events scheduled for this day.
            </div>
          ) : (
            sorted.map((evt) => {
              const isHighlighted =
                highlightHour !== null &&
                highlightHour !== undefined &&
                evt.start <= highlightHour &&
                evt.start + Math.max(1, evt.dur) > highlightHour;
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onEventClick(evt);
                  }}
                  className={cn(
                    "w-full text-left rounded-lg border border-border/70 border-l-4 p-3 transition-all cursor-pointer",
                    TONE_BORDER[evt.tone] ||
                      "border-l-primary bg-primary/[0.04] hover:bg-primary/[0.08]",
                    isHighlighted && "ring-2 ring-primary/40",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-foreground truncate">
                        {evt.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                          <Clock className="h-3 w-3 shrink-0" />
                          {formatHourLabel(evt.start)} –{" "}
                          {formatHourLabel(evt.start + Math.max(1, evt.dur))}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3 shrink-0" />
                          {evt.tech}
                        </span>
                      </div>
                    </div>
                    <StatusBadge tone={statusTone(evt.status)}>
                      {evt.status}
                    </StatusBadge>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className="text-[10px] font-medium bg-background/80"
                    >
                      {evt.type}
                    </Badge>
                    {evt.code && (
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {evt.code}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
