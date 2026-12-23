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
import type { StaffOption } from "@/types/staff.types";
import { toast } from "sonner";

interface CustomerWarrantyTabProps {
  customerId: string;
  customerName: string;
}

export function CustomerWarrantyTab({ customerId, customerName }: CustomerWarrantyTabProps) {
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
    <div className="space-y-6">
      {/* ── SECTION 1: MAIN TABLE – Product Warranty Coverage ── */}
      <Card className="border-border/70 shadow-xs">
        <div className="p-4 border-b flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-muted/10">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck className="h-4.5 w-4.5 text-primary" />
              Product Warranty Coverage & Included Services
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              All purchased equipment warranties in one common table. Expand each row to manage its service visits.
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

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Warranty Period</th>
                <th className="px-4 py-3 font-semibold">Start Date</th>
                <th className="px-4 py-3 font-semibold">End Date</th>
                <th className="px-4 py-3 font-semibold text-center">Services</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-center w-24">Action</th>
              </tr>
            </thead>
            <tbody>
              {loadingWarranties ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                    Loading product warranties...
                  </td>
                </tr>
              ) : warranties.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-muted-foreground italic">
                    <ShieldCheck className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                    No purchased products or registered warranties found for {customerName}.
                  </td>
                </tr>
              ) : (
                warranties.map((w) => {
                  const isExpanded = expandedProductIds.has(w.customerProductId);
                  const isCompletedAll = w.totalServices > 0 && w.completedServices >= w.totalServices;

                  return (
                    <React.Fragment key={w.customerProductId}>
                      {/* Parent Product Row */}
                      <tr
                        onClick={() => toggleProductExpansion(w.customerProductId)}
                        className={`border-b transition-colors cursor-pointer select-none ${
                          isExpanded ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/20"
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 rounded-full hover:bg-muted"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleProductExpansion(w.customerProductId);
                              }}
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-primary" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                              )}
                            </Button>
                            <div>
                              <span className="font-semibold text-slate-900 block text-sm">
                                {w.productName}
                              </span>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                {w.sku && <span>SKU: {w.sku}</span>}
                                {w.serialNumber && (
                                  <span className="font-mono bg-muted/60 px-1 rounded text-[11px]">
                                    S/N: {w.serialNumber}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-medium text-slate-800">
                          {w.warrantyPeriod === "None" || w.warrantyPeriod === "0" ? "No Warranty" : w.warrantyPeriod}
                        </td>

                        <td className="px-4 py-3.5 text-slate-600">
                          {w.startDate && w.startDate !== "—" ? formatDisplayDate(w.startDate) : "—"}
                        </td>

                        <td className="px-4 py-3.5 text-slate-600">
                          {w.endDate && w.endDate !== "—" ? formatDisplayDate(w.endDate) : "—"}
                        </td>

                        {/* Services Completed / Total Metric: e.g. 1/4 or 2/6 */}
                        <td className="px-4 py-3.5 text-center">
                          {w.totalServices === 0 ? (
                            <span className="text-xs text-muted-foreground font-mono">0 Services</span>
                          ) : (
                            <div className="inline-flex flex-col items-center gap-1">
                              <span
                                className={`font-bold font-mono text-xs px-2.5 py-0.5 rounded-full border ${
                                  isCompletedAll
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : w.completedServices > 0
                                    ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300"
                                    : "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                              >
                                {w.servicesRatio}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {w.completedServices} of {w.totalServices} done
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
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
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleProductExpansion(w.customerProductId);
                            }}
                            className="h-7 text-xs px-2.5 cursor-pointer font-medium"
                          >
                            {isExpanded ? "Collapse" : "View Services"}
                          </Button>
                        </td>
                      </tr>

                      {/* ── INLINE EXPANDED SUB-ROW: Included Services Cards ── */}
                      {isExpanded && (
                        <tr className="border-b bg-muted/15">
                          <td colSpan={7} className="p-4 sm:p-5">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Wrench className="h-4 w-4 text-primary" />
                                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                                    Included Warranty Service Schedule for &quot;{w.productName}&quot;
                                  </h4>
                                  <Badge variant="outline" className="text-[11px] font-mono">
                                    {w.services.length} Total Visits
                                  </Badge>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  Coverage: Under Standard Warranty (Free Service)
                                </span>
                              </div>

                              {w.services.length === 0 ? (
                                <div className="rounded-md border border-dashed p-6 text-center text-xs text-muted-foreground bg-background">
                                  {w.status === "No Warranty" || w.warrantyPeriod === "No Warranty"
                                    ? "No warranty coverage for this product (0 services included)."
                                    : "No scheduled service visits generated for this warranty timeline."}
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {w.services.map((service) => {
                                    const isDone = service.status === "Completed";
                                    const isCancelled = service.status === "Cancelled";

                                    return (
                                      <div
                                        key={service.customerWarrantyServiceId}
                                        className={`rounded-lg border p-3.5 bg-background shadow-2xs space-y-2.5 transition-all ${
                                          isDone
                                            ? "border-emerald-300/80 bg-emerald-50/20 dark:bg-emerald-950/10"
                                            : isCancelled
                                            ? "border-slate-300 opacity-60"
                                            : "border-border/80 hover:border-primary/40"
                                        }`}
                                      >
                                        {/* Card Header */}
                                        <div className="flex items-start justify-between gap-2">
                                          <div>
                                            <span className="font-mono font-bold text-xs text-primary block">
                                              Service ID: {service.serviceNumber}
                                            </span>
                                            <span className="font-medium text-xs text-slate-800 block">
                                              {service.serviceType}
                                            </span>
                                          </div>
                                          <StatusBadge tone={getStatusBadgeTone(service.status)}>
                                            {service.status}
                                          </StatusBadge>
                                        </div>

                                        {/* Service Details Grid */}
                                        <div className="text-xs space-y-1.5 pt-1 border-t border-border/40 text-slate-600">
                                          <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground flex items-center gap-1">
                                              <ShieldCheck className="h-3 w-3 text-muted-foreground" /> Coverage:
                                            </span>
                                            <span className="font-medium text-foreground">
                                              {service.coverage}
                                            </span>
                                          </div>

                                          <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground flex items-center gap-1">
                                              <Calendar className="h-3 w-3 text-muted-foreground" /> Scheduled Date:
                                            </span>
                                            <span className="font-medium text-foreground">
                                              {formatDisplayDate(service.scheduledDate)}
                                            </span>
                                          </div>

                                          <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground flex items-center gap-1">
                                              <User className="h-3 w-3 text-muted-foreground" /> Technician:
                                            </span>
                                            <span
                                              className={`font-medium ${
                                                service.technicianName
                                                  ? "text-foreground"
                                                  : "text-amber-600 font-semibold italic"
                                              }`}
                                            >
                                              {service.technicianName || "Unassigned"}
                                            </span>
                                          </div>

                                          {/* Completed specifics */}
                                          {isDone && (
                                            <>
                                              {service.invoiceNumber && (
                                                <div className="flex justify-between items-center">
                                                  <span className="text-muted-foreground">Invoice:</span>
                                                  <Badge variant="outline" className="text-[10px] font-mono">
                                                    {service.invoiceNumber}
                                                  </Badge>
                                                </div>
                                              )}
                                              <div className="flex justify-between items-center pt-1 border-t border-emerald-200/50">
                                                <span className="text-emerald-700 font-medium flex items-center gap-1">
                                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Completed Date:
                                                </span>
                                                <span className="font-semibold text-emerald-800">
                                                  {formatDisplayDate(service.completedDate)}
                                                </span>
                                              </div>
                                              {service.completedBy && (
                                                <div className="flex justify-between items-center">
                                                  <span className="text-emerald-700 font-medium">Completed By:</span>
                                                  <span className="font-medium text-emerald-900">
                                                    {service.completedBy}
                                                  </span>
                                                </div>
                                              )}
                                              {service.completionNotes && (
                                                <div className="pt-1 text-[11px] text-muted-foreground italic bg-muted/30 p-1.5 rounded">
                                                  &quot;{service.completionNotes}&quot;
                                                </div>
                                              )}
                                            </>
                                          )}

                                          {/* Cancellation Reason */}
                                          {isCancelled && service.cancellationReason && (
                                            <div className="pt-1 text-[11px] text-destructive bg-destructive/10 p-1.5 rounded">
                                              Cancelled: {service.cancellationReason}
                                            </div>
                                          )}
                                        </div>

                                        {/* Card Action Controls */}
                                        {!isDone && !isCancelled && (
                                          <div className="pt-2 border-t border-border/50 flex flex-wrap items-center gap-1.5">
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() => openAssignModal(service)}
                                              className="h-6.5 text-[11px] px-2 cursor-pointer font-medium"
                                            >
                                              <User className="h-3 w-3 mr-1" />
                                              {service.technicianId ? "Reassign" : "Assign Tech"}
                                            </Button>

                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() => openRescheduleModal(service)}
                                              className="h-6.5 text-[11px] px-2 cursor-pointer font-medium"
                                            >
                                              <CalendarClock className="h-3 w-3 mr-1" />
                                              Reschedule
                                            </Button>

                                            <Button
                                              variant="default"
                                              size="sm"
                                              onClick={() => openCompleteModal(service)}
                                              className="h-6.5 text-[11px] px-2 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer font-medium ml-auto"
                                            >
                                              <Check className="h-3 w-3 mr-1" />
                                              Complete
                                            </Button>

                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => openCancelModal(service)}
                                              className="h-6.5 text-[11px] px-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                                              title="Cancel Service"
                                            >
                                              <X className="h-3 w-3" />
                                            </Button>
                                          </div>
                                        )}

                                        {isDone && (
                                          <div className="pt-1 text-center">
                                            <span className="text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1">
                                              <CheckCircle2 className="h-3.5 w-3.5" /> Service Fulfilled Under Warranty
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── SECTION 2: Warranty Service History Table ── */}
      <Card className="border-border/70 shadow-xs">
        <div className="p-4 border-b flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-muted/10">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <History className="h-4.5 w-4.5 text-primary" />
              Warranty Service History & Inspection Log
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Consolidated audit history of all scheduled, completed, and rescheduled service visits across equipment.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-end">
            <div className="relative w-full sm:w-48">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={historySearchQuery}
                onChange={(e) => setHistorySearchQuery(e.target.value)}
                placeholder="Search history..."
                className="h-8 pl-8 text-xs rounded-md"
              />
            </div>
            <Select value={historyStatusFilter} onValueChange={setHistoryStatusFilter}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                <SelectItem value="Upcoming">Upcoming</SelectItem>
                <SelectItem value="Assigned">Assigned</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadHistory()}
              disabled={loadingHistory}
              className="h-8 text-xs cursor-pointer flex items-center gap-1.5"
            >
              <RotateCw className={`h-3 w-3 ${loadingHistory ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b bg-muted/40 uppercase text-[10px] text-muted-foreground font-semibold tracking-wider">
                <th className="px-4 py-3">Service #</th>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Service Type</th>
                <th className="px-4 py-3">Scheduled Date</th>
                <th className="px-4 py-3">Completion Date</th>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loadingHistory ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-1 text-primary" />
                    Loading warranty service history...
                  </td>
                </tr>
              ) : historyItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground italic">
                    <History className="h-6 w-6 mx-auto mb-1 text-muted-foreground/40" />
                    No warranty service history records found.
                  </td>
                </tr>
              ) : (
                historyItems.map((h) => {
                  const displaySched = h.scheduledDate ? formatDisplayDate(h.scheduledDate) : "—";
                  const displayDone = h.completedDate ? formatDisplayDate(h.completedDate) : "—";
                  const tech = h.technicianName || h.technician || "Unassigned";

                  return (
                    <tr key={h.customerWarrantyServiceId} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-primary">
                        {h.serviceNumber}
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {h.productName}
                        {h.serialNumber && (
                          <span className="text-[10px] text-muted-foreground block font-mono">
                            S/N: {h.serialNumber}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{h.serviceType}</td>
                      <td className="px-4 py-3 text-muted-foreground font-mono">{displaySched}</td>
                      <td className="px-4 py-3 font-mono font-medium text-emerald-600 dark:text-emerald-400">
                        {displayDone}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-foreground">{tech}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={getStatusBadgeTone(h.status)}>
                          {h.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground max-w-xs truncate italic">
                        {h.completionNotes || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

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

