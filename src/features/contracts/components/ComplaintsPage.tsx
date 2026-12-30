import { AppShell } from "@/components/app-shell";
import { hasPermission } from "@/lib/permissions";
import { useRouterState } from "@tanstack/react-router";
import { PaginationBar, StatCard, StatusBadge, Field, type StatusTone } from "@/components/data-primitives";
import { FilterToggleButton, FilterExpandablePanel, FilterField, ActiveFilterChips, type ActiveFilterChipItem } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RaiseComplaintDrawer, type ComplaintData } from "./RaiseComplaintDrawer";
import { complaintService } from "../services/complaint.service";
import type { ComplaintItem, ComplaintPriority, ComplaintStatus } from "@/types/complaint.types";
import { staffService } from "@/features/staff/services/staff.service";
import type { StaffOption } from "@/types/staff.types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquareWarning, AlertOctagon, CheckCircle, CheckCircle2, AlertTriangle, Timer, Plus, Clock, Users, User, ArrowUpRight, Search, Loader2, Calendar, Receipt } from "lucide-react";
import { ServiceCompletionClosureModal } from "@/features/services/components/ServiceCompletionClosureModal";
import { CompletedServiceDetailsModal } from "@/features/services/components/CompletedServiceDetailsModal";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { UnifiedInvoice } from "@/types/invoice.types";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";

export type { ComplaintItem };

function pTone(p: string): StatusTone {
  return p === "Critical" ? "destructive" : p === "High" ? "warning" : "info";
}
function sTone(s: string): StatusTone {
  return s === "Resolved"
    ? "success"
    : s === "In Progress"
      ? "info"
      : s === "Open"
        ? "warning"
        : "primary";
}

export function formatAvgResolution(
  overview: { avgResolutionHours: number } | null,
  isLoading: boolean
): string {
  if (isLoading && !overview) return "…";
  if (!overview) return "—";
  return `${overview.avgResolutionHours} hrs`;
}

