import { useEffect, useState } from "react";
import { StatusBadge, type StatusTone } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { calendarService } from "@/features/calendar/services/calendar.service";
import { formatDisplayDate } from "@/lib/date-utils";
import type {
  CalendarEvent,
  CalendarEventStatus,
} from "@/types/calendar.types";
import type { StaffOption } from "@/types/staff.types";
import {
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Loader2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

const STATUS_TONE: Record<string, StatusTone> = {
  Upcoming: "info",
  Assigned: "primary",
  "In Progress": "warning",
  Completed: "success",
  Cancelled: "muted",
};

export interface CalendarAmcVisitViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: CalendarEvent | null;
  technicians: StaffOption[];
  onMutated?: () => void | Promise<void>;
  onViewCustomerProfile: (customerId: string) => void;
}

export function CalendarAmcVisitViewDialog({
  open,
  onOpenChange,
  event,
  technicians,
  onMutated,
  onViewCustomerProfile,
}: CalendarAmcVisitViewDialogProps) {
  const [status, setStatus] = useState<CalendarEventStatus>("Upcoming");
  const [dateStr, setDateStr] = useState("");
  const [techId, setTechId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (event) {
      setStatus(event.status);
      setDateStr(event.dateStr);
      setTechId(event.techId || "");
      setRemarks(event.remarks || "");
    }
  }, [event]);

  const handleSave = async (overrideStatus?: CalendarEventStatus) => {
    if (!event) return;
    const effectiveStatus = overrideStatus ?? status;
    const matchedTech = technicians.find((t) => t.id === techId);
    setIsSaving(true);
    try {
      await calendarService.updateEvent("amc_visit", event.sourceId, {
        status: effectiveStatus,
        dateStr: dateStr || event.dateStr,
        tech: matchedTech?.name ?? event.tech,
        techId: matchedTech?.id ?? event.techId,
        remarks: remarks.trim() || null,
      });
      toast.success(`AMC visit ${event.code} updated (${effectiveStatus})`);
      await onMutated?.();
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to update AMC visit: " + msg);
    } finally {
      setIsSaving(false);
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
                      <CalendarDays className="h-4 w-4 text-indigo-500 shrink-0" />
                      <span>{event.title}</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                      AMC Visit •{" "}
                      <span className="font-mono font-bold">{event.code}</span>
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
                    Service Type
                  </div>
                  <div className="font-semibold text-foreground mt-0.5">
                    {event.type}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                    Scheduled Date
                  </div>
                  <div className="font-semibold text-foreground mt-0.5">
                    {formatDisplayDate(event.dateStr)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t pt-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                    Reschedule Date
                  </label>
                  <Input
                    type="date"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                    Visit Status
                  </label>
                  <Select
                    value={status}
                    onValueChange={(v) => setStatus(v as CalendarEventStatus)}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Upcoming">Upcoming</SelectItem>
                      <SelectItem value="Assigned">Assigned</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                  <UserRound className="h-3 w-3" /> Assigned Technician
                </label>
                <Select value={techId} onValueChange={setTechId}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder={event.tech || "Unassigned"} />
                  </SelectTrigger>
                  <SelectContent>
                    {technicians.map((agent) => (
                      <SelectItem key={agent.id} value={agent.id}>
                        {agent.name} {agent.code ? `(${agent.code})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                  Completion / Visit Notes
                </label>
                <Textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={2}
                  placeholder="Enter visit notes or completion remarks..."
                  className="text-xs resize-none"
                />
              </div>

              <div className="space-y-2 pt-2 border-t">
                <div className="flex gap-2">
                  {event.status !== "Completed" &&
                    event.status !== "Cancelled" && (
                      <Button
                        size="sm"
                        disabled={isSaving}
                        onClick={() => void handleSave("Completed")}
                        className="flex-1 h-9 gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      >
                        {isSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Mark Completed
                      </Button>
                    )}
                  <Button
                    size="sm"
                    disabled={isSaving}
                    onClick={() => void handleSave()}
                    className="flex-1 h-9 text-xs font-bold cursor-pointer"
                  >
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>

                {event.customerId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full h-9 gap-1.5 text-xs font-bold cursor-pointer"
                    onClick={() => {
                      onOpenChange(false);
                      onViewCustomerProfile(event.customerId!);
                    }}
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> View Customer
                    Profile
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
