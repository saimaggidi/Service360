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
import { complaintService } from "@/features/contracts/services/complaint.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { ServiceCompletionClosureModal } from "@/features/services/components/ServiceCompletionClosureModal";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type { ComplaintItem, ComplaintStatus } from "@/types/complaint.types";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { StaffOption } from "@/types/staff.types";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquareWarning,
  Phone,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

const STATUS_TONE: Record<ComplaintStatus, StatusTone> = {
  Open: "warning",
  Assigned: "info",
  "In Progress": "primary",
  Resolved: "success",
  Cancelled: "muted",
};

const PRIORITY_TONE: Record<string, StatusTone> = {
  Critical: "destructive",
  High: "destructive",
  Medium: "warning",
  Low: "muted",
};

const STATUS_PIN_COLOR: Record<ComplaintStatus, string> = {
  Open: "#f59e0b",
  Assigned: "#3b82f6",
  "In Progress": "#8b5cf6",
  Resolved: "#22c55e",
  Cancelled: "#94a3b8",
};

export interface CalendarComplaintViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  complaint: ComplaintItem | null;
  technicians: StaffOption[];
  onComplaintUpdated?: (updated: ComplaintItem) => void;
  onMutated?: () => void | Promise<void>;
  onViewCustomerProfile: (customerId: string) => void;
}

