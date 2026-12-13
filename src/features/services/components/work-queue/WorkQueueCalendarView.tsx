import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { StaffOption } from "@/types/staff.types";
import type { WorkQueueItemDto } from "@/types/service-work-queue.types";

type CalendarMode = "day" | "week" | "month";

interface WorkQueueCalendarViewProps {
  items: WorkQueueItemDto[];
  fieldAgents: StaffOption[];
  onOpenSr: (item: WorkQueueItemDto) => void;
  onRescheduleDrop: (item: WorkQueueItemDto, targetDate: string) => Promise<void>;
  onAssignDrop: (item: WorkQueueItemDto, technicianId: string) => Promise<void>;
}

function addDays(iso: string, delta: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function getTodayIstIso(): string {
  return new Date(Date.now() + 19800 * 1000).toISOString().slice(0, 10);
}

function itemColorClass(item: WorkQueueItemDto): string {
  if (item.overdue) return "border-destructive/50 bg-destructive/10 text-destructive";
  if (item.workStatus === "unassigned") return "border-warning/50 bg-warning/15 text-warning-foreground";
  if (item.workStatus === "work_completed") return "border-success/40 bg-success/10 text-success";
  return "border-primary/30 bg-primary/10 text-primary";
}

export function WorkQueueCalendarView({
  items,
  fieldAgents,
  onOpenSr,
  onRescheduleDrop,
  onAssignDrop,
}: WorkQueueCalendarViewProps) {
  const [mode, setMode] = useState<CalendarMode>("week");
  const [anchorDate, setAnchorDate] = useState<string>(getTodayIstIso);
  const [draggingItem, setDraggingItem] = useState<WorkQueueItemDto | null>(null);

  const visibleDates = useMemo(() => {
    if (mode === "day") return [anchorDate];
    if (mode === "week") {
      const d = new Date(`${anchorDate}T00:00:00Z`);
      const day = d.getUTCDay();
      const diff = day === 0 ? -6 : 1 - day;
      const start = addDays(anchorDate, diff);
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }
    const [y, m] = anchorDate.split("-").map(Number);
    const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return Array.from({ length: totalDays }, (_, i) => {
      return `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    });
  }, [mode, anchorDate]);

  const unassignedCalls = useMemo(
    () => items.filter((i) => i.workStatus === "unassigned"),
    [items],
  );

  const stepAnchor = (dir: -1 | 1) => {
    if (mode === "day") setAnchorDate((d) => addDays(d, dir));
    else if (mode === "week") setAnchorDate((d) => addDays(d, dir * 7));
    else setAnchorDate((d) => addDays(d, dir * 30));
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
      <Card className="border-border/70">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b bg-muted/20 px-4 py-3 space-y-0">
          <div className="flex items-center gap-2">
            <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => stepAnchor(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setAnchorDate(getTodayIstIso())}>
              Today
            </Button>
            <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => stepAnchor(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <span className="ml-2 text-xs font-bold">{anchorDate}</span>
          </div>

          <div className="flex items-center gap-1 rounded-lg border bg-background p-0.5">
            {(["day", "week", "month"] as CalendarMode[]).map((m) => (
              <Button
                key={m}
                type="button"
                size="sm"
                variant={mode === m ? "default" : "ghost"}
                onClick={() => setMode(m)}
                className="h-6 cursor-pointer px-2.5 text-[11px] capitalize"
              >
                {m}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="p-3">
          <div
            className={cn(
              "grid gap-2",
              mode === "day" && "grid-cols-1",
              mode === "week" && "grid-cols-2 sm:grid-cols-4 lg:grid-cols-7",
              mode === "month" && "grid-cols-2 sm:grid-cols-4 lg:grid-cols-7",
            )}
          >
            {visibleDates.map((dt) => {
              const dayItems = items.filter((i) => i.scheduledDate === dt);
              return (
                <div
                  key={dt}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggingItem && draggingItem.scheduledDate !== dt) {
                      void onRescheduleDrop(draggingItem, dt);
                    }
                    setDraggingItem(null);
                  }}
                  className="min-h-[120px] rounded-lg border bg-background p-2"
                >
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold">
                    <span>{dt.slice(5)}</span>
                    {dayItems.length > 0 && (
                      <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                        {dayItems.length}
                      </Badge>
                    )}
                  </div>
                  <div className="space-y-1">
                    {dayItems.map((item) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggingItem(item)}
                        onClick={() => onOpenSr(item)}
                        className={cn(
                          "cursor-pointer rounded border px-1.5 py-1 text-[10px] font-medium",
                          itemColorClass(item),
                        )}
                      >
                        <div className="truncate font-bold">{item.srNumber} · {item.customerName}</div>
                        <div className="truncate opacity-80">{item.scheduledSlot}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Unassigned Side Panel (Drag-to-Assign) */}
      <Card className="border-border/70">
        <CardHeader className="border-b bg-muted/20 px-4 py-3">
          <CardTitle className="text-xs font-bold uppercase tracking-wide">
            Unassigned Queue ({unassignedCalls.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-3">
          <div className="max-h-56 space-y-1.5 overflow-y-auto">
            {unassignedCalls.length === 0 ? (
              <div className="py-4 text-center text-xs text-muted-foreground">
                All calls assigned
              </div>
            ) : (
              unassignedCalls.map((u) => (
                <div
                  key={u.id}
                  draggable
                  onDragStart={() => setDraggingItem(u)}
                  onClick={() => onOpenSr(u)}
                  className="flex cursor-grab items-center gap-2 rounded-lg border bg-warning/10 p-2 text-xs hover:bg-warning/20"
                >
                  <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{u.srNumber} · {u.customerName}</div>
                    <div className="truncate text-[10px] text-muted-foreground">
                      {u.scheduledDate} · {u.scheduledSlot}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t pt-2.5">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Drop onto Technician to Assign
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {fieldAgents.map((agent) => (
                <div
                  key={agent.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggingItem) {
                      void onAssignDrop(draggingItem, agent.id);
                    }
                    setDraggingItem(null);
                  }}
                  className="rounded-lg border border-dashed bg-muted/20 px-2.5 py-2 text-xs font-medium hover:border-primary hover:bg-primary/5"
                >
                  {agent.name}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
