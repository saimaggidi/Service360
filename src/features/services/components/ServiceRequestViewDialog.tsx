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
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { cn } from "@/lib/utils";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { StaffOption } from "@/types/staff.types";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { CompletedServiceDetailsModal } from "./CompletedServiceDetailsModal";
import { ServiceCompletionClosureModal } from "./ServiceCompletionClosureModal";
import { ServiceVerificationBadges } from "./ServiceVerificationBadges";

const statusTone: Record<string, StatusTone> = {
  Scheduled: "warning",
  Assigned: "info",
  "In Progress": "primary",
  Completed: "success",
  Cancelled: "muted",
};

const serviceTypeTone: Record<string, StatusTone> = {
  AMC: "success",
  "Paid Service": "info",
  Warranty: "primary",
  "Out-of-Warranty": "warning",
};

const priorityTone: Record<string, StatusTone> = {
  Critical: "destructive",
  High: "destructive",
  Medium: "warning",
  Low: "muted",
};

const statusPinColor: Record<string, string> = {
  Scheduled: "#f59e0b",
  Assigned: "#3b82f6",
  "In Progress": "#8b5cf6",
  Completed: "#22c55e",
  Cancelled: "#94a3b8",
};

export interface ServiceRequestViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceRequest: CustomerServiceRequest | null;
  technicians: StaffOption[];
  onServiceUpdated?: (updated: CustomerServiceRequest) => void;
  onMutated?: () => void | Promise<void>;
  onViewCustomerProfile: (customerId: string) => void;
}