export function CalendarComplaintViewDialog({
  open,
  onOpenChange,
  complaint,
  technicians,
  onComplaintUpdated,
  onMutated,
  onViewCustomerProfile,
}: CalendarComplaintViewDialogProps) {
  const [current, setCurrent] = useState<ComplaintItem | null>(complaint);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isChangingTech, setIsChangingTech] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [tempScheduleVal, setTempScheduleVal] = useState("");
  const [tempTechVal, setTempTechVal] = useState("");
  const [isActionSubmitting, setIsActionSubmitting] = useState(false);

  const [isLoadingClosure, setIsLoadingClosure] = useState(false);
  const [closureTargetService, setClosureTargetService] =
    useState<CustomerServiceRequest | null>(null);
  const [isClosureOpen, setIsClosureOpen] = useState(false);

  useEffect(() => {
    setCurrent(complaint);
  }, [complaint]);

  useEffect(() => {
    if (!open) {
      setIsRescheduling(false);
      setIsChangingTech(false);
      setIsCancelling(false);
      setTempScheduleVal("");
      setTempTechVal("");
    }
  }, [open]);

  const applyUpdated = (updated: ComplaintItem) => {
    setCurrent(updated);
    onComplaintUpdated?.(updated);
    void onMutated?.();
  };

  const handleSaveReschedule = async () => {
    if (!current?.complaintId || !tempScheduleVal.trim()) {
      toast.error("Please enter a valid schedule date");
      return;
    }
    setIsActionSubmitting(true);
    try {
      const updated = await complaintService.update(current.complaintId, {
        scheduledDate: tempScheduleVal.trim(),
        logNote: `Rescheduled to ${tempScheduleVal.trim()} from Calendar`,
      });
      applyUpdated(updated);
      setIsRescheduling(false);
      toast.success(
        `Complaint ${updated.complaintNumber} rescheduled to ${tempScheduleVal.trim()}`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to reschedule: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const handleSaveTechChange = async () => {
    if (!current?.complaintId) return;
    if (!tempTechVal) {
      toast.error("Please select a technician to assign");
      return;
    }
    const agent = technicians.find((a) => a.id === tempTechVal);
    if (!agent) return;
    setIsActionSubmitting(true);
    try {
      const updated = await complaintService.assignAgent(
        current.complaintId,
        agent.id,
        agent.name,
        current.scheduledDate,
        current.timeSlot,
      );
      applyUpdated(updated);
      setIsChangingTech(false);
      toast.success(`Technician ${agent.name} assigned to complaint`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to assign technician: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const handleConfirmCancellation = async () => {
    if (!current?.complaintId) return;
    setIsActionSubmitting(true);
    try {
      const updated = await complaintService.update(current.complaintId, {
        status: "Cancelled",
        logNote: "Cancelled from Calendar",
      });
      applyUpdated(updated);
      setIsCancelling(false);
      toast.success(`Complaint ${current.complaintNumber} has been cancelled`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to cancel complaint: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const handleCompleteOrClose = async () => {
    if (!current?.complaintId) return;
    if (current.serviceRequestId) {
      setIsLoadingClosure(true);
      try {
        const sr = await customerServiceRequestService.getById(
          current.serviceRequestId,
        );
        if (!sr) {
          toast.error("Linked service request not found");
          return;
        }
        setClosureTargetService(sr);
        setIsClosureOpen(true);
        onOpenChange(false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        toast.error("Failed to load linked service request: " + msg);
      } finally {
        setIsLoadingClosure(false);
      }
      return;
    }

    setIsLoadingClosure(true);
    try {
      const updated = await complaintService.update(current.complaintId, {
        status: "Resolved",
        logNote: "Marked resolved from Calendar",
      });
      applyUpdated(updated);
      toast.success(`Complaint ${updated.complaintNumber} marked Resolved`);
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to resolve complaint: " + msg);
    } finally {
      setIsLoadingClosure(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border/70">
          {current && (
            <>
              <div
                className="px-5 pt-5 pb-4"
                style={{
                  borderBottom: `3px solid ${STATUS_PIN_COLOR[current.status] || "#3b82f6"}`,
                }}
              >
                <DialogHeader>
                  <div className="flex items-start justify-between pr-7">
                    <div>
                      <DialogTitle className="text-base font-bold text-foreground leading-snug">
                        {current.customer}
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <MessageSquareWarning className="h-3 w-3 text-rose-500" />
                        <span>Customer Complaint</span>
                        <span>•</span>
                        <span className="font-mono font-bold">
                          {current.complaintNumber}
                        </span>
                      </DialogDescription>
                    </div>
                    <StatusBadge
                      tone={STATUS_TONE[current.status] || "default"}
                    >
                      {current.status}
                    </StatusBadge>
                  </div>
                </DialogHeader>
              </div>

              <div className="px-5 py-4 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {current.customerPhone || "Phone N/A"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Slot: {current.timeSlot || "Flexible"}
                    </div>
                  </div>
                  {current.customerPhone && current.customerPhone !== "—" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 text-xs font-bold text-emerald-600 border-emerald-200 hover:bg-emerald-50 cursor-pointer"
                      onClick={() =>
                        toast.success(`Calling ${current.customerPhone}...`)
                      }
                    >
                      <Phone className="h-3.5 w-3.5" /> Call Customer
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Subject
                    </div>
                    <div className="text-xs font-semibold text-foreground mt-0.5">
                      {current.subject}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Category
                    </div>
                    <div className="mt-0.5">
                      <StatusBadge tone="info">{current.category}</StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Priority
                    </div>
                    <div className="mt-0.5">
                      <StatusBadge
                        tone={PRIORITY_TONE[current.priority] || "default"}
                      >
                        {current.priority}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Scheduled Date
                    </div>
                    <div className="text-xs font-semibold text-foreground mt-0.5">
                      {current.scheduledDate
                        ? formatDisplayDate(current.scheduledDate)
                        : "Unscheduled"}
                    </div>
                  </div>
                </div>

                {current.remarks && (
                  <div className="rounded-lg border border-border/60 p-3 bg-muted/20">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Complaint Remarks & Notes
                    </div>
                    <div className="text-xs text-foreground mt-1">
                      {current.remarks}
                    </div>
                  </div>
                )}

                {!current.assigneeId || current.assignee === "Unassigned" ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-3">
                    <UserRound className="h-5 w-5 text-amber-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
                        Technician Not Assigned
                      </div>
                      <div className="text-[11px] text-amber-600/90 dark:text-amber-300">
                        Assign an active field agent below to confirm dispatch.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={cn(
                      "rounded-lg border p-3",
                      current.status === "In Progress"
                        ? "border-primary/30 bg-primary/5"
                        : "border-border/60",
                    )}
                  >
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Assigned Field Agent
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {current.assignee
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </div>
                      <div className="text-sm font-bold text-foreground">
                        {current.assignee}
                      </div>
                    </div>
                  </div>
                )}

                {current.status !== "Resolved" &&
                  current.status !== "Cancelled" && (
                    <div className="space-y-3 border-t pt-3 mt-1">
                      {!isRescheduling && !isChangingTech && !isCancelling && (
                        <div className="grid grid-cols-3 gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                            onClick={() => {
                              setIsRescheduling(true);
                              setTempScheduleVal(current.scheduledDate || "");
                            }}
                          >
                            Reschedule
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                            onClick={() => {
                              setIsChangingTech(true);
                              setTempTechVal(current.assigneeId || "");
                            }}
                          >
                            Assign Tech
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold border-destructive text-destructive hover:bg-destructive/10 cursor-pointer"
                            onClick={() => setIsCancelling(true)}
                          >
                            Cancel Call
                          </Button>
                        </div>
                      )}

                      {isRescheduling && (
                        <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                            Reschedule Date
                          </div>
                          <div className="flex gap-2">
                            <Input
                              type="date"
                              value={tempScheduleVal}
                              onChange={(e) =>
                                setTempScheduleVal(e.target.value)
                              }
                              className="h-8 text-xs bg-background"
                            />
                            <Button
                              size="sm"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleSaveReschedule}
                              disabled={isActionSubmitting}
                            >
                              {isActionSubmitting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Save"
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={() => setIsRescheduling(false)}
                              disabled={isActionSubmitting}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {isChangingTech && (
                        <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                            Select Field Agent
                          </div>
                          <div className="flex gap-2">
                            <Select
                              value={tempTechVal}
                              onValueChange={setTempTechVal}
                            >
                              <SelectTrigger className="h-8 text-xs bg-background flex-1">
                                <SelectValue placeholder="— Select Field Agent —" />
                              </SelectTrigger>
                              <SelectContent>
                                {technicians.map((agent) => (
                                  <SelectItem key={agent.id} value={agent.id}>
                                    {agent.name}{" "}
                                    {agent.code ? `(${agent.code})` : ""}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleSaveTechChange}
                              disabled={isActionSubmitting}
                            >
                              {isActionSubmitting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Assign"
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={() => setIsChangingTech(false)}
                              disabled={isActionSubmitting}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {isCancelling && (
                        <div className="space-y-2 p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                          <div className="text-xs font-bold text-destructive">
                            Cancel Complaint?
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Are you sure you want to cancel this complaint?
                          </div>
                          <div className="flex gap-2 mt-1">
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleConfirmCancellation}
                              disabled={isActionSubmitting}
                            >
                              {isActionSubmitting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Confirm Cancellation"
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer border-border"
                              onClick={() => setIsCancelling(false)}
                              disabled={isActionSubmitting}
                            >
                              Keep Active
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                <div className="space-y-2 pt-2 border-t">
                  {current.status !== "Resolved" &&
                    current.status !== "Cancelled" && (
                      <Button
                        size="sm"
                        disabled={isLoadingClosure}
                        onClick={handleCompleteOrClose}
                        className="w-full h-9 gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm"
                      >
                        {isLoadingClosure ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        {current.serviceRequestId
                          ? "Complete & Close Office Workflow"
                          : "Mark Complaint Resolved"}
                      </Button>
                    )}

                  {current.customerId && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full h-9 gap-1.5 text-xs font-bold cursor-pointer shadow-xs"
                      onClick={() => {
                        onOpenChange(false);
                        onViewCustomerProfile(current.customerId!);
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

      <ServiceCompletionClosureModal
        open={isClosureOpen}
        onOpenChange={setIsClosureOpen}
        serviceRequest={closureTargetService}
        onSuccess={() => {
          void onMutated?.();
        }}
      />
    </>
  );
}