export function ComplaintsPage() {
  const [complaintsList, setComplaintsList] = useState<ComplaintItem[]>([]);
  const [overview, setOverview] = useState<{
    open: number;
    critical: number;
    resolvedMtd: number;
    avgResolutionHours: number;
  } | null>(null);
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(true);
  const [complaintsError, setComplaintsError] = useState<string | null>(null);

  // Load complaints from backend PostgreSQL API
  const fetchComplaints = useCallback(async () => {
    setIsLoadingComplaints(true);
    setComplaintsError(null);
    try {
      const [liveItems, ov] = await Promise.all([
        complaintService.list(),
        complaintService.getOverview().catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("[ComplaintsPage] Failed to load complaints overview:", msg);
          return null;
        }),
      ]);
      setComplaintsList(liveItems);
      if (ov) setOverview(ov);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[ComplaintsPage] Failed to load live complaints:", msg);
      setComplaintsError(msg);
    } finally {
      setIsLoadingComplaints(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [q, setQ] = useState(() =>
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("search") ?? "" : "",
  );
  useEffect(() => {
    const s = new URLSearchParams(routerSearchStr).get("search");
    if (s !== null) setQ(s);
  }, [routerSearchStr]);
  const [statusSelectFilter, setStatusSelectFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount = statusSelectFilter !== "all" ? 1 : 0;

  const handleResetFilters = () => setStatusSelectFilter("all");

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    if (statusSelectFilter === "all") return [];
    return [
      {
        id: "statusSelectFilter",
        label: "Status",
        value: statusSelectFilter,
        onRemove: handleResetFilters,
      },
    ];
  }, [statusSelectFilter]);

  // Drawer / Dialog states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingComplaintDrawer, setEditingComplaintDrawer] = useState<ComplaintItem | null>(null);
  const [statusReasonTarget, setStatusReasonTarget] = useState<"Resolved" | "Cancelled" | null>(null);
  const [statusReasonText, setStatusReasonText] = useState("");
  const [assigningComplaint, setAssigningComplaint] = useState<ComplaintItem | null>(null);
  const [selectedAgent, setSelectedAgent] = useState("");
  const [assignScheduledDate, setAssignScheduledDate] = useState("");
  const [assignTimeSlot, setAssignTimeSlot] = useState("");
  const [detailComplaint, setDetailComplaint] = useState<ComplaintItem | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Office closure modal states
  const [closureModalRequest, setClosureModalRequest] = useState<CustomerServiceRequest | null>(null);
  const [linkedServiceRequest, setLinkedServiceRequest] = useState<CustomerServiceRequest | null>(null);
  const [linkedServiceInvoice, setLinkedServiceInvoice] = useState<UnifiedInvoice | null>(null);
  const [isLinkedInvoiceModalOpen, setIsLinkedInvoiceModalOpen] = useState(false);

  useEffect(() => {
    const srId = detailComplaint?.serviceRequestId;
    if (!detailComplaint || !srId || detailComplaint.status !== "Resolved") {
      setLinkedServiceRequest(null);
      setLinkedServiceInvoice(null);
      return;
    }
    let cancelled = false;
    customerServiceRequestService
      .getById(srId)
      .then(async (req) => {
        if (cancelled || !req) return;
        setLinkedServiceRequest(req);
        const inv = await unifiedInvoiceService.findByServiceRequest(
          req.serviceRequestId,
          req.customerId,
          req.invoiceId
        );
        if (!cancelled) setLinkedServiceInvoice(inv);
      })
      .catch(() => {
        if (!cancelled) {
          setLinkedServiceRequest(null);
          setLinkedServiceInvoice(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [detailComplaint?.id, detailComplaint?.status, detailComplaint?.serviceRequestId]);
  const [isClosureModalOpen, setIsClosureModalOpen] = useState(false);
  const [isLoadingClosureRequest, setIsLoadingClosureRequest] = useState(false);

  const handleOpenClosureForComplaint = async (c: ComplaintItem) => {
    if (!c.serviceRequestId) {
      toast.error(
        "This complaint does not have a linked Service Request. Please assign an agent or schedule a service visit before completing office closure."
      );
      return;
    }

    setIsLoadingClosureRequest(true);
    try {
      const req = await customerServiceRequestService.getById(c.serviceRequestId);
      if (!req) {
        toast.error(
          "Linked Service Request record was not found on the server. Please refresh and try again."
        );
        return;
      }
      setClosureModalRequest(req);
      setIsClosureModalOpen(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to load linked service request: " + msg);
    } finally {
      setIsLoadingClosureRequest(false);
    }
  };

  const handleClosureSuccess = async () => {
    toast.success("Service call completed and Complaint ticket resolved successfully!");
    setIsClosureModalOpen(false);
    setClosureModalRequest(null);
    if (detailComplaint) {
      const compKey = detailComplaint.complaintId || detailComplaint.id;
      try {
        await complaintService.update(compKey, {
          status: "Resolved",
          remarks: "Resolved via Service Office Closure Flow",
        });
      } catch {}
      setDetailComplaint(null);
    }
    fetchComplaints();
  };

  const handleOpenAssignDialog = (c: ComplaintItem) => {
    setAssigningComplaint(c);
    setSelectedAgent(c.assignee && c.assignee !== "Unassigned" ? c.assignee : "");
    setAssignScheduledDate(c.scheduledDate || "");
    setAssignTimeSlot(c.timeSlot || "");
  };

  // Staff / Agent options loaded from live API
  const [agents, setAgents] = useState<StaffOption[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadAgents() {
      try {
        const fieldAgents = await staffService.getFieldAgents();
        if (isMounted && Array.isArray(fieldAgents)) {
          setAgents(fieldAgents);
        }
      } catch (err) {
        console.warn("Failed to load field agents list for complaints:", err);
      }
    }
    loadAgents();
    return () => {
      isMounted = false;
    };
  }, []);

  // Edit Fields
  const [editSubject, setEditSubject] = useState("");
  const [editCustomer, setEditCustomer] = useState("");
  const [editPriority, setEditPriority] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editRemarks, setEditRemarks] = useState("");
  const [editScheduledDate, setEditScheduledDate] = useState("");
  const [editTimeSlot, setEditTimeSlot] = useState("");

  // Search filtered rows
  const rows = useMemo(() => {
    return complaintsList.filter((c) => {
      if (!c) return false;
      if (statusSelectFilter !== "all" && c.status !== statusSelectFilter) {
        return false;
      }
      const term = q.trim().toLowerCase();
      return (
        !term ||
        c.id.toLowerCase().includes(term) ||
        c.customer.toLowerCase().includes(term) ||
        (c.customerPhone && c.customerPhone.toLowerCase().includes(term)) ||
        c.subject.toLowerCase().includes(term) ||
        (c.assignee && c.assignee.toLowerCase().includes(term))
      );
    });
  }, [complaintsList, q, statusSelectFilter]);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setCurrentPage(1);
  }, [rows.length, q, statusSelectFilter]);

  const paginatedRows = useMemo(() => {
    const totalPages = Math.ceil(rows.length / pageSize) || 1;
    const activePage = Math.min(currentPage, totalPages);
    const start = (activePage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, currentPage, pageSize]);

  // Dynamic status counters
  const stats = useMemo(() => {
    return {
      open: complaintsList.filter(c => c.status !== "Resolved" && c.status !== "Cancelled").length,
      critical: complaintsList.filter(c => c.priority === "Critical" && c.status !== "Resolved" && c.status !== "Cancelled").length,
      resolved: complaintsList.filter(c => c.status === "Resolved").length,
    };
  }, [complaintsList]);

  // Raise Complaint Save (persisted to PostgreSQL backend API)
  const handleCreateComplaint = async (complaintData: ComplaintData) => {
    try {
      const created = await complaintService.create({
        customerType: complaintData.customerType || "Existing",
        customerId: complaintData.customerId,
        customerProductId: complaintData.customerProductId || null,
        customerName: complaintData.customer,
        customerPhone: complaintData.customerPhone || "",
        customerAddress: complaintData.customerAddress,
        subject: complaintData.subject,
        priority: (complaintData.priority as ComplaintPriority) || "Medium",
        remarks: complaintData.description || complaintData.remarks || "",
        assignedAgentId: complaintData.assigneeId,
        assignedAgentName: complaintData.assignee === "Unassigned" ? "" : complaintData.assignee,
        scheduledDate: complaintData.scheduledDate,
        timeSlot: complaintData.timeSlot,
      });
      setComplaintsList((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
      void complaintService
        .getOverview()
        .then((ov) => {
          if (ov) setOverview(ov);
        })
        .catch(() => {});
      toast.success(
        `Complaint ticket ${created.id} raised successfully!${
          created.serviceRequestNumber ? ` (Linked SR: ${created.serviceRequestNumber})` : ""
        }`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to persist complaint ticket: ${msg}`);
      throw err;
    }
  };

  // Open Details Modal
  const handleOpenDetails = (c: ComplaintItem) => {
    setDetailComplaint(c);
    setEditSubject(c.subject || "");
    setEditCustomer(c.customer || "");
    setEditPriority(c.priority || "Medium");
    setEditCategory(c.category || "Customer Complaint");
    setEditDescription(c.description || "");
    setEditAssignee(c.assignee || "Unassigned");
    setEditStatus(c.status || "Open");
    setEditRemarks(c.remarks || "");
    setEditScheduledDate(c.scheduledDate || "");
    setEditTimeSlot(c.timeSlot || "");
    setIsEditing(false);
  };

  // Action loading states to prevent duplicate clicks and state mutations
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const isOperationPending =
    isSavingAssignment || isSavingDetails || isResolving || isDeleting || isUpdatingStatus;

  // Save Assignment Dialog (persisted to backend API)
  const handleSaveAssignment = async () => {
    if (isSavingAssignment) return;
    if (!assigningComplaint || !selectedAgent) return;

    const todayStr = new Date().toISOString().split("T")[0];
    if (assignScheduledDate && assignScheduledDate < todayStr) {
      toast.error("Scheduled visit date cannot be earlier than today.");
      return;
    }
    if ((assignScheduledDate && !assignTimeSlot) || (!assignScheduledDate && assignTimeSlot)) {
      toast.error("Please provide both scheduled date and time slot together.");
      return;
    }

    const selectedAgentObj = agents.find(
      (a) => a.id === selectedAgent || a.name === selectedAgent
    );
    const techId = selectedAgentObj?.id;
    const techName = selectedAgentObj?.name || selectedAgent;
    const compKey = assigningComplaint.complaintId || assigningComplaint.id;
    const displayTicketNumber = assigningComplaint.complaintNumber || assigningComplaint.id;

    if (!compKey) {
      toast.error("Complaint identifier is missing. Please refresh the ticket.");
      return;
    }

    setIsSavingAssignment(true);
    try {
      const updatedComp = await complaintService.assignAgent(
        compKey,
        techId || "",
        techName,
        assignScheduledDate || undefined,
        assignTimeSlot || undefined
      );

      setComplaintsList((prev) =>
        prev.map((c) => ((c.complaintId || c.id) === compKey ? updatedComp : c))
      );
      if (detailComplaint && (detailComplaint.complaintId === compKey || detailComplaint.id === compKey)) {
        setDetailComplaint(updatedComp);
        setEditAssignee(updatedComp.assignee);
        setEditStatus(updatedComp.status);
        setEditScheduledDate(updatedComp.scheduledDate || "");
        setEditTimeSlot(updatedComp.timeSlot || "");
      }
      setAssigningComplaint(null);
      setSelectedAgent("");
      setAssignScheduledDate("");
      setAssignTimeSlot("");
      toast.success(
        `Complaint ${displayTicketNumber} assigned to ${techName}${
          updatedComp.serviceRequestNumber ? ` (Linked to ${updatedComp.serviceRequestNumber})` : ""
        }.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to persist technician assignment: ${msg}`);
    } finally {
      setIsSavingAssignment(false);
    }
  };

  // Save Details Edits (persisted to backend API)
  const handleSaveDetailsEdits = async () => {
    if (isSavingDetails) return;
    if (!detailComplaint) return;

    const todayStr = new Date().toISOString().split("T")[0];
    if (editScheduledDate && editScheduledDate < todayStr) {
      toast.error("Scheduled visit date cannot be earlier than today.");
      return;
    }
    if ((editScheduledDate && !editTimeSlot) || (!editScheduledDate && editTimeSlot)) {
      toast.error("Please provide both scheduled date and time slot together.");
      return;
    }

    const compKey = detailComplaint.complaintId || detailComplaint.id;
    const displayTicketNumber = detailComplaint.complaintNumber || detailComplaint.id;

    if (!compKey) {
      toast.error("Complaint identifier is missing. Please refresh the ticket.");
      return;
    }

    setIsSavingDetails(true);
    try {
      const selectedAgentObj = agents.find((a) => a.name === editAssignee);
      const updatedComp = await complaintService.update(compKey, {
        subject: editSubject,
        priority: (editPriority as ComplaintPriority) || undefined,
        remarks: editRemarks || editDescription,
        assignedAgentName: editAssignee === "Unassigned" ? "" : editAssignee,
        assignedAgentId: selectedAgentObj?.id || null,
        scheduledDate: editScheduledDate || null,
        timeSlot: editTimeSlot || null,
        status: (editStatus as ComplaintStatus) || undefined,
        customerName: editCustomer,
      });

      setComplaintsList((prev) =>
        prev.map((c) => ((c.complaintId || c.id) === compKey ? updatedComp : c))
      );
      setDetailComplaint(updatedComp);
      setIsEditing(false);
      toast.success(`Complaint ${displayTicketNumber} details saved.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to save complaint details: ${msg}`);
    } finally {
      setIsSavingDetails(false);
    }
  };

  // Quick Resolve status update (persisted to backend API)
  const handleQuickResolve = async () => {
    if (isResolving) return;
    if (!detailComplaint) return;
    const compKey = detailComplaint.complaintId || detailComplaint.id;
    setIsResolving(true);
    try {
      const updatedComp = await complaintService.update(compKey, {
        status: "Resolved",
        remarks: editRemarks || detailComplaint.remarks,
        logNote: "Marked as Resolved",
      });

      setComplaintsList((prev) =>
        prev.map((c) => ((c.complaintId || c.id) === compKey ? updatedComp : c))
      );
      setDetailComplaint(updatedComp);
      setEditStatus("Resolved");
      toast.success(`Complaint ${detailComplaint.complaintNumber || detailComplaint.id} marked as Resolved!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to update status on server: ${msg}`);
    } finally {
      setIsResolving(false);
    }
  };

  // Delete Complaint (persisted to backend API)
  const handleDeleteComplaint = async () => {
    if (isDeleting) return;
    if (!detailComplaint) return;
    const compKey = detailComplaint.complaintId || detailComplaint.id;
    setIsDeleting(true);
    try {
      await complaintService.delete(compKey);
      setComplaintsList((prev) => prev.filter((c) => (c.complaintId || c.id) !== compKey));
      setDetailComplaint(null);
      toast.success(`Complaint ${detailComplaint.complaintNumber || detailComplaint.id} deleted successfully.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to delete complaint on server: ${msg}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell
      title="Complaints"
      actions={
        <Button size="sm" onClick={() => setIsAddOpen(true)} className="cursor-pointer font-bold bg-primary text-white hover:bg-primary/95">
          <Plus className="h-4 w-4 mr-1.5" />
          New Complaint
        </Button>
      }
    >
      {/* Raise Complaint Drawer */}
      <RaiseComplaintDrawer
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onSubmitComplaint={handleCreateComplaint}
      />

      {/* Edit & Re-assign Complaint Side-Drawer */}
      <RaiseComplaintDrawer
        open={Boolean(editingComplaintDrawer)}
        onOpenChange={(v) => {
          if (!v) setEditingComplaintDrawer(null);
        }}
        mode="edit"
        initialComplaint={editingComplaintDrawer}
        onSubmitComplaint={handleCreateComplaint}
        onUpdateComplaint={async (compKey, payload) => {
          try {
            const updatedComp = await complaintService.update(compKey, payload);
            setComplaintsList((prev) =>
              prev.map((c) => ((c.complaintId || c.id) === compKey ? updatedComp : c))
            );
            setDetailComplaint((prev) =>
              prev && (prev.complaintId || prev.id) === compKey ? updatedComp : prev
            );
            setEditStatus(updatedComp.status);
            toast.success("Complaint details updated successfully.");
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            toast.error(`Failed to update complaint: ${msg}`);
            throw err;
          }
        }}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Open Complaints" value={String(overview?.open ?? stats.open)} icon={MessageSquareWarning} tone="warning" />
        <StatCard label="Critical" value={String(overview?.critical ?? stats.critical)} hint="Escalated" icon={AlertOctagon} tone="destructive" />
        <StatCard label="Resolved (MTD)" value={String(overview?.resolvedMtd ?? stats.resolved)} icon={CheckCircle} tone="success" />
        <StatCard
          label="Avg Resolution"
          value={formatAvgResolution(overview, isLoadingComplaints)}
          hint="Target 6 hrs"
          icon={Timer}
          tone="info"
        />
      </div>

      {/* Status Tabs */}
      {(() => {
        const counts = {
          all: complaintsList.length,
          Open: complaintsList.filter((c) => c?.status === "Open").length,
          Assigned: complaintsList.filter((c) => c?.status === "Assigned").length,
          Resolved: complaintsList.filter((c) => c?.status === "Resolved").length,
          Cancelled: complaintsList.filter((c) => c?.status === "Cancelled").length,
        };
        const tabs: Array<{ value: string; label: string; count: number; badgeClass?: string }> = [
          { value: "all", label: "All", count: counts.all },
          { value: "Open", label: "Open", count: counts.Open, badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
          { value: "Assigned", label: "Assigned", count: counts.Assigned, badgeClass: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300" },
          { value: "Resolved", label: "Resolved", count: counts.Resolved, badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" },
          { value: "Cancelled", label: "Cancelled", count: counts.Cancelled, badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300" },
        ];
        return (
          <div className="mt-4">
            <Tabs value={statusSelectFilter} onValueChange={setStatusSelectFilter}>
              <TabsList className="h-auto flex-wrap">
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 text-xs cursor-pointer">
                    {tab.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                        tab.badgeClass || "bg-background/80 text-foreground",
                      )}
                    >
                      {tab.count}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        );
      })()}

      {/* Search and Expandable Filter Controls */}
      <div className="mt-3 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search complaints, customer or agent…"
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={handleResetFilters}
          cols={1}
        >
          <FilterField label="Status">
            <Select value={statusSelectFilter} onValueChange={setStatusSelectFilter}>
              <SelectTrigger className="w-full h-9 bg-background">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Open">Open</SelectItem>
                <SelectItem value="Assigned">Assigned</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Resolved">Resolved</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      <div className="mt-4 space-y-2.5 font-sans">
        {paginatedRows.map((c) => (
          <Card
            key={c.id}
            className="group border-border/70 shadow-[var(--shadow-elegant)] transition-all hover:border-primary/30"
          >
            <CardContent className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 p-3.5 sm:p-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 min-w-0 flex-1">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="font-mono text-xs text-primary font-bold">{c.id}</span>
                    <StatusBadge tone={pTone(c.priority)}>{c.priority}</StatusBadge>
                    {c.customerType === "Guest" ? (
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs">
                        Guest Customer
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs">
                        Existing
                      </Badge>
                    )}
                    {c.productCategoryName && (
                      <Badge
                        variant="outline"
                        className="bg-primary/10 text-primary border-primary/30 text-[10px] font-semibold px-1.5 py-0 shadow-2xs"
                      >
                        {c.productCategoryName}
                      </Badge>
                    )}
                    {c.serviceRequestNumber && (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300 font-mono text-[10px] font-bold px-1.5 py-0 shadow-2xs">
                        Linked SR: {c.serviceRequestNumber}
                      </Badge>
                    )}
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium bg-muted/40 px-2 py-0.5 rounded-full border border-border/60 whitespace-nowrap">
                      <Clock className="h-3 w-3 text-muted-foreground/80 shrink-0" />
                      <span>Created: {c.raised || c.createdDate}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 font-medium text-sm sm:text-base leading-snug break-words">{c.subject}</div>
                  <div className="mt-1 text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3 text-muted-foreground shrink-0" />
                      <strong>{c.customer}</strong> {c.customerPhone ? `(${c.customerPhone})` : ""}
                    </span>
                    <span className="hidden sm:inline">·</span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3 text-muted-foreground shrink-0" />
                      Assigned to <strong className="text-foreground">{c.assignee}</strong>
                    </span>
                    {c.scheduledDate && (
                      <>
                        <span className="hidden sm:inline">·</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
                          Visit: <strong className="text-foreground">{c.scheduledDate} {c.timeSlot ? `(${c.timeSlot})` : ""}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="shrink-0 self-center">
                  <StatusBadge tone={sTone(c.status)}>{c.status}</StatusBadge>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 w-full md:w-auto pt-2 border-t border-border/50 md:pt-0 md:border-t-0 shrink-0 self-center">
                <Button size="sm" onClick={() => handleOpenDetails(c)} className="cursor-pointer h-8 text-xs font-bold bg-primary text-white flex-1 sm:flex-initial">Open</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {isLoadingComplaints && (
          <div className="p-12 text-center text-muted-foreground border rounded-xl bg-card text-xs flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span>Loading complaints from server...</span>
          </div>
        )}
        {!isLoadingComplaints && complaintsError && (
          <div className="p-8 text-center border rounded-xl bg-destructive/5 border-destructive/20 text-xs flex flex-col items-center justify-center gap-3">
            <AlertTriangle className="h-6 w-6 text-destructive" />
            <div className="space-y-1">
              <div className="font-bold text-destructive">Failed to load complaints from backend</div>
              <div className="text-muted-foreground">{complaintsError}</div>
            </div>
            <Button size="sm" variant="outline" onClick={fetchComplaints} className="cursor-pointer text-xs font-bold gap-1.5">
              Retry
            </Button>
          </div>
        )}
        {!isLoadingComplaints && !complaintsError && rows.length === 0 && (
          <div className="p-10 text-center text-muted-foreground border rounded-xl bg-card italic text-xs">
            No complaints matching the search query are currently raised.
          </div>
        )}
      </div>

      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
        <PaginationBar
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={rows.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </Card>

      {/* Assign Agent Dialog Modal */}
      <Dialog
        open={!!assigningComplaint}
        onOpenChange={(v) => {
          if (!v) {
            setAssigningComplaint(null);
            setSelectedAgent("");
            setAssignScheduledDate("");
            setAssignTimeSlot("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-black text-sm text-foreground">Assign Dispatch Agent</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Select a field engineer or service coordinator to assign to {assigningComplaint?.id}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5 py-2">
            {/* 1. Agent Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/80">
                Select Technician / Agent <span className="text-destructive">*</span>
              </label>
              <Select value={selectedAgent || undefined} onValueChange={setSelectedAgent}>
                <SelectTrigger className="w-full bg-background h-9 text-xs">
                  <SelectValue placeholder="Select Technician / Agent" />
                </SelectTrigger>
                <SelectContent>
                  {agents.map((agent) => (
                    <SelectItem key={agent.id} value={agent.name}>
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span>{agent.name}</span>
                        {agent.code && (
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {agent.code}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 2. Scheduled Date */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/80">
                Scheduled Date
              </label>
              <Input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={assignScheduledDate}
                onChange={(e) => setAssignScheduledDate(e.target.value)}
                className="h-9 text-xs bg-background"
              />
            </div>

            {/* 3. Time Slot */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/80">
                Time Slot
              </label>
              <Select value={assignTimeSlot || undefined} onValueChange={setAssignTimeSlot}>
                <SelectTrigger className="w-full bg-background h-9 text-xs">
                  <SelectValue placeholder="Select Time Slot" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                  <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                  <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAssigningComplaint(null);
                  setSelectedAgent("");
                  setAssignScheduledDate("");
                  setAssignTimeSlot("");
                }}
                className="cursor-pointer h-8.5 font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveAssignment}
                disabled={!selectedAgent || isSavingAssignment}
                className="cursor-pointer h-8.5 font-bold text-xs bg-primary text-white gap-1.5 disabled:opacity-60"
              >
                {isSavingAssignment ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Assigning...</span>
                  </>
                ) : (
                  "Confirm"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Complaint Details View Dialog Modal */}
      <Dialog open={!!detailComplaint} onOpenChange={(v) => !v && setDetailComplaint(null)}>
        <DialogContent className="sm:max-w-3xl bg-card border-border overflow-y-auto max-h-[88dvh] sm:max-h-[90dvh]">
          <DialogHeader className="pb-3 border-b">
            <div className="flex flex-wrap justify-between items-center gap-2 pr-6">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="font-black text-base text-foreground flex items-center gap-1.5">
                  <MessageSquareWarning className="h-5 w-5 text-primary shrink-0" />
                  Complaint Details
                </DialogTitle>
                {detailComplaint && (
                  <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                    {detailComplaint.id}
                  </span>
                )}
                {detailComplaint?.productCategoryName && (
                  <Badge
                    variant="outline"
                    className="bg-primary/10 text-primary border-primary/30 text-[10px] font-semibold px-2 py-0.5"
                  >
                    {detailComplaint.productCategoryName}
                  </Badge>
                )}
              </div>
              {detailComplaint && (
                <Badge className={cn(
                  "border-0 text-[10px] font-bold px-2 py-0.5",
                  detailComplaint.priority === "Critical" ? "bg-red-100 text-red-800" :
                  detailComplaint.priority === "High" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                )}>
                  {detailComplaint.priority} Priority
                </Badge>
              )}
            </div>
          </DialogHeader>

          {detailComplaint && (
            <div className="space-y-4 py-2">
              {isEditing ? (
                // Edit Mode Form fields
                <div className="space-y-3 rounded-lg border p-4 bg-muted/10 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Subject</label>
                    <Input value={editSubject} onChange={(e) => setEditSubject(e.target.value)} className="h-9 bg-background" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Customer Name</label>
                    <Input value={editCustomer} onChange={(e) => setEditCustomer(e.target.value)} className="h-9 bg-background" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Priority</label>
                      <Select value={editPriority} onValueChange={setEditPriority}>
                        <SelectTrigger className="h-9 bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Low">Low</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Category</label>
                      <Input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="h-9 bg-background" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Assigned Agent</label>
                    <Select value={editAssignee} onValueChange={setEditAssignee}>
                      <SelectTrigger className="h-9 bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Unassigned">Unassigned (Queue)</SelectItem>
                        {agents.map((agent) => (
                          <SelectItem key={agent.id} value={agent.name}>
                            <div className="flex items-center justify-between gap-2 w-full">
                              <span>{agent.name}</span>
                              {agent.code && (
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  {agent.code}
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Scheduled Date</label>
                      <Input
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        value={editScheduledDate}
                        onChange={(e) => setEditScheduledDate(e.target.value)}
                        className="h-9 bg-background text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Time Slot</label>
                      <Select value={editTimeSlot || undefined} onValueChange={setEditTimeSlot}>
                        <SelectTrigger className="h-9 bg-background text-xs">
                          <SelectValue placeholder="Select Slot" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                          <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                          <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Description</label>
                    <Textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows={3} className="bg-background resize-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Coordination Notes / Remarks</label>
                    <Textarea value={editRemarks} onChange={(e) => setEditRemarks(e.target.value)} rows={2} className="bg-background resize-none" placeholder="Add resolutions or status details..." />
                  </div>
                  <div className="flex gap-2 pt-2 border-t">
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(false)} className="flex-1 cursor-pointer h-8.5 font-bold text-xs">Cancel</Button>
                    <Button
                      size="sm"
                      disabled={isSavingDetails}
                      onClick={handleSaveDetailsEdits}
                      className="flex-1 cursor-pointer h-8.5 font-bold text-xs bg-primary text-white gap-1.5 disabled:opacity-60"
                    >
                      {isSavingDetails ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                // View Mode Detail Cards layout
                <div className="space-y-4 text-xs">
                  <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                    <div>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase block">Complaint Ticket ID</span>
                      <span className="text-sm font-mono font-extrabold text-foreground">{detailComplaint.id}</span>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Select
                        value={editStatus}
                        disabled={isUpdatingStatus || isOperationPending}
                        onValueChange={async (val) => {
                          if (isUpdatingStatus || isOperationPending) return;
                          if (!detailComplaint) return;
                          if (val === "Resolved" || val === "Cancelled") {
                            setStatusReasonTarget(val);
                            setStatusReasonText("");
                            return;
                          }
                          if (val === "Assigned" && (!detailComplaint.assignee || detailComplaint.assignee === "Unassigned")) {
                            toast.info("Assign a technician via Edit Details to move to Assigned status.");
                            return;
                          }
                          const compKey = detailComplaint.complaintId || detailComplaint.id;
                          if (!compKey) {
                            toast.error("Complaint identifier is missing. Please refresh the ticket.");
                            return;
                          }
                          const previousStatus = editStatus;
                          setIsUpdatingStatus(true);
                          try {
                            const updatedComp = await complaintService.update(compKey, {
                              status: val as ComplaintStatus,
                              ...(val === "Open" ? { assignedAgentId: null, assignedAgentName: null } : {}),
                              remarks: editRemarks || detailComplaint.remarks,
                              logNote: `Status changed to ${val}`,
                            });

                            setComplaintsList((prev) =>
                              prev.map((c) => ((c.complaintId || c.id) === compKey ? updatedComp : c))
                            );
                            setDetailComplaint(updatedComp);
                            setEditStatus(updatedComp.status);
                            toast.success(`Complaint status changed to ${val}.`);
                          } catch (err: unknown) {
                            setEditStatus(previousStatus);
                            const msg = err instanceof Error ? err.message : String(err);
                            toast.error(`Failed to persist status change to server: ${msg}`);
                          } finally {
                            setIsUpdatingStatus(false);
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 text-[11px] font-extrabold bg-background border-border shrink-0 py-0 px-3 disabled:opacity-60">
                          {isUpdatingStatus ? (
                            <div className="flex items-center gap-1 text-[10px]">
                              <Loader2 className="h-3 w-3 animate-spin text-primary" />
                              <span>Updating...</span>
                            </div>
                          ) : (
                            <SelectValue />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Open">Open</SelectItem>
                          <SelectItem value="Assigned">Assigned</SelectItem>
                          <SelectItem value="Resolved">Resolved</SelectItem>
                          <SelectItem value="Cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-lg border p-4 bg-muted/5">
                    <div>
                      <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Customer</span>
                      <span className="font-semibold text-foreground text-sm flex items-center gap-1.5 mt-0.5">
                        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {detailComplaint.customer} {detailComplaint.customerPhone ? `(${detailComplaint.customerPhone})` : ""}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Ticket Subject</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block">{detailComplaint.subject}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t pt-2.5">
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Service Category</span>
                        <span className="font-semibold text-slate-700 mt-0.5 block">{detailComplaint.category || "General"}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Customer Type</span>
                        <span className="font-semibold text-slate-700 mt-0.5 block">{detailComplaint.customerType || "Existing"} Customer</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t pt-2.5">
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Created Date & Time</span>
                        <span className="font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          {detailComplaint.raised || detailComplaint.createdDate || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">SLA Target</span>
                        <span className="font-semibold text-slate-700 mt-0.5 block">{detailComplaint.sla || "Not configured"}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t pt-2.5">
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Scheduled Visit</span>
                        <span className="font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          {detailComplaint.scheduledDate
                            ? `${detailComplaint.scheduledDate} · ${detailComplaint.timeSlot || "Standard Slot"}`
                            : "Not Scheduled"}
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Assigned Engineer</span>
                        <span className="font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          {detailComplaint.assignee || "Unassigned"}
                        </span>
                      </div>
                    </div>
                    {detailComplaint.description && (
                      <div className="border-t pt-2.5">
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Description</span>
                        <p className="text-slate-600 mt-1 leading-relaxed">{detailComplaint.description}</p>
                      </div>
                    )}
                    <div className="border-t pt-2.5">
                      <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Resolution Remarks / Notes</span>
                      {detailComplaint.remarks ? (
                        <p className="text-slate-600 mt-1 leading-relaxed bg-white rounded border p-2 font-mono text-[10px]">{detailComplaint.remarks}</p>
                      ) : (
                        <p className="text-muted-foreground/80 mt-1 italic">No resolution notes are currently added.</p>
                      )}
                    </div>
                    {detailComplaint.status === "Resolved" && linkedServiceRequest && (
                      <div className="border-t pt-2.5">
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
                              <Receipt className="h-3.5 w-3.5" />
                              Linked Service &amp; Invoice Info
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setIsLinkedInvoiceModalOpen(true)}
                              className="h-7 text-[11px] font-bold cursor-pointer bg-white"
                            >
                              View Service Invoice
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            <div>
                              <span className="text-slate-500 block text-[10px]">Service Call</span>
                              <span className="font-mono font-bold text-slate-800">{linkedServiceRequest.requestNumber}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[10px]">Invoice / Status</span>
                              <span className="font-mono font-bold text-slate-800">
                                {linkedServiceInvoice
                                  ? `${linkedServiceInvoice.invoiceNumber} · ${linkedServiceInvoice.status}`
                                  : linkedServiceRequest.manualBillNumber || "Service Closure Record"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 pt-3 border-t mt-4 justify-end">
                    {hasPermission("complaints:edit") &&
                      detailComplaint.status !== "Resolved" &&
                      detailComplaint.status !== "Cancelled" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isOperationPending}
                        onClick={() => setEditingComplaintDrawer(detailComplaint)}
                        className="cursor-pointer h-9 text-xs font-bold px-4 border-slate-200 disabled:opacity-60"
                      >
                        Edit Details
                      </Button>
                    )}
                    {detailComplaint.status !== "Resolved" && detailComplaint.status !== "Cancelled" && (
                      <Button
                        size="sm"
                        onClick={() => handleOpenClosureForComplaint(detailComplaint)}
                        disabled={isLoadingClosureRequest || isOperationPending}
                        className="cursor-pointer h-9 text-xs font-bold px-4 bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-xs disabled:opacity-60"
                      >
                        {isLoadingClosureRequest ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Loading...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Proceed to Complete</span>
                          </>
                        )}
                      </Button>
                    )}
                    {detailComplaint.status === "Resolved" && (
                      <Button
                        size="sm"
                        disabled={true}
                        className="h-9 text-xs font-bold px-4 bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300"
                      >
                        <CheckCircle className="h-3.5 w-3.5 mr-1" />
                        Ticket Resolved
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Manual Resolved / Cancelled Reason & Feedback Dialog */}
      <Dialog
        open={Boolean(statusReasonTarget)}
        onOpenChange={(v) => {
          if (!v && !isUpdatingStatus) {
            setStatusReasonTarget(null);
            setStatusReasonText("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-bold text-sm text-foreground">
              Mark Complaint as {statusReasonTarget}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Please enter the reason / feedback before marking{" "}
              <strong className="text-foreground">{detailComplaint?.id}</strong> as{" "}
              <strong>{statusReasonTarget}</strong>. Any assigned technician on the linked service call will be unassigned automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <Textarea
              value={statusReasonText}
              onChange={(e) => setStatusReasonText(e.target.value)}
              placeholder={`Enter reason / feedback for marking as ${statusReasonTarget}...`}
              rows={3}
              className="bg-background text-xs resize-none"
            />
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button
                variant="outline"
                size="sm"
                disabled={isUpdatingStatus}
                onClick={() => {
                  setStatusReasonTarget(null);
                  setStatusReasonText("");
                }}
                className="cursor-pointer h-8 text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={isUpdatingStatus || statusReasonText.trim().length < 3}
                onClick={async () => {
                  if (!detailComplaint || !statusReasonTarget) return;
                  const reason = statusReasonText.trim();
                  if (reason.length < 3) {
                    toast.error("Please enter a valid reason (at least 3 characters).");
                    return;
                  }
                  const compKey = detailComplaint.complaintId || detailComplaint.id;
                  const targetStatus = statusReasonTarget;
                  const updatedRemarks = [detailComplaint.remarks?.trim(), `${targetStatus} Reason: ${reason}`]
                    .filter(Boolean)
                    .join("\n");
                  setIsUpdatingStatus(true);
                  try {
                    const updatedComp = await complaintService.update(compKey, {
                      status: targetStatus,
                      assignedAgentId: null,
                      assignedAgentName: null,
                      remarks: updatedRemarks,
                      logNote: `${targetStatus}: ${reason}`,
                    });
                    setComplaintsList((prev) =>
                      prev.map((c) => ((c.complaintId || c.id) === compKey ? updatedComp : c))
                    );
                    setDetailComplaint(updatedComp);
                    setEditStatus(updatedComp.status);
                    setStatusReasonTarget(null);
                    setStatusReasonText("");
                    toast.success(`Complaint marked as ${targetStatus}.`);
                  } catch (err: unknown) {
                    const msg = err instanceof Error ? err.message : String(err);
                    toast.error(`Failed to update complaint status: ${msg}`);
                  } finally {
                    setIsUpdatingStatus(false);
                  }
                }}
                className={cn(
                  "cursor-pointer h-8 text-xs font-bold text-white gap-1.5",
                  statusReasonTarget === "Cancelled"
                    ? "bg-destructive hover:bg-destructive/90"
                    : "bg-emerald-600 hover:bg-emerald-700"
                )}
              >
                {isUpdatingStatus ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  `Confirm ${statusReasonTarget}`
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Soft Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={(v) => !isDeleting && setIsDeleteDialogOpen(v)}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-black text-sm text-destructive flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Delete Complaint Ticket
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Are you sure you want to delete complaint ticket{" "}
              <strong className="text-foreground">{detailComplaint?.complaintNumber || detailComplaint?.id}</strong>? The ticket will be soft-deleted, marked as cancelled, and archived.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={() => setIsDeleteDialogOpen(false)}
              className="cursor-pointer h-8.5 font-bold text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              onClick={async () => {
                await handleDeleteComplaint();
                setIsDeleteDialogOpen(false);
              }}
              className="cursor-pointer h-8.5 font-bold text-xs gap-1.5 disabled:opacity-60"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                "Delete Ticket"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Unified Service Completion & Office Closure Modal */}
      {closureModalRequest && (
        <ServiceCompletionClosureModal
          open={isClosureModalOpen}
          onOpenChange={(open) => {
            setIsClosureModalOpen(open);
            if (!open) setClosureModalRequest(null);
          }}
          serviceRequest={closureModalRequest}
          onSuccess={handleClosureSuccess}
        />
      )}

      {/* Linked Completed Service Invoice Preview */}
      <CompletedServiceDetailsModal
        open={isLinkedInvoiceModalOpen}
        onOpenChange={setIsLinkedInvoiceModalOpen}
        serviceRequest={linkedServiceRequest}
        complaintReference={detailComplaint?.id}
        initialMode="invoice"
      />
    </AppShell>
  );
}

