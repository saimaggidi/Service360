import { useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useFollowUps } from "../hooks/useFollowUps";
import type {
  FollowUpOutcomeType,
  FollowUpRecord,
} from "@/types/follow-up.types";
import {
  NewFollowUpDrawer,
  type FollowUpRecordInput,
} from "./NewFollowUpDrawer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  StatusBadge,
  StatCard,
  DataTable,
  Column,
  EntityCell,
  IdCell,
  DateCell,
  ActionCell,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  ActiveFilterChips,
  formatFilterDateLabel,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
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
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Search,
  PhoneCall,
  Calendar,
  MessageSquare,
  Mail,
  Plus,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
  User,
  UserPlus,
  Clock,
  ExternalLink,
  Loader2,
} from "lucide-react";

function parseDateTimeToEpoch(dateTime: string): number {
  const parsed = Date.parse(dateTime.replace(" ", "T"));
  if (!Number.isNaN(parsed)) return Math.floor(parsed / 1000);
  return Math.floor(Date.now() / 1000);
}

export function FollowUpsPage() {
  const navigate = useNavigate();
  const {
    records,
    stats,
    loading,
    error,
    refetch,
    createFollowUp,
    logOutcome,
    convertToLead,
  } = useFollowUps();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [datePreset, setDatePreset] = useState("all");
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const activeFilterCount =
    (statusFilter !== "All" ? 1 : 0) +
    (typeFilter !== "All" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("All");
    setTypeFilter("All");
    setDatePreset("all");
    setStartDate("");
    setEndDate("");
    setSortOrder(null);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (statusFilter !== "All") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("All"),
      });
    }
    if (typeFilter !== "All") {
      chips.push({
        id: "typeFilter",
        label: "Type",
        value: typeFilter,
        onRemove: () => setTypeFilter("All"),
      });
    }
    if (datePreset !== "all") {
      chips.push({
        id: "datePreset",
        label: "Date",
        value: formatFilterDateLabel(datePreset, startDate, endDate),
        onRemove: () => {
          setDatePreset("all");
          setStartDate("");
          setEndDate("");
        },
      });
    }
    if (sortOrder) {
      chips.push({
        id: "sortOrder",
        label: "Scheduled Date",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => setSortOrder(null),
      });
    }
    return chips;
  }, [statusFilter, typeFilter, datePreset, startDate, endDate, sortOrder]);

  // Drawer state
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Outcome logger state
  const [activeLogItem, setActiveLogItem] = useState<FollowUpRecord | null>(
    null,
  );
  const [outcomeType, setOutcomeType] = useState("Completed");
  const [outcomeRemarks, setOutcomeRemarks] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");

  // Details pop-up + inline status/feedback update
  const [activeDetailItem, setActiveDetailItem] =
    useState<FollowUpRecord | null>(null);
  const [convertingToLead, setConvertingToLead] = useState(false);
  const [detailStatus, setDetailStatus] =
    useState<FollowUpOutcomeType>("Completed");
  const [detailFeedback, setDetailFeedback] = useState("");
  const [detailRescheduleDate, setDetailRescheduleDate] = useState("");
  const [detailRescheduleTime, setDetailRescheduleTime] = useState("");
  const [savingDetailUpdate, setSavingDetailUpdate] = useState(false);

  const openDetailDialog = (item: FollowUpRecord) => {
    setActiveDetailItem(item);
    setDetailStatus(
      item.status === "Completed" ||
        item.status === "Missed" ||
        item.status === "Pending" ||
        item.status === "Cancelled"
        ? item.status
        : "Completed",
    );
    setDetailFeedback(item.outcome || "");
    setDetailRescheduleDate("");
    setDetailRescheduleTime("");
  };

  const filteredRecords = useMemo(() => {
    const matched = records.filter((r) => {
      const matchQ =
        !q ||
        r.customerName.toLowerCase().includes(q.toLowerCase()) ||
        r.phone.includes(q) ||
        r.id.toLowerCase().includes(q.toLowerCase());

      const matchStatus = statusFilter === "All" || r.status === statusFilter;

      const matchType = typeFilter === "All" || r.type === typeFilter;

      let matchDate = true;
      if (datePreset !== "all" && r.dateTime) {
        const dObj = new Date(r.dateTime.replace(" ", "T"));
        if (!isNaN(dObj.getTime())) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (datePreset === "today") {
            const compDate = new Date(dObj);
            compDate.setHours(0, 0, 0, 0);
            if (compDate.getTime() !== today.getTime()) matchDate = false;
          } else if (datePreset === "upcoming") {
            const compDate = new Date(dObj);
            compDate.setHours(0, 0, 0, 0);
            if (
              compDate.getTime() <= today.getTime() ||
              r.status === "Completed" ||
              r.status === "Cancelled" ||
              r.status === "Missed"
            )
              matchDate = false;
          } else if (datePreset === "overdue") {
            const compDate = new Date(dObj);
            compDate.setHours(0, 0, 0, 0);
            if (
              compDate.getTime() >= today.getTime() ||
              r.status === "Completed" ||
              r.status === "Cancelled"
            )
              matchDate = false;
          } else if (datePreset === "yesterday") {
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const compDate = new Date(dObj);
            compDate.setHours(0, 0, 0, 0);
            if (compDate.getTime() !== yesterday.getTime()) matchDate = false;
          } else if (datePreset === "this_week") {
            const lastWeek = new Date(today);
            lastWeek.setDate(lastWeek.getDate() - 7);
            const compDate = new Date(dObj);
            compDate.setHours(0, 0, 0, 0);
            if (
              compDate.getTime() < lastWeek.getTime() ||
              compDate.getTime() > today.getTime()
            )
              matchDate = false;
          } else if (datePreset === "custom") {
            if (startDate) {
              const sD = new Date(startDate);
              sD.setHours(0, 0, 0, 0);
              if (dObj.getTime() < sD.getTime()) matchDate = false;
            }
            if (endDate) {
              const eD = new Date(endDate);
              eD.setHours(23, 59, 59, 999);
              if (dObj.getTime() > eD.getTime()) matchDate = false;
            }
          }
        }
      }

      return matchQ && matchStatus && matchType && matchDate;
    });
    if (!sortOrder) return matched;
    return [...matched].sort((a, b) =>
      compareSortValues(a.dateTime, b.dateTime, sortOrder, "date")
    );
  }, [records, q, statusFilter, typeFilter, datePreset, startDate, endDate, sortOrder]);

  const handleCreateFollowUp = async (input: FollowUpRecordInput) => {
    const created = await createFollowUp({
      sourceType: input.sourceType ?? "manual",
      sourceId: input.sourceId ?? null,
      contactName: input.customerName,
      phone: input.phone,
      productInterest: input.productInterest || "General Inquiry",
      address: input.address ?? null,
      channel: input.type,
      scheduledAt: parseDateTimeToEpoch(input.dateTime),
      status: input.status,
      outcome: input.outcome ?? null,
      notes: input.notes ?? null,
    });
    toast.success(
      `Follow-up ${created.code} created for ${created.customerName}`,
    );
  };

  const handleOpenLogOutcome = (r: FollowUpRecord) => {
    setActiveLogItem(r);
    setOutcomeType("Completed");
    setOutcomeRemarks("");
    setRescheduleDate("");
    setRescheduleTime("");
  };

  const handleSaveOutcome = async () => {
    if (!activeLogItem) return;
    if (!outcomeRemarks.trim()) {
      toast.error("Please enter outcome remarks.");
      return;
    }
    if (outcomeType === "Rescheduled" && (!rescheduleDate || !rescheduleTime)) {
      toast.error("Please select a rescheduled date and time.");
      return;
    }

    try {
      await logOutcome(activeLogItem.id, {
        outcomeType: outcomeType as FollowUpOutcomeType,
        outcomeRemarks: outcomeRemarks.trim(),
        rescheduledAt:
          outcomeType === "Rescheduled"
            ? parseDateTimeToEpoch(`${rescheduleDate} ${rescheduleTime}`)
            : null,
      });
      toast.success(`Outcome logged for ${activeLogItem.customerName}`);
      setActiveLogItem(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save outcome";
      toast.error(msg);
    }
  };

  const handleConvertManualToLead = async (item: FollowUpRecord) => {
    setConvertingToLead(true);
    try {
      const result = await convertToLead(item.id);
      setActiveDetailItem(result.record);
      toast.success(`Converted to Lead ${result.leadCode}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to convert to lead";
      toast.error(msg);
    } finally {
      setConvertingToLead(false);
    }
  };

  const handleSaveDetailUpdate = async () => {
    if (!activeDetailItem) return;
    if (!detailFeedback.trim()) {
      toast.error("Please enter feedback / outcome remarks.");
      return;
    }
    if (
      detailStatus === "Rescheduled" &&
      (!detailRescheduleDate || !detailRescheduleTime)
    ) {
      toast.error("Please select a rescheduled date and time.");
      return;
    }

    setSavingDetailUpdate(true);
    try {
      const updated = await logOutcome(activeDetailItem.id, {
        outcomeType: detailStatus,
        outcomeRemarks: detailFeedback.trim(),
        rescheduledAt:
          detailStatus === "Rescheduled"
            ? parseDateTimeToEpoch(
                `${detailRescheduleDate} ${detailRescheduleTime}`,
              )
            : null,
      });
      setActiveDetailItem(updated);
      toast.success(`Follow-up ${updated.code} updated to ${updated.status}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to update follow-up";
      toast.error(msg);
    } finally {
      setSavingDetailUpdate(false);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "Call":
        return <PhoneCall className="h-3.5 w-3.5" />;
      case "WhatsApp":
        return <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />;
      case "Email":
        return <Mail className="h-3.5 w-3.5 text-blue-600" />;
      default:
        return <User className="h-3.5 w-3.5 text-indigo-600" />;
    }
  };

  const columns: Column<FollowUpRecord>[] = [
    {
      key: "id",
      header: "Follow-up ID",
      cell: (row) => <IdCell id={row.code || row.id} />,
    },
    {
      key: "customerName",
      header: "Customer / Lead",
      cell: (row) => (
        <EntityCell title={row.customerName} subtitle={row.phone} />
      ),
    },
    {
      key: "type",
      header: "Channel",
      cell: (row) => (
        <span className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 font-medium">
          {getIcon(row.type)}
          {row.type}
        </span>
      ),
    },
    {
      key: "productInterest",
      header: "Product / Inquiry",
      cell: (row) => (
        <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
          {row.productInterest}
        </span>
      ),
    },
    {
      key: "dateTime",
      header: (
        <TableSortHeader
          label="Scheduled Date"
          sortKey="dateTime"
          activeSortBy={sortOrder ? "dateTime" : null}
          activeSortOrder={sortOrder}
          onSort={(_key, order) => setSortOrder(order)}
        />
      ),
      cell: (row) => <DateCell date={row.dateTime} />,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusBadge
          tone={
            row.status === "Completed"
              ? "success"
              : row.status === "Scheduled"
                ? "primary"
                : row.status === "Pending"
                  ? "info"
                  : "destructive"
          }
        >
          {row.status}
        </StatusBadge>
      ),
    },
    {
      key: "actions",
      header: "Action",
      align: "center",
      cell: (row) => (
        <ActionCell
          onView={() => openDetailDialog(row)}
          extra={
            (row.status === "Scheduled" ||
              row.status === "Missed" ||
              row.status === "Pending") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenLogOutcome(row)}
                className="h-8 w-8 p-0 hover:bg-muted text-emerald-600 hover:text-emerald-700 rounded-full cursor-pointer"
                title="Log Outcome"
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
            )
          }
        />
      ),
    },
  ];

  return (
    <AppShell
      title="Follow-ups"
      actions={
        <Button
          size="sm"
          onClick={() => setIsAddOpen(true)}
          className="cursor-pointer gap-1.5 font-bold"
        >
          <Plus className="h-4 w-4" /> New Follow-up
        </Button>
      }
    >
      <NewFollowUpDrawer
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onCreate={handleCreateFollowUp}
      />
      {/* Stat indicators */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Actions" value={String(stats.total)} tone="muted" />
        <StatCard
          label="Scheduled"
          value={String(stats.scheduled)}
          tone="primary"
          valueClassName="text-primary"
        />
        <StatCard
          label="Missed"
          value={String(stats.missed)}
          tone="destructive"
          valueClassName="text-destructive"
        />
        <StatCard
          label="Completed"
          value={String(stats.completed)}
          tone="success"
          valueClassName="text-success"
        />
        <StatCard
          label="Pending Mail"
          value={String(stats.pending)}
          tone="info"
          valueClassName="text-info"
        />
      </div>

      {/* Toolbar filters */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by customer, phone, ID..."
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <div className="inline-flex items-center rounded-full border border-border/70 bg-muted/40 p-0.5 text-xs">
              {[
                { id: "all", label: "All" },
                { id: "today", label: "Today" },
                { id: "upcoming", label: "Upcoming" },
                { id: "overdue", label: "Overdue" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDatePreset(tab.id);
                    if (tab.id !== "custom") {
                      setStartDate("");
                      setEndDate("");
                    }
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 font-medium transition-colors cursor-pointer",
                    datePreset === tab.id
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={3}
          onReset={handleResetFilters}
          customDateRange={
            datePreset === "custom" && (
              <>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-semibold self-end pb-2">
                  to
                </span>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    End Date
                  </label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
              </>
            )
          }
        >
          <FilterField label="Scheduled Date">
            <Select
              value={datePreset}
              onValueChange={(val) => {
                setDatePreset(val);
                if (val !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Scheduled Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="this_week">This Week</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Follow-up Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                <SelectItem value="Scheduled">Scheduled</SelectItem>
                <SelectItem value="Missed">Missed</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Channel / Type">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Channels" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Channels</SelectItem>
                <SelectItem value="Call">Call</SelectItem>
                <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                <SelectItem value="Email">Email</SelectItem>
                <SelectItem value="In-person">In-person</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* Table view */}
      <div className="mt-4">
        {error && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-xs text-destructive">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="h-7 text-xs cursor-pointer"
            >
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading follow-ups...</span>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={filteredRecords}
            empty="No follow-up actions found matching filters."
          />
        )}
      </div>

      {/* Outcome Logger Dialog */}
      <Dialog
        open={!!activeLogItem}
        onOpenChange={(open) => !open && setActiveLogItem(null)}
      >
        <DialogContent className="sm:max-w-lg max-h-[88dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden p-0 bg-card border-border">
          <DialogHeader className="border-b px-5 py-4 pr-10 shrink-0">
            <DialogTitle>Log Follow-up Outcome</DialogTitle>
            <DialogDescription>
              Record the outcome of call{" "}
              <span className="font-bold font-mono text-primary">
                {activeLogItem?.code || activeLogItem?.id}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-5 space-y-4 text-xs">
            <div className="space-y-1">
              <Label>Customer / Lead</Label>
              <Input
                value={activeLogItem?.customerName || ""}
                disabled
                className="bg-muted"
              />
            </div>

            <div className="space-y-1">
              <Label>Outcome Status</Label>
              <Select value={outcomeType} onValueChange={setOutcomeType}>
                <SelectTrigger>
                  <SelectValue placeholder="Completed" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Completed">
                    Completed (Close Call)
                  </SelectItem>
                  <SelectItem value="Rescheduled">Reschedule Call</SelectItem>
                  <SelectItem value="Missed">Missed Callback</SelectItem>
                  <SelectItem value="Pending">Pending Action</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {outcomeType === "Rescheduled" && (
              <div className="grid grid-cols-2 gap-3 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <Label>New Date</Label>
                  <Input
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>New Time</Label>
                  <Input
                    type="text"
                    placeholder="e.g. 10:30"
                    value={rescheduleTime}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <Label>Outcome Remarks / Details</Label>
              <Textarea
                placeholder="Log customer response details..."
                value={outcomeRemarks}
                onChange={(e) => setOutcomeRemarks(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="border-t bg-muted/20 px-5 py-3 shrink-0 gap-2">
            <Button variant="outline" onClick={() => setActiveLogItem(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleSaveOutcome()}
              disabled={
                !outcomeRemarks ||
                (outcomeType === "Rescheduled" &&
                  (!rescheduleDate || !rescheduleTime))
              }
            >
              Confirm Log
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Details View Dialog */}
      <Dialog
        open={!!activeDetailItem}
        onOpenChange={(open) => !open && setActiveDetailItem(null)}
      >
        <DialogContent className="sm:max-w-lg max-h-[88dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden p-0 bg-card border-border">
          <DialogHeader className="border-b px-5 py-4 pr-10 shrink-0">
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <span>Follow-up Action Details</span>
              {activeDetailItem && (
                <>
                  <StatusBadge
                    tone={
                      activeDetailItem.status === "Completed"
                        ? "success"
                        : activeDetailItem.status === "Scheduled"
                          ? "primary"
                          : activeDetailItem.status === "Pending"
                            ? "info"
                            : "destructive"
                    }
                  >
                    {activeDetailItem.status}
                  </StatusBadge>
                  <StatusBadge
                    tone={
                      activeDetailItem.sourceType === "lead"
                        ? "info"
                        : activeDetailItem.sourceType === "customer"
                          ? "success"
                          : "muted"
                    }
                  >
                    {activeDetailItem.sourceType === "lead"
                      ? "Lead Directory"
                      : activeDetailItem.sourceType === "customer"
                        ? "Onboarded Customer"
                        : "Manual Entry"}
                  </StatusBadge>
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              Logging history for follow-up record{" "}
              <span className="font-bold font-mono text-primary">
                {activeDetailItem?.code || activeDetailItem?.id}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-5 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 border-b pb-3">
              <div>
                <span className="text-muted-foreground block font-medium">
                  Customer Name
                </span>
                <span className="font-semibold text-slate-900 text-sm">
                  {activeDetailItem?.customerName}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block font-medium">
                  Phone
                </span>
                <span className="font-semibold text-slate-900 font-mono">
                  {activeDetailItem?.phone}
                </span>
              </div>
            </div>

            {activeDetailItem?.address && (
              <div className="border-b pb-3">
                <span className="text-muted-foreground block font-medium">
                  Address / Location Details
                </span>
                <span className="font-semibold text-slate-900">
                  {activeDetailItem.address}
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 border-b pb-3">
              <div>
                <span className="text-muted-foreground block font-medium">
                  Channel
                </span>
                <span className="font-semibold text-slate-900 flex items-center gap-1 mt-0.5">
                  {activeDetailItem && getIcon(activeDetailItem.type)}
                  {activeDetailItem?.type}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block font-medium">
                  Inquiry Interest
                </span>
                <span className="font-semibold text-slate-900">
                  {activeDetailItem?.productInterest}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block font-medium">
                  Callback Time
                </span>
                <span className="font-semibold text-slate-900">
                  {activeDetailItem?.dateTime}
                </span>
              </div>
            </div>

            <div className="border-b pb-3">
              <span className="text-muted-foreground block font-medium">
                Initial Instructions
              </span>
              <p className="mt-1 text-slate-700 bg-muted/20 p-2 rounded">
                {activeDetailItem?.notes || "No special instructions logged."}
              </p>
            </div>

            <div className="border-b pb-3">
              <span className="text-muted-foreground block font-medium">
                Outcome Remarks
              </span>
              <p className="mt-1 font-semibold text-slate-900 bg-muted/40 p-2.5 rounded italic">
                {activeDetailItem?.outcome ||
                  "Waiting for follow-up completion details."}
              </p>
            </div>

            {/* Inline Status & Feedback Update */}
            <div className="space-y-3 rounded-lg border border-border/70 bg-muted/15 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Update Status &amp; Feedback
                </span>
                {activeDetailItem?.sourceType === "lead" && (
                  <span className="text-[10px] font-medium text-primary">
                    Syncs to Lead Profile
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">Status</Label>
                <Select
                  value={detailStatus}
                  onValueChange={(v) =>
                    setDetailStatus(v as FollowUpOutcomeType)
                  }
                >
                  <SelectTrigger className="h-8 bg-background text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Rescheduled">Rescheduled</SelectItem>
                    <SelectItem value="Missed">Missed</SelectItem>
                    <SelectItem value="Pending">Pending Action</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {detailStatus === "Rescheduled" && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px]">New Date</Label>
                    <Input
                      type="date"
                      value={detailRescheduleDate}
                      onChange={(e) => setDetailRescheduleDate(e.target.value)}
                      className="h-8 bg-background text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">New Time</Label>
                    <Input
                      type="time"
                      value={detailRescheduleTime}
                      onChange={(e) => setDetailRescheduleTime(e.target.value)}
                      className="h-8 bg-background text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-[11px]">
                  Feedback / Outcome Remarks{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  placeholder="Enter call feedback, customer response, or next steps..."
                  value={detailFeedback}
                  onChange={(e) => setDetailFeedback(e.target.value)}
                  rows={2}
                  className="bg-background text-xs"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  disabled={savingDetailUpdate || !detailFeedback.trim()}
                  onClick={() => void handleSaveDetailUpdate()}
                  className="h-8 gap-1.5 text-xs cursor-pointer"
                >
                  {savingDetailUpdate ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  {savingDetailUpdate ? "Saving..." : "Save Update"}
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter className="border-t bg-muted/20 px-5 py-3 shrink-0 flex flex-wrap items-center justify-between gap-2 sm:justify-between">
            <div className="flex items-center gap-2">
              {activeDetailItem?.sourceType === "manual" &&
                !activeDetailItem.convertedLeadId && (
                  <Button
                    type="button"
                    disabled={convertingToLead}
                    onClick={() =>
                      void handleConvertManualToLead(activeDetailItem)
                    }
                    className="gap-1.5 cursor-pointer"
                  >
                    {convertingToLead ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    {convertingToLead ? "Converting..." : "Convert to Lead"}
                  </Button>
                )}
              {(activeDetailItem?.convertedLeadId ||
                activeDetailItem?.leadId) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const targetLeadId =
                      activeDetailItem.convertedLeadId ||
                      activeDetailItem.leadId;
                    setActiveDetailItem(null);
                    if (targetLeadId) {
                      void navigate({
                        to: "/leads/$id",
                        params: { id: targetLeadId },
                      });
                    }
                  }}
                  className="gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Lead Profile
                </Button>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveDetailItem(null)}
              className="cursor-pointer"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