export function ServiceRequestViewDialog({
  open,
  onOpenChange,
  serviceRequest,
  technicians,
  onServiceUpdated,
  onMutated,
  onViewCustomerProfile,
}: ServiceRequestViewDialogProps) {
  const [currentService, setCurrentService] =
    useState<CustomerServiceRequest | null>(serviceRequest);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isChangingTech, setIsChangingTech] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoggingRefusal, setIsLoggingRefusal] = useState(false);
  const [tempScheduleVal, setTempScheduleVal] = useState("");
  const [tempTechVal, setTempTechVal] = useState("");
  const [refusalRemarks, setRefusalRemarks] = useState("");
  const [isActionSubmitting, setIsActionSubmitting] = useState(false);

  const [isClosureModalOpen, setIsClosureModalOpen] = useState(false);
  const [closureTargetService, setClosureTargetService] =
    useState<CustomerServiceRequest | null>(null);

  useEffect(() => {
    setCurrentService(serviceRequest);
  }, [serviceRequest]);

  useEffect(() => {
    if (!open) {
      setIsRescheduling(false);
      setIsChangingTech(false);
      setIsCancelling(false);
      setIsLoggingRefusal(false);
      setTempScheduleVal("");
      setTempTechVal("");
      setRefusalRemarks("");
    }
  }, [open]);

  const applyUpdatedService = (updated: CustomerServiceRequest) => {
    setCurrentService(updated);
    onServiceUpdated?.(updated);
    void onMutated?.();
  };

  const handleSaveReschedule = async () => {
    if (!currentService || !tempScheduleVal.trim()) {
      toast.error("Please enter a valid schedule date");
      return;
    }
    try {
      setIsActionSubmitting(true);
      const updated = await customerServiceRequestService.update(
        currentService.serviceRequestId,
        {
          scheduledDate: tempScheduleVal.trim(),
        },
      );
      if (updated) {
        applyUpdatedService(updated);
        toast.success(
          `Service ${updated.requestNumber} rescheduled to ${tempScheduleVal.trim()}`,
        );
        setIsRescheduling(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to reschedule: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const handleSaveTechChange = async () => {
    if (!currentService) return;
    if (!tempTechVal) {
      toast.error("Please select a technician to assign");
      return;
    }
    try {
      setIsActionSubmitting(true);
      const agent = technicians.find((a) => a.id === tempTechVal);
      const updated = await customerServiceRequestService.assignTechnician(
        currentService.serviceRequestId,
        {
          technicianId: tempTechVal,
          technicianName: agent?.name,
        },
      );
      if (updated) {
        applyUpdatedService(updated);
        toast.success(
          `Technician ${agent?.name || "Field Agent"} assigned to service call`,
        );
        setIsChangingTech(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to assign technician: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const handleConfirmCancellation = async () => {
    if (!currentService) return;
    try {
      setIsActionSubmitting(true);
      const updated = await customerServiceRequestService.updateStatus(
        currentService.serviceRequestId,
        {
          status: "Cancelled",
          cancellationReason: "Cancelled by service operations admin",
        },
      );
      if (updated) {
        applyUpdatedService(updated);
        toast.success(
          `Service ${currentService.requestNumber} has been cancelled`,
        );
        setIsCancelling(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to cancel service: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const handleSaveRefusal = async () => {
    if (!currentService || !refusalRemarks.trim()) {
      toast.error("Please enter refusal remarks or customer feedback.");
      return;
    }
    try {
      setIsActionSubmitting(true);
      const updated = await customerServiceRequestService.updateStatus(
        currentService.serviceRequestId,
        {
          status: "Cancelled",
          cancellationReason: `Customer Refusal: ${refusalRemarks.trim()}`,
        },
      );
      if (updated) {
        applyUpdatedService(updated);
        toast.success("Refusal feedback logged. Service call closed.");
        setIsLoggingRefusal(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to log refusal: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const handleOpenClosureModal = (item: CustomerServiceRequest) => {
    setClosureTargetService(item);
    setIsClosureModalOpen(true);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog
        open={
          open &&
          Boolean(currentService && currentService.status !== "Completed")
        }
        onOpenChange={onOpenChange}
      >
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border/70">
          {currentService && (
            <>
              <div
                className="px-5 pt-5 pb-4"
                style={{
                  borderBottom: `3px solid ${statusPinColor[currentService.status] || "#3b82f6"}`,
                }}
              >
                <DialogHeader>
                  <div className="flex items-start justify-between pr-7">
                    <div>
                      <DialogTitle className="text-base font-bold text-foreground leading-snug">
                        {currentService.customerName ||
                          (currentService.isGuest
                            ? "Guest Customer"
                            : "Customer")}
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {currentService.serviceLocation || "On-site"} •{" "}
                        <span className="font-mono font-bold">
                          {currentService.requestNumber}
                        </span>
                      </DialogDescription>
                    </div>
                    <StatusBadge
                      tone={statusTone[currentService.status] || "default"}
                    >
                      {currentService.status}
                    </StatusBadge>
                  </div>
                </DialogHeader>
              </div>

              <div className="px-5 py-4 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {currentService.customerPhone || "Phone N/A"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Slot: {currentService.timeSlot || "Flexible"}
                    </div>
                  </div>
                  {currentService.customerPhone && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 text-xs font-bold text-emerald-600 border-emerald-200 hover:bg-emerald-50 cursor-pointer"
                      onClick={() =>
                        toast.success(
                          `Calling ${currentService.customerPhone}...`,
                        )
                      }
                    >
                      <Phone className="h-3.5 w-3.5" /> Call Customer
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Equipment / Category
                    </div>
                    <div className="text-xs font-semibold text-foreground mt-0.5">
                      {currentService.productName ||
                        currentService.serviceCategory}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Service Type
                    </div>
                    <div className="mt-0.5">
                      <StatusBadge
                        tone={
                          serviceTypeTone[currentService.serviceType] ||
                          "default"
                        }
                      >
                        {currentService.serviceType}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Priority
                    </div>
                    <div className="mt-0.5">
                      <StatusBadge
                        tone={
                          priorityTone[currentService.priority] || "default"
                        }
                      >
                        {currentService.priority}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Scheduled Date
                    </div>
                    <div className="text-xs font-semibold text-foreground mt-0.5">
                      {new Date(
                        currentService.scheduledDate,
                      ).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                </div>

                {(currentService.complaintRemarks ||
                  currentService.internalNotes) && (
                  <div className="rounded-lg border border-border/60 p-3 bg-muted/20">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Complaint Remarks & Notes
                    </div>
                    <div className="text-xs text-foreground mt-1">
                      {currentService.complaintRemarks ||
                        currentService.internalNotes}
                    </div>
                  </div>
                )}

                <ServiceVerificationBadges
                  productVerified={currentService.productVerified}
                  barcodeVerified={currentService.barcodeVerified}
                  barcodeVerificationMethod={currentService.barcodeVerificationMethod}
                  verifiedSerialCode={currentService.verifiedSerialCode}
                  serialNumber={currentService.serialNumber}
                  status={currentService.status}
                />

                {!currentService.technicianId ||
                currentService.status === "Scheduled" ? (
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
                      currentService.status === "In Progress"
                        ? "border-primary/30 bg-primary/5"
                        : "border-border/60",
                    )}
                  >
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      {currentService.status === "In Progress"
                        ? "Technician Currently Servicing"
                        : "Assigned Field Agent"}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {(currentService.technicianName || "TA")
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-foreground">
                          {currentService.technicianName}
                        </div>
                        {currentService.status === "In Progress" && (
                          <div className="text-[10px] text-primary font-semibold flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                            Work started on-site
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {currentService.status !== "Cancelled" && (
                  <div className="space-y-3 border-t pt-3 mt-1">
                    {!isRescheduling &&
                      !isChangingTech &&
                      !isCancelling &&
                      !isLoggingRefusal && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-3 gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                              onClick={() => {
                                setIsRescheduling(true);
                                setTempScheduleVal(
                                  currentService.scheduledDate,
                                );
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
                                setTempTechVal(
                                  currentService.technicianId || "",
                                );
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

                          {currentService.status === "Scheduled" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full h-8 text-xs font-bold border-amber-600 text-amber-700 hover:bg-amber-50 cursor-pointer"
                              onClick={() => setIsLoggingRefusal(true)}
                            >
                              Log Customer Refusal / Feedback
                            </Button>
                          )}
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
                            onChange={(e) => setTempScheduleVal(e.target.value)}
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
                          Cancel Service Request?
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Are you sure you want to cancel this service call?
                          This action is terminal.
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

                    {isLoggingRefusal && (
                      <div className="space-y-2 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5">
                        <div className="text-xs font-bold text-amber-700">
                          Log Customer Refusal / Feedback
                        </div>
                        <Textarea
                          placeholder="Enter customer refusal reason (e.g. serviced externally, relocated)..."
                          value={refusalRemarks}
                          onChange={(e) => setRefusalRemarks(e.target.value)}
                          rows={3}
                          className="bg-background text-xs"
                        />
                        <div className="flex gap-2 mt-1">
                          <Button
                            size="sm"
                            className="h-8 text-xs font-bold cursor-pointer bg-amber-600 text-white hover:bg-amber-700"
                            onClick={handleSaveRefusal}
                            disabled={isActionSubmitting}
                          >
                            {isActionSubmitting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Submit Refusal"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold cursor-pointer border-border"
                            onClick={() => setIsLoggingRefusal(false)}
                            disabled={isActionSubmitting}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t">
                  {currentService.status !== "Cancelled" && (
                    <Button
                      size="sm"
                      className="w-full h-9 gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm"
                      onClick={() => handleOpenClosureModal(currentService)}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Complete & Close
                      Office Workflow
                    </Button>
                  )}

                  {currentService.customerId && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full h-9 gap-1.5 text-xs font-bold cursor-pointer shadow-xs"
                      onClick={() => {
                        onOpenChange(false);
                        onViewCustomerProfile(currentService.customerId!);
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
        open={isClosureModalOpen}
        onOpenChange={setIsClosureModalOpen}
        serviceRequest={closureTargetService}
        onSuccess={() => {
          void onMutated?.();
        }}
      />

      <CompletedServiceDetailsModal
        open={
          open &&
          Boolean(currentService && currentService.status === "Completed")
        }
        onOpenChange={onOpenChange}
        serviceRequest={
          currentService?.status === "Completed" ? currentService : null
        }
        onViewCustomerProfile={(customerId) => {
          onOpenChange(false);
          onViewCustomerProfile(customerId);
        }}
        onInvoiceGenerated={() => {
          void onMutated?.();
        }}
      />
    </>
  );
}
