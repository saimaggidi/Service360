import { useEffect, useState } from "react";
import { StatusBadge, type StatusTone } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDisplayDate } from "@/lib/date-utils";
import type {
  CalendarEvent,
  CalendarEventStatus,
} from "@/types/calendar.types";
import {
  CalendarDays,
  Clock,
  Loader2,
  Pencil,
  Trash2,
  UserRound,
} from "lucide-react";

const STATUS_TONE: Record<string, StatusTone> = {
  Pending: "warning",
  Scheduled: "info",
  "In Progress": "primary",
  Completed: "success",
  Cancelled: "muted",
};

function formatHourRange(start: number, dur: number): string {
  const fmt = (h: number) => {
    const norm = ((h % 24) + 24) % 24;
    if (norm === 0) return "12:00 AM";
    if (norm === 12) return "12:00 PM";
    return norm > 12 ? `${norm - 12}:00 PM` : `${norm}:00 AM`;
  };
  return `${fmt(start)} – ${fmt(start + dur)}`;
}

export interface CalendarEventViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: CalendarEvent | null;
  onStatusChange: (
    sourceId: string,
    status: CalendarEventStatus,
  ) => Promise<void>;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (sourceId: string) => Promise<void>;
}

export function CalendarEventViewDialog({
  open,
  onOpenChange,
  event,
  onStatusChange,
  onEdit,
  onDelete,
}: CalendarEventViewDialogProps) {
  const [nextStatus, setNextStatus] =
    useState<CalendarEventStatus>("Scheduled");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (event) {
      setNextStatus(event.status);
    }
  }, [event]);

  const handleStatusSave = async () => {
    if (!event || nextStatus === event.status) return;
    setIsUpdatingStatus(true);
    try {
      await onStatusChange(event.sourceId, nextStatus);
      onOpenChange(false);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!event) return;
    setIsDeleting(true);
    try {
      await onDelete(event.sourceId);
      onOpenChange(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border/70">
        {event && (
          <>
            <div className="px-5 pt-5 pb-4 border-b">
              <DialogHeader>
                <div className="flex items-start justify-between gap-2 pr-7">
                  <div>
                    <DialogTitle className="text-base font-bold text-foreground flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-primary shrink-0" />
                      <span>{event.title}</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                      <span className="font-mono font-bold">{event.code}</span>
                      <span>•</span>
                      <Badge variant="outline" className="text-[10px]">
                        {event.type}
                      </Badge>
                    </DialogDescription>
                  </div>
                  <StatusBadge tone={STATUS_TONE[event.status] || "default"}>
                    {event.status}
                  </StatusBadge>
                </div>
              </DialogHeader>
            </div>

            <div className="px-5 py-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                    Date
                  </div>
                  <div className="font-semibold text-foreground mt-0.5">
                    {formatDisplayDate(event.dateStr)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Time Slot
                  </div>
                  <div className="font-semibold text-foreground mt-0.5">
                    {formatHourRange(event.start, event.dur)}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border/60 p-3 flex items-center gap-2.5">
                <UserRound className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                    Assigned Technician
                  </div>
                  <div className="font-semibold text-foreground">
                    {event.tech || "Unassigned"}
                  </div>
                </div>
              </div>

              {event.remarks && (
                <div className="rounded-lg border border-border/60 p-3 bg-muted/20">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                    Remarks / Notes
                  </div>
                  <div className="text-foreground mt-1">{event.remarks}</div>
                </div>
              )}

              {event.rescheduleReason && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                  <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                    Reschedule Reason
                  </div>
                  <div className="text-foreground mt-1">
                    {event.rescheduleReason}
                  </div>
                </div>
              )}

              <div className="space-y-1.5 border-t pt-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                  Change Event Status
                </div>
                <div className="flex gap-2">
                  <Select
                    value={nextStatus}
                    onValueChange={(v) =>
                      setNextStatus(v as CalendarEventStatus)
                    }
                  >
                    <SelectTrigger className="h-8 text-xs flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Scheduled">Scheduled</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    disabled={
                      isUpdatingStatus ||
                      isDeleting ||
                      nextStatus === event.status
                    }
                    onClick={handleStatusSave}
                    className="h-8 text-xs font-bold cursor-pointer"
                  >
                    {isUpdatingStatus ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Update Status"
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isDeleting || isUpdatingStatus}
                  onClick={handleDelete}
                  className="h-9 gap-1.5 text-xs font-bold cursor-pointer"
                >
                  {isDeleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Delete
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isDeleting || isUpdatingStatus}
                    onClick={() => onOpenChange(false)}
                    className="h-9 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isDeleting || isUpdatingStatus}
                    onClick={() => {
                      onOpenChange(false);
                      onEdit(event);
                    }}
                    className="h-9 gap-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Event
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
