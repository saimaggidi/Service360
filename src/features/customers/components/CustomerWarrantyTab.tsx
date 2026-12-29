import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Wrench,
  Calendar,
  User,
  Clock,
  RotateCw,
  CheckCircle2,
  CalendarClock,
  AlertCircle,
  Eye,
  Check,
  X,
  Loader2,
  Plus,
  History,
  Search,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/data-primitives";
import { formatDisplayDate, formatDateISO } from "@/lib/date-utils";
import { customerWarrantyService } from "../services/customer-warranty.service";
import { staffService } from "@/features/staff/services/staff.service";
import type {
  ProductWarranty,
  CustomerWarrantyService,
  WarrantyServiceStatus,
  WarrantyHistoryItem,
} from "@/types/customer-warranty.types";
import type { CustomerProductViewModel } from "./CustomerDetailPage";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { StaffOption } from "@/types/staff.types";
import { toast } from "sonner";

interface CustomerWarrantyTabProps {
  customerId: string;
  customerName: string;
  products?: CustomerProductViewModel[];
  serviceRequests?: CustomerServiceRequest[];
}

export function CustomerWarrantyTab({
  customerId,
  customerName,
  products = [],
  serviceRequests = [],
}: CustomerWarrantyTabProps) {
  // ── 1. State ─────────────────────────────────────────────────────────────
  const [warranties, setWarranties] = useState<ProductWarranty[]>([]);
  const [loadingWarranties, setLoadingWarranties] = useState<boolean>(true);
  const [expandedProductIds, setExpandedProductIds] = useState<Set<string>>(new Set());

  // Live staff for technician assignments
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [loadingStaff, setLoadingStaff] = useState<boolean>(false);

  // Section 2: Warranty Service History State
  const [historyItems, setHistoryItems] = useState<WarrantyHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(true);
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>("All");
  const [historySearchQuery, setHistorySearchQuery] = useState<string>("");

  // Modals state
  const [assignModal, setAssignModal] = useState<{
    open: boolean;
    service: CustomerWarrantyService | null;
    technicianId: string;
    technicianName: string;
    submitting: boolean;
  }>({
    open: false,
    service: null,
    technicianId: "",
    technicianName: "",
    submitting: false,
  });

  const [rescheduleModal, setRescheduleModal] = useState<{
    open: boolean;
    service: CustomerWarrantyService | null;
    scheduledDate: string;
    submitting: boolean;
  }>({
    open: false,
    service: null,
    scheduledDate: "",
    submitting: false,
  });

  const [completeModal, setCompleteModal] = useState<{
    open: boolean;
    service: CustomerWarrantyService | null;
    completedDate: string;
    completedBy: string;
    completionNotes: string;
    submitting: boolean;
  }>({
    open: false,
    service: null,
    completedDate: "",
    completedBy: "",
    completionNotes: "",
    submitting: false,
  });

  const [cancelModal, setCancelModal] = useState<{
    open: boolean;
    service: CustomerWarrantyService | null;
    reason: string;
    submitting: boolean;
  }>({
    open: false,
    service: null,
    reason: "",
    submitting: false,
  });

  const [viewServiceModal, setViewServiceModal] = useState<{
    open: boolean;
    service: CustomerWarrantyService | null;
  }>({
    open: false,
    service: null,
  });

  // ── 2. Data Fetching ─────────────────────────────────────────────────────
  const loadWarranties = useCallback(async () => {
    if (!customerId) return;
    setLoadingWarranties(true);
    try {
      const data = await customerWarrantyService.getWarrantiesByCustomer(customerId);
      setWarranties(data);
      // Automatically expand first product if none is expanded
      if (data.length > 0) {
        setExpandedProductIds((prev) => {
          if (prev.size === 0) {
            return new Set([data[0].customerProductId]);
          }
          return prev;
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to load product warranties: ${msg}`);
    } finally {
      setLoadingWarranties(false);
    }
  }, [customerId]);

  const loadStaffOptions = useCallback(async () => {
    setLoadingStaff(true);
    try {
      const options = await staffService.getFieldAgents();
      setStaffOptions(options.filter((s) => !s.staffType || s.staffType === "Field Agent"));
    } catch (err: unknown) {
      console.warn("Could not load field agent options:", err);
    } finally {
      setLoadingStaff(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    if (!customerId) return;
    setLoadingHistory(true);
    try {
      const data = await customerWarrantyService.getHistoryByCustomer(customerId, {
        status: historyStatusFilter !== "All" ? historyStatusFilter : undefined,
        search: historySearchQuery.trim() || undefined,
      });
      setHistoryItems(data);
    } catch (err: unknown) {
      console.warn("Could not load warranty history:", err);
    } finally {
      setLoadingHistory(false);
    }
  }, [customerId, historyStatusFilter, historySearchQuery]);

  useEffect(() => {
    void loadWarranties();
    void loadStaffOptions();
    void loadHistory();
  }, [loadWarranties, loadStaffOptions, loadHistory]);

  // ── 3. Accordion Toggle (Independent per product) ─────────────────────────
  const toggleProductExpansion = (productId: string) => {
    setExpandedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedProductIds(new Set(warranties.map((w) => w.customerProductId)));
  };

  const collapseAll = () => {
    setExpandedProductIds(new Set());
  };

  // ── 4. Modal Handlers ─────────────────────────────────────────────────────
  const openAssignModal = (service: CustomerWarrantyService) => {
    setAssignModal({
      open: true,
      service,
      technicianId: service.technicianId || "",
      technicianName: service.technicianName || "",
      submitting: false,
    });
  };

  const handleAssignSubmit = async () => {
    if (!assignModal.service) return;
    if (!assignModal.technicianId) {
      toast.error("Please select a technician to assign.");
      return;
    }
    const staff = staffOptions.find((s) => s.id === assignModal.technicianId);
    const techName = staff?.name || assignModal.technicianName || "Assigned Technician";

    setAssignModal((prev) => ({ ...prev, submitting: true }));
    try {
      await customerWarrantyService.assignTechnician(assignModal.service.customerWarrantyServiceId, {
        technicianId: assignModal.technicianId,
        technicianName: techName,
      });
      toast.success(`Assigned ${techName} to Service ${assignModal.service.serviceNumber}`);
      setAssignModal({ open: false, service: null, technicianId: "", technicianName: "", submitting: false });
      await loadWarranties();
      await loadHistory();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Assignment failed: ${msg}`);
      setAssignModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const openRescheduleModal = (service: CustomerWarrantyService) => {
    setRescheduleModal({
      open: true,
      service,
      scheduledDate: service.scheduledDate || formatDateISO(new Date()),
      submitting: false,
    });
  };

  const handleRescheduleSubmit = async () => {
    if (!rescheduleModal.service) return;
    if (!rescheduleModal.scheduledDate) {
      toast.error("Please select a valid scheduled date.");
      return;
    }

    setRescheduleModal((prev) => ({ ...prev, submitting: true }));
    try {
      await customerWarrantyService.rescheduleService(rescheduleModal.service.customerWarrantyServiceId, {
        scheduledDate: rescheduleModal.scheduledDate,
      });
      toast.success(`Rescheduled Service ${rescheduleModal.service.serviceNumber} to ${formatDisplayDate(rescheduleModal.scheduledDate)}`);
      setRescheduleModal({ open: false, service: null, scheduledDate: "", submitting: false });
      await loadWarranties();
      await loadHistory();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Reschedule failed: ${msg}`);
      setRescheduleModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const openCompleteModal = (service: CustomerWarrantyService) => {
    if (service.status === "Completed") {
      toast.info(`Service ${service.serviceNumber} is already marked Completed.`);
      return;
    }
    setCompleteModal({
      open: true,
      service,
      completedDate: formatDateISO(new Date()),
      completedBy: service.technicianName || "",
      completionNotes: "",
      submitting: false,
    });
  };

  const handleCompleteSubmit = async () => {
    if (!completeModal.service) return;
    if (completeModal.service.status === "Completed") {
      toast.error("This service visit is already completed. Duplicate submission prevented.");
      return;
    }

    setCompleteModal((prev) => ({ ...prev, submitting: true }));
    try {
      await customerWarrantyService.completeService(completeModal.service.customerWarrantyServiceId, {
        completedDate: completeModal.completedDate || formatDateISO(new Date()),
        completedBy: completeModal.completedBy.trim() || undefined,
        completionNotes: completeModal.completionNotes.trim() || undefined,
      });
      toast.success(`Service ${completeModal.service.serviceNumber} completed successfully!`);
      setCompleteModal({ open: false, service: null, completedDate: "", completedBy: "", completionNotes: "", submitting: false });
      await loadWarranties();
      await loadHistory();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Service completion failed: ${msg}`);
      setCompleteModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const openCancelModal = (service: CustomerWarrantyService) => {
    setCancelModal({
      open: true,
      service,
      reason: "",
      submitting: false,
    });
  };

  const handleCancelSubmit = async () => {
    if (!cancelModal.service) return;
    if (!cancelModal.reason.trim()) {
      toast.error("Please enter a reason for cancellation.");
      return;
    }

    setCancelModal((prev) => ({ ...prev, submitting: true }));
    try {
      await customerWarrantyService.cancelService(cancelModal.service.customerWarrantyServiceId, {
        reason: cancelModal.reason.trim(),
      });
      toast.info(`Service ${cancelModal.service.serviceNumber} was cancelled.`);
      setCancelModal({ open: false, service: null, reason: "", submitting: false });
      await loadWarranties();
      await loadHistory();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Cancellation failed: ${msg}`);
      setCancelModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Helper tone for badges
  const getStatusBadgeTone = (status: WarrantyServiceStatus): "success" | "warning" | "info" | "muted" | "destructive" => {
    switch (status) {
      case "Completed":
        return "success";
      case "Assigned":
      case "In Progress":
        return "info";
      case "Unassigned":
      case "Upcoming":
        return "warning";
      case "Cancelled":
        return "destructive";
      default:
        return "muted";
    }
  };

  return (
    <div className="space-y-4">
      {/* ── HEADER CONTROLS ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="h-4.5 w-4.5 text-primary" />
            Product Warranty Coverage &amp; Entitlements
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Card view of each product&apos;s warranty period, service entitlement, next service date, and completed service history.
          </p>
        </div>
        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          {warranties.length > 1 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={expandAll}
                className="h-8 text-xs cursor-pointer"
              >
                Expand All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={collapseAll}
                className="h-8 text-xs cursor-pointer"
              >
                Collapse All
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void loadWarranties();
            }}
            disabled={loadingWarranties}
            className="h-8 text-xs cursor-pointer flex items-center gap-1.5"
          >
            <RotateCw className={`h-3.5 w-3.5 ${loadingWarranties ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* ── WARRANTY CARDS ── */}
      {loadingWarranties ? (
        <Card className="border-border/70 shadow-xs">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
            Loading product warranties...
          </CardContent>
        </Card>
      ) : warranties.length === 0 ? (
        <Card className="border-border/70 shadow-xs">
          <CardContent className="p-12 text-center text-muted-foreground italic">
            <ShieldCheck className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
            No purchased products or registered warranties found for {customerName}.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {warranties.map((w) => {
            const isExpanded = expandedProductIds.has(w.customerProductId);
            const matchedProduct = products.find(
              (p) => p.id === w.customerProductId
            );
            const productHistoryRequests = serviceRequests.filter((r) => {
              const matchesProduct =
                r.customerProductId === w.customerProductId ||
                (w.serialNumber && r.serialNumber === w.serialNumber);
              if (!matchesProduct) return false;
              const cat = (r.serviceCategory || "").trim().toLowerCase();
              const isInstallation = cat === "installation" || cat.startsWith("install");
              if (isInstallation) return false;
              const isWarranty =
                r.serviceType === "Warranty" || cat.includes("warranty");
              const isRelevantStatus =
                r.status === "Completed" ||
                r.approvalStatus === "approved" ||
                r.approvalStatus === "pending" ||
                r.approvalStatus === "rejected";
              return isWarranty && isRelevantStatus;
            });

            const completedCountFromRequests = productHistoryRequests.filter(
              (r) =>
                (r.status === "Completed" || r.approvalStatus === "approved") &&
                r.approvalStatus !== "pending" &&
                r.approvalStatus !== "rejected"
            ).length;
            const requestIds = new Set(productHistoryRequests.map((r) => r.serviceRequestId));
            const requestNumbers = new Set(productHistoryRequests.map((r) => r.requestNumber));
            const legacyCompletedServices = (w.services || []).filter(
              (s) =>
                s.status === "Completed" &&
                !(s.serviceRequestId && requestIds.has(s.serviceRequestId)) &&
                !requestNumbers.has(s.serviceNumber)
            );
            const totalHistoryCount = productHistoryRequests.length + legacyCompletedServices.length;
            const completedCount = Math.max(w.completedServices, completedCountFromRequests);
            const remainingCount = Math.max(0, w.totalServices - completedCount);
            const nextServiceDate = matchedProduct?.nextServiceDate ?? null;

            return (
              <Card
                key={w.customerProductId}
                className={`border-border/70 shadow-xs transition-colors ${
                  isExpanded ? "border-primary/40" : ""
                }`}
              >
                <CardContent className="p-4 sm:p-5 space-y-4">
                  {/* Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold text-base text-slate-900">
                          {w.productName}
                        </h4>
                        {w.productCategoryName && (
                          <Badge
                            variant="outline"
                            className="bg-primary/10 text-primary border-primary/30 text-[11px] font-semibold"
                          >
                            {w.productCategoryName}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[11px] font-medium">
                          {w.warrantyPeriod === "None" || w.warrantyPeriod === "0"
                            ? "No Warranty"
                            : w.warrantyPeriod}
                        </Badge>
                        <StatusBadge
                          tone={
                            w.status === "Active"
                              ? "success"
                              : w.status === "Expiring Soon"
                              ? "warning"
                              : w.status === "Expired"
                              ? "destructive"
                              : "muted"
                          }
                        >
                          {w.status}
                        </StatusBadge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {w.sku && <span>SKU: {w.sku}</span>}
                        {w.serialNumber && (
                          <span className="font-mono bg-muted/60 px-1.5 py-0.5 rounded text-[11px]">
                            S/N: {w.serialNumber}
                          </span>
                        )}
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleProductExpansion(w.customerProductId)}
                      className="h-8 text-xs px-3 cursor-pointer font-medium self-start sm:self-auto"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5 mr-1.5" />
                          Hide Services ({totalHistoryCount})
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5 mr-1.5" />
                          Completed Services ({totalHistoryCount})
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Summary Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Warranty Start
                      </span>
                      <span className="text-xs font-semibold text-foreground">
                        {w.startDate && w.startDate !== "—"
                          ? formatDisplayDate(w.startDate)
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Warranty End
                      </span>
                      <span className="text-xs font-semibold text-foreground">
                        {w.endDate && w.endDate !== "—"
                          ? formatDisplayDate(w.endDate)
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Included Services
                      </span>
                      <span className="text-xs font-semibold font-mono text-foreground">
                        {w.totalServices}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Completed Services
                      </span>
                      <span className="text-xs font-semibold font-mono text-emerald-700 dark:text-emerald-400">
                        {completedCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Remaining
                      </span>
                      <span className="text-xs font-semibold font-mono text-foreground">
                        {remainingCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Next Service Date
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          nextServiceDate ? "text-primary" : "text-muted-foreground"
                        }`}
                      >
                        {nextServiceDate ? formatDisplayDate(nextServiceDate) : "No Next Date"}
                      </span>
                    </div>
                  </div>

                  {/* Collapsible Completed Services Section */}
                  {isExpanded && (
                    <div className="pt-2 border-t border-border/60 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Wrench className="h-4 w-4 text-primary" />
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Completed &amp; Submitted Services
                          </h5>
                          <Badge variant="outline" className="text-[11px] font-mono">
                            {totalHistoryCount} Records
                          </Badge>
                        </div>
                      </div>

                      {totalHistoryCount === 0 ? (
                        <div className="rounded-md border border-dashed p-5 text-center text-xs text-muted-foreground bg-muted/10">
                          No completed or submitted warranty service records yet.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {productHistoryRequests.map((req) => {
                            const serviceDate =
                              req.completedDate ||
                              req.scheduledDate ||
                              (req.createdDate ? new Date(req.createdDate).toISOString() : "");
                            const nextReqDate = req.nextServiceDate;
                            const notes = req.completionNotes || req.complaintRemarks;
                            return (
                              <div
                                key={req.serviceRequestId}
                                className="rounded-lg border border-border/70 bg-background p-3.5 space-y-2 shadow-2xs"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <span className="font-mono font-bold text-xs text-primary block">
                                      {req.requestNumber}
                                    </span>
                                    <span className="text-xs font-medium text-slate-800">
                                      {req.serviceCategory || req.serviceType || "Warranty Service"}
                                    </span>
                                  </div>
                                  <StatusBadge
                                    tone={
                                      req.approvalStatus === "approved" || req.status === "Completed"
                                        ? "success"
                                        : req.approvalStatus === "rejected"
                                        ? "destructive"
                                        : "warning"
                                    }
                                  >
                                    {req.approvalStatus || req.status}
                                  </StatusBadge>
                                </div>

                                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs pt-1.5 border-t border-border/40">
                                  <div>
                                    <span className="text-[11px] text-muted-foreground block">
                                      Service Date
                                    </span>
                                    <span className="font-medium text-foreground">
                                      {serviceDate ? formatDisplayDate(serviceDate) : "—"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[11px] text-muted-foreground block">
                                      Assigned Staff
                                    </span>
                                    <span className="font-medium text-foreground">
                                      {req.technicianName || "Unassigned"}
                                    </span>
                                  </div>
                                  {(() => {
                                    const rMeta = req as typeof req & { approvedBy?: string | null; approvedAt?: number | string | null };
                                    const approver = rMeta.approvedBy || req.closedBy;
                                    const rawTs = Number(rMeta.approvedAt ?? req.closureTimestamp);
                                    const ms = Number.isFinite(rawTs) && rawTs > 0 && rawTs < 1e11 ? rawTs * 1000 : rawTs;
                                    return (
                                      <>
                                        {approver && (
                                          <div>
                                            <span className="text-[11px] text-muted-foreground block">
                                              Approved By
                                            </span>
                                            <span className="font-medium text-foreground">
                                              {approver}
                                            </span>
                                          </div>
                                        )}
                                        {(rMeta.approvedAt || req.closureTimestamp) && (
                                          <div>
                                            <span className="text-[11px] text-muted-foreground block">
                                              Approval Date
                                            </span>
                                            <span className="font-medium text-foreground">
                                              {Number.isFinite(ms) ? formatDisplayDate(new Date(ms).toISOString()) : "—"}
                                            </span>
                                          </div>
                                        )}
                                      </>
                                    );
                                  })()}
                                  {nextReqDate && (
                                    <div className="col-span-2">
                                      <span className="text-[11px] text-muted-foreground block">
                                        Next Service Date Set
                                      </span>
                                      <span className="font-semibold text-primary">
                                        {formatDisplayDate(nextReqDate)}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {notes && (
                                  <div className="text-[11px] text-muted-foreground bg-muted/30 p-2 rounded italic">
                                    &quot;{notes}&quot;
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          {legacyCompletedServices.map((svc) => (
                            <div
                              key={svc.customerWarrantyServiceId}
                              className="rounded-lg border border-border/70 bg-background p-3.5 space-y-2 shadow-2xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-mono font-bold text-xs text-primary block">
                                    {svc.serviceNumber}
                                  </span>
                                  <span className="text-xs font-medium text-slate-800">
                                    {svc.serviceType || "Warranty Service"}
                                  </span>
                                </div>
                                <StatusBadge tone="success">Completed</StatusBadge>
                              </div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs pt-1.5 border-t border-border/40">
                                <div>
                                  <span className="text-[11px] text-muted-foreground block">
                                    Service Date
                                  </span>
                                  <span className="font-medium text-foreground">
                                    {formatDisplayDate(svc.completedDate || svc.scheduledDate)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[11px] text-muted-foreground block">
                                    Assigned Staff
                                  </span>
                                  <span className="font-medium text-foreground">
                                    {svc.technicianName || svc.completedBy || "—"}
                                  </span>
                                </div>
                              </div>
                              {svc.completionNotes && (
                                <div className="text-[11px] text-muted-foreground bg-muted/30 p-2 rounded italic">
                                  &quot;{svc.completionNotes}&quot;
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── MODAL 1: Assign Technician ── */}
      <Dialog
        open={assignModal.open}
        onOpenChange={(open) => !open && setAssignModal((prev) => ({ ...prev, open: false }))}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Assign Technician
            </DialogTitle>
            <DialogDescription>
              Assign a service engineer or technician for Service {assignModal.service?.serviceNumber} ({assignModal.service?.serviceType}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Select Technician *</Label>
              <Select
                value={assignModal.technicianId}
                onValueChange={(val) => {
                  const staff = staffOptions.find((s) => s.id === val);
                  setAssignModal((prev) => ({
                    ...prev,
                    technicianId: val,
                    technicianName: staff?.name || "",
                  }));
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select technician..." />
                </SelectTrigger>
                <SelectContent>
                  {staffOptions.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.name} {st.staffType ? `(${st.staffType})` : ""}
                    </SelectItem>
                  ))}
                  {staffOptions.length === 0 && (
                    <div className="p-2 text-xs text-muted-foreground text-center">
                      No staff members found.
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-md bg-muted/30 p-2.5 text-xs text-muted-foreground space-y-1">
              <div>Scheduled Date: <strong>{formatDisplayDate(assignModal.service?.scheduledDate)}</strong></div>
              <div>Coverage: <strong>Under Warranty (Free Service Visit)</strong></div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAssignModal((prev) => ({ ...prev, open: false }))}
              disabled={assignModal.submitting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAssignSubmit}
              disabled={assignModal.submitting}
              className="bg-primary hover:bg-primary/90 text-white cursor-pointer"
            >
              {assignModal.submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Confirm Assignment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL 2: Reschedule Service Date ── */}
      <Dialog
        open={rescheduleModal.open}
        onOpenChange={(open) => !open && setRescheduleModal((prev) => ({ ...prev, open: false }))}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-primary" />
              Reschedule Service Visit
            </DialogTitle>
            <DialogDescription>
              Update scheduled visit date for Service {rescheduleModal.service?.serviceNumber}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-xs font-semibold">New Scheduled Date *</Label>
              <Input
                type="date"
                value={rescheduleModal.scheduledDate}
                onChange={(e) => setRescheduleModal((prev) => ({ ...prev, scheduledDate: e.target.value }))}
                className="w-full"
              />
            </div>

            <div className="rounded-md bg-muted/30 p-2.5 text-xs text-muted-foreground space-y-1">
              <div>Original Date: <strong>{formatDisplayDate(rescheduleModal.service?.scheduledDate)}</strong></div>
              <div>Assigned Technician: <strong>{rescheduleModal.service?.technicianName || "Unassigned"}</strong></div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRescheduleModal((prev) => ({ ...prev, open: false }))}
              disabled={rescheduleModal.submitting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleRescheduleSubmit}
              disabled={rescheduleModal.submitting}
              className="bg-primary hover:bg-primary/90 text-white cursor-pointer"
            >
              {rescheduleModal.submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Save New Date
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL 3: Complete Warranty Service ── */}
      <Dialog
        open={completeModal.open}
        onOpenChange={(open) => !open && setCompleteModal((prev) => ({ ...prev, open: false }))}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Mark Service Completed
            </DialogTitle>
            <DialogDescription>
              Record completion for Service {completeModal.service?.serviceNumber} ({completeModal.service?.serviceType}).
              This will update the completed service count in the main warranty table.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Completion Date *</Label>
                <Input
                  type="date"
                  value={completeModal.completedDate}
                  onChange={(e) => setCompleteModal((prev) => ({ ...prev, completedDate: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Completed By (Technician)</Label>
                <Input
                  placeholder="Technician name..."
                  value={completeModal.completedBy}
                  onChange={(e) => setCompleteModal((prev) => ({ ...prev, completedBy: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Technician Remarks & Checklist Notes</Label>
              <Textarea
                placeholder="e.g. Filters cleaned, TDS checked (45 ppm), all fittings tested for leakage with zero issues."
                value={completeModal.completionNotes}
                onChange={(e) => setCompleteModal((prev) => ({ ...prev, completionNotes: e.target.value }))}
                rows={3}
              />
            </div>

            <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/30 p-2.5 text-xs text-emerald-800 dark:text-emerald-300 border border-emerald-200">
              Guaranteed under warranty: No service charge applies to the customer. Duplicate completion is prevented by backend safety locks.
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCompleteModal((prev) => ({ ...prev, open: false }))}
              disabled={completeModal.submitting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCompleteSubmit}
              disabled={completeModal.submitting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              {completeModal.submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Confirm & Mark Completed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL 4: Cancel Service ── */}
      <Dialog
        open={cancelModal.open}
        onOpenChange={(open) => !open && setCancelModal((prev) => ({ ...prev, open: false }))}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Cancel Service Visit
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel Service {cancelModal.service?.serviceNumber}?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Reason for Cancellation *</Label>
              <Textarea
                placeholder="e.g. Customer requested cancellation / Product relocated..."
                value={cancelModal.reason}
                onChange={(e) => setCancelModal((prev) => ({ ...prev, reason: e.target.value }))}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCancelModal((prev) => ({ ...prev, open: false }))}
              disabled={cancelModal.submitting}
            >
              Keep Service
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleCancelSubmit}
              disabled={cancelModal.submitting}
              className="cursor-pointer"
            >
              {cancelModal.submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Confirm Cancellation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL 5: View Service Inspection Details ── */}
      <Dialog
        open={viewServiceModal.open}
        onOpenChange={(open) => !open && setViewServiceModal((prev) => ({ ...prev, open: false }))}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-primary" />
              Service Visit Details: {viewServiceModal.service?.serviceNumber}
            </DialogTitle>
          </DialogHeader>

          {viewServiceModal.service && (
            <div className="space-y-3 py-2 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 bg-muted/20 rounded-md border">
                <div>
                  <span className="text-muted-foreground block">Service Number:</span>
                  <span className="font-mono font-bold">{viewServiceModal.service.serviceNumber}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Status:</span>
                  <StatusBadge tone={getStatusBadgeTone(viewServiceModal.service.status)}>
                    {viewServiceModal.service.status}
                  </StatusBadge>
                </div>
                <div>
                  <span className="text-muted-foreground block">Service Type:</span>
                  <span className="font-medium">{viewServiceModal.service.serviceType}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Coverage:</span>
                  <span className="font-medium">{viewServiceModal.service.coverage}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Scheduled Date:</span>
                  <span className="font-medium">{formatDisplayDate(viewServiceModal.service.scheduledDate)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Technician:</span>
                  <span className="font-medium">{viewServiceModal.service.technicianName || "Unassigned"}</span>
                </div>
                {viewServiceModal.service.completedDate && (
                  <div>
                    <span className="text-muted-foreground block">Completed Date:</span>
                    <span className="font-semibold text-emerald-700">
                      {formatDisplayDate(viewServiceModal.service.completedDate)}
                    </span>
                  </div>
                )}
                {viewServiceModal.service.completedBy && (
                  <div>
                    <span className="text-muted-foreground block">Completed By:</span>
                    <span className="font-medium">{viewServiceModal.service.completedBy}</span>
                  </div>
                )}
              </div>

              {viewServiceModal.service.completionNotes && (
                <div className="p-3 bg-muted/30 rounded-md border space-y-1">
                  <span className="font-semibold text-slate-800 block">Completion Notes:</span>
                  <p className="text-muted-foreground italic">&quot;{viewServiceModal.service.completionNotes}&quot;</p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewServiceModal((prev) => ({ ...prev, open: false }))}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

