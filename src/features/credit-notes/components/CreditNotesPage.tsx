import { useEffect, useMemo, useRef, useState } from "react";
import { useCompanyBranding } from "@/features/settings";
import { hasPermission } from "@/lib/permissions";
import { Link, useSearch, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { DataTable, StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import {
  ConfirmDialog,
  FilterExpandablePanel,
  FilterField,
  FilterToggleButton,
  ActiveFilterChips,
  formatFilterDateLabel,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatDateISO, formatDisplayDate, toSafeDate } from "@/lib/date-utils";
import { toast } from "sonner";
import {
  AlertTriangle,
  BadgeIndianRupee,
  Banknote,
  CheckCircle2,
  ExternalLink,
  FileText,
  IndianRupee,
  Loader2,
  Plus,
  Printer,
  ReceiptText,
  RotateCw,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import type { CreditNoteRecord, CreditNoteStatus } from "@/types/credit-note.types";
import { creditNoteService } from "../services/credit-note.service";
import { useCreditNotes } from "../hooks/useCreditNotes";
import { GenerateCreditNoteDrawer } from "./GenerateCreditNoteDrawer";
import { AddCreditNoteDepositModal } from "./AddCreditNoteDepositModal";
import { ConvertCreditNoteToInvoiceModal } from "./ConvertCreditNoteToInvoiceModal";
import { RefundCreditNoteModal } from "./RefundCreditNoteModal";

const tone = (s: CreditNoteStatus): StatusTone =>
  s === "Issued"
    ? "info"
    : s === "Adjusted" || s === "Partially Refunded" || s === "Partially Settled"
      ? "warning"
      : s === "Invoiced"
        ? "success"
        : s === "Cancelled" || s === "Refunded" || s === "Refund Issued"
          ? "destructive"
          : "muted";

const inr = (n: number | undefined | null) => {
  if (n === undefined || n === null || Number.isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

const initials = (n: string) =>
  (n || "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between", bold && "text-base font-bold")}>
      <span className={cn(!bold && "text-muted-foreground")}>{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="font-medium">{v}</div>
    </div>
  );
}

function getOffsetDateISO(dayOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return formatDateISO(d);
}

function getWeekStartISO(): string {
  const d = new Date();
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return formatDateISO(d);
}

function matchesCreditNoteDate(
  issueDate: number | string,
  dateFilter: string,
  startDate: string,
  endDate: string
): boolean {
  if (dateFilter === "all") return true;
  const parsed = toSafeDate(issueDate);
  if (!parsed) return false;
  const itemISO = formatDateISO(parsed);
  if (dateFilter === "today") return itemISO === getOffsetDateISO(0);
  if (dateFilter === "yesterday") return itemISO === getOffsetDateISO(-1);
  if (dateFilter === "before_yesterday") return itemISO <= getOffsetDateISO(-2);
  if (dateFilter === "this_week") {
    return itemISO >= getWeekStartISO() && itemISO <= getOffsetDateISO(0);
  }
  if (dateFilter === "custom") {
    if (!startDate && !endDate) return true;
    return (!startDate || itemISO >= startDate) && (!endDate || itemISO <= endDate);
  }
  return true;
}

export function CreditNotesPage() {
  const searchParams = (useSearch({ strict: false }) || {}) as { editId?: string };
  const routeEditId = searchParams.editId || "";
  const handledEditIdRef = useRef<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<CreditNoteRecord | null>(null);
  const { branding } = useCompanyBranding();
  const [depositTarget, setDepositTarget] = useState<CreditNoteRecord | null>(null);
  const [convertTarget, setConvertTarget] = useState<CreditNoteRecord | null>(null);
  const [refundTarget, setRefundTarget] = useState<CreditNoteRecord | null>(null);
  const [deleteDraftTarget, setDeleteDraftTarget] = useState<CreditNoteRecord | null>(null);

  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [q, setQ] = useState(() =>
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("search") ?? "" : "",
  );
  useEffect(() => {
    const s = new URLSearchParams(routerSearchStr).get("search");
    if (s !== null) setQ(s);
  }, [routerSearchStr]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [detail, setDetail] = useState<CreditNoteRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [isIssuingId, setIsIssuingId] = useState<string | null>(null);
  const [isDeletingDraftId, setIsDeletingDraftId] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);

  const {
    creditNotes,
    overview,
    loading,
    error,
    refresh,
  } = useCreditNotes({
    limit: 100,
    sortBy: sortOrder ? "issueDate" : undefined,
    sortOrder: sortOrder ?? undefined,
  });

  useEffect(() => {
    if (!routeEditId || loading || handledEditIdRef.current === routeEditId) return;
    const match = creditNotes.find(
      (n) =>
        n.creditNoteId === routeEditId ||
        n.id === routeEditId ||
        n.code === routeEditId,
    );
    if (match) {
      handledEditIdRef.current = routeEditId;
      setEditingNote(match);
      setOpen(true);
    }
  }, [routeEditId, loading, creditNotes]);

  // Id of the credit note the detail sheet is currently showing (null when closed).
  // Used to drop getById responses that arrive after the sheet was closed or
  // switched to another note.
  const activeDetailIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeDetailIdRef.current = detail?.creditNoteId ?? null;
    if (!detail) setDetailLoading(false);
  }, [detail]);

  const handleOpenDetail = async (row: CreditNoteRecord) => {
    activeDetailIdRef.current = row.creditNoteId;
    setDetail(row);
    setDetailLoading(true);
    try {
      const fullRecord = await creditNoteService.getById(row.creditNoteId);
      if (activeDetailIdRef.current !== row.creditNoteId) return;
      setDetail(fullRecord);
    } catch (err) {
      if (activeDetailIdRef.current !== row.creditNoteId) return;
      const msg = err instanceof Error ? err.message : "Failed to load full credit note details";
      toast.error(msg);
    } finally {
      if (activeDetailIdRef.current === row.creditNoteId) setDetailLoading(false);
    }
  };

  // Same rules the Generate/Edit wizard applies before issuing.
  const getIssueBlocker = (note: CreditNoteRecord): string | null => {
    if (!(Number(note.creditAmount) > 0)) {
      return "Credit amount must be greater than ₹0. Edit the draft to add an amount before issuing.";
    }
    if (!note.customerId) {
      return "This draft is not linked to a customer profile. Edit the draft to select or create the customer before issuing.";
    }
    return null;
  };

  const handleIssueDraft = async (note: CreditNoteRecord) => {
    if (isIssuingId) return;
    const blocker = getIssueBlocker(note);
    if (blocker) {
      toast.error(blocker);
      return;
    }
    const creditNoteId = note.creditNoteId;
    setIsIssuingId(creditNoteId);
    try {
      const updated = await creditNoteService.issue(creditNoteId);
      setDetail(updated);
      await refresh();
      toast.success(`Credit Note ${updated.code} issued successfully!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to issue credit note";
      toast.error(msg);
    } finally {
      setIsIssuingId(null);
    }
  };

  const handleEditInWizard = (record: CreditNoteRecord) => {
    setDetail(null);
    setEditingNote(record);
    setOpen(true);
  };

  const handleConfirmDeleteDraft = async () => {
    if (!deleteDraftTarget || isDeletingDraftId) return;
    const targetId = deleteDraftTarget.creditNoteId;
    setIsDeletingDraftId(targetId);
    try {
      await creditNoteService.remove(targetId);
      setDeleteDraftTarget(null);
      if (detail?.creditNoteId === targetId) setDetail(null);
      await refresh();
      toast.success(`Draft Credit Note ${deleteDraftTarget.code} deleted.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete draft credit note";
      toast.error(msg);
    } finally {
      setIsDeletingDraftId(null);
    }
  };

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (dateFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("all");
    setDateFilter("all");
    setStartDate("");
    setEndDate("");
    setSortOrder(null);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("all"),
      });
    }
    if (dateFilter !== "all") {
      chips.push({
        id: "dateFilter",
        label: "Date Period",
        value: formatFilterDateLabel(dateFilter, startDate, endDate),
        onRemove: () => {
          setDateFilter("all");
          setStartDate("");
          setEndDate("");
        },
      });
    }
    if (sortOrder) {
      chips.push({
        id: "sortOrder",
        label: "Date",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => setSortOrder(null),
      });
    }
    return chips;
  }, [statusFilter, dateFilter, startDate, endDate, sortOrder]);

  const rows = creditNotes.filter((c) => {
    const query = q.trim().toLowerCase();
    const matchesSearch =
      !query ||
      c.customerName.toLowerCase().includes(query) ||
      c.code.toLowerCase().includes(query) ||
      (Boolean(c.customerPhone) && String(c.customerPhone).toLowerCase().includes(query));
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesDate = matchesCreditNoteDate(c.issueDate, dateFilter, startDate, endDate);
    return matchesSearch && matchesStatus && matchesDate;
  });

  const sortedRows = useMemo(() => {
    if (!sortOrder) return rows;
    return [...rows].sort((a, b) =>
      compareSortValues(a.issueDate, b.issueDate, sortOrder, "date")
    );
  }, [rows, sortOrder]);

  const advanceHeldRows = creditNotes.filter(
    (c) =>
      (c.status === "Issued" ||
        c.status === "Draft" ||
        c.status === "Adjusted" ||
        c.status === "Partially Refunded") &&
      ((c.status !== "Adjusted" && c.status !== "Partially Refunded") || c.remainingCredit > 0)
  );
  const invoicedOrAdjustedRows = creditNotes.filter(
    (c) =>
      c.status === "Invoiced" ||
      c.status === "Adjusted" ||
      c.status === "Refunded" ||
      c.status === "Refund Issued" ||
      c.status === "Partially Settled"
  );

  return (
    <AppShell
      title="Credit Notes"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void refresh()}
            disabled={loading}
            className="cursor-pointer"
          >
            <RotateCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingNote(null);
              setOpen(true);
            }}
            className="cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Generate Credit Note
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Credit Notes"
          value={String(overview.totalNotes)}
          hint="All credit notes"
          icon={ReceiptText}
          tone="primary"
        />
        <StatCard
          label="Advance Held"
          value={inr(overview.totalAdvanceHeld)}
          hint="Unadjusted active balance"
          icon={Wallet}
          tone="info"
        />
        <StatCard
          label="Adjusted to Invoice"
          value={inr(overview.totalAdjustedToInvoice)}
          hint="Settled against invoices"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Pending Conversion"
          value={String(overview.pendingConversion)}
          hint="Awaiting invoice conversion"
          icon={IndianRupee}
          tone="warning"
        />
      </div>

      <Tabs defaultValue="all" className="mt-4">
        <TabsList>
          <TabsTrigger value="all">All Notes ({creditNotes.length})</TabsTrigger>
          <TabsTrigger value="advance">Advance Held ({advanceHeldRows.length})</TabsTrigger>
          <TabsTrigger value="invoiced">Invoiced / Adjusted ({invoicedOrAdjustedRows.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4 space-y-4">
          {/* Dynamic Date and Status Filters matching Billing & Invoices */}
          <div className="rounded-xl border border-border/70 bg-card p-3 shadow-[var(--shadow-elegant)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative w-full shrink-0 md:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search credit notes, customer or phone…"
                  className="h-10 rounded-full border-border/70 bg-background pl-9 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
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
              cols={2}
              onReset={handleResetFilters}
              customDateRange={
                dateFilter === "custom" && (
                  <>
                    <div className="min-w-[140px] flex-1">
                      <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                        Start Date
                      </label>
                      <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="h-9 w-full bg-background text-xs"
                      />
                    </div>
                    <span className="self-end pb-2 text-xs font-semibold text-muted-foreground">
                      to
                    </span>
                    <div className="min-w-[140px] flex-1">
                      <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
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
              <FilterField label="Credit Note Status">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                    <SelectItem value="Issued">Issued</SelectItem>
                    <SelectItem value="Partially Refunded">Partially Refunded</SelectItem>
                    <SelectItem value="Refund Issued">Refund Issued</SelectItem>
                    <SelectItem value="Refunded">Refunded</SelectItem>
                    <SelectItem value="Partially Settled">Partially Settled</SelectItem>
                    <SelectItem value="Adjusted">Adjusted</SelectItem>
                    <SelectItem value="Invoiced">Invoiced</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Date Period">
                <Select
                  value={dateFilter}
                  onValueChange={(val) => {
                    setDateFilter(val);
                    if (val !== "custom") {
                      setStartDate("");
                      setEndDate("");
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue placeholder="Date Period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Dates</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="yesterday">Yesterday</SelectItem>
                    <SelectItem value="before_yesterday">Before Yesterday</SelectItem>
                    <SelectItem value="this_week">This Week</SelectItem>
                    <SelectItem value="custom">Custom Date</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </FilterExpandablePanel>
          </div>

          <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

          {loading && creditNotes.length === 0 ? (
            <Card className="border-border/70 p-10 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
              <p className="mt-2 text-xs text-muted-foreground">Loading credit notes from database...</p>
            </Card>
          ) : error ? (
            <Card className="border-destructive/30 p-8 text-center">
              <AlertTriangle className="mx-auto h-6 w-6 text-destructive" />
              <p className="mt-2 text-sm font-semibold text-destructive">Failed to load credit notes</p>
              <p className="mt-1 text-xs text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => void refresh()}>
                <RotateCw className="mr-1.5 h-3.5 w-3.5" />
                Retry
              </Button>
            </Card>
          ) : (
            <DataTable
              rows={sortedRows}
              onRowClick={(r) => void handleOpenDetail(r)}
              hideCheckbox={true}
              showSlNo={true}
              columns={[
                {
                  key: "code",
                  header: "CN #",
                  cell: (r) => <span className="font-mono text-xs font-semibold text-primary">{r.code}</span>,
                },
                {
                  key: "customer",
                  header: "Customer",
                  cell: (r) => (
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                          {initials(r.customerName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-foreground">{r.customerName}</div>
                        {r.customerPhone && (
                          <div className="mt-0.5 font-mono text-xs font-medium text-primary/90">
                            {r.customerPhone}
                          </div>
                        )}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "product",
                  header: "Products / Items",
                  cell: (r) => (
                    <div className="max-w-[220px]">
                      <span className="line-clamp-1 font-medium text-foreground/90">{r.itemsSummary}</span>
                      {r.convertedInvoiceNumber && (
                        <span className="mt-0.5 block font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                          Inv: {r.convertedInvoiceNumber}
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  key: "date",
                  header: (
                    <TableSortHeader
                      label="Date"
                      sortKey="issueDate"
                      activeSortBy={sortOrder ? "issueDate" : null}
                      activeSortOrder={sortOrder}
                      onSort={(_key, order) => setSortOrder(order)}
                    />
                  ),
                  cell: (r) => (
                    <span className="tabular-nums text-xs text-muted-foreground">
                      {formatDisplayDate(r.issueDate)}
                    </span>
                  ),
                },
                {
                  key: "amount",
                  header: "Order Value",
                  align: "right",
                  cell: (r) => <div className="font-semibold text-foreground">{inr(r.grandTotal)}</div>,
                },
                {
                  key: "advance",
                  header: "Credit / Advance",
                  align: "right",
                  cell: (r) => (
                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {inr(r.creditAmount)}
                    </div>
                  ),
                },
                {
                  key: "balance",
                  header: "Balance",
                  align: "right",
                  cell: (r) => (
                    <div
                      className={cn(
                        "text-xs font-semibold",
                        r.balancePayable > 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"
                      )}
                    >
                      {inr(r.balancePayable)}
                    </div>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>,
                },
              ]}
            />
          )}
        </TabsContent>

        <TabsContent value="advance" className="mt-3">
          <DataTable
            rows={advanceHeldRows}
            onRowClick={(r) => void handleOpenDetail(r)}
            hideCheckbox={true}
            showSlNo={true}
            columns={[
              {
                key: "code",
                header: "CN #",
                cell: (r) => <span className="font-mono text-xs font-semibold text-primary">{r.code}</span>,
              },
              {
                key: "customer",
                header: "Customer",
                cell: (r) => (
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-foreground">{r.customerName}</div>
                    {r.customerPhone && (
                      <div className="mt-0.5 font-mono text-xs font-medium text-primary/90">
                        {r.customerPhone}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                key: "advance",
                header: "Credit Amount",
                align: "right",
                cell: (r) => <div className="font-semibold text-foreground">{inr(r.creditAmount)}</div>,
              },
              {
                key: "remaining",
                header: "Available Credit",
                align: "right",
                cell: (r) => (
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {inr(r.remainingCredit)}
                  </div>
                ),
              },
              {
                key: "reason",
                header: "Reason",
                cell: (r) => <span className="text-muted-foreground">{r.reason}</span>,
              },
              {
                key: "status",
                header: "Status",
                cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>,
              },
            ]}
          />
        </TabsContent>

        <TabsContent value="invoiced" className="mt-3">
          <DataTable
            rows={invoicedOrAdjustedRows}
            onRowClick={(r) => void handleOpenDetail(r)}
            hideCheckbox={true}
            showSlNo={true}
            columns={[
              {
                key: "code",
                header: "CN #",
                cell: (r) => <span className="font-mono text-xs font-semibold text-primary">{r.code}</span>,
              },
              {
                key: "customer",
                header: "Customer",
                cell: (r) => (
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-foreground">{r.customerName}</div>
                    {r.customerPhone && (
                      <div className="mt-0.5 font-mono text-xs font-medium text-primary/90">
                        {r.customerPhone}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                key: "invoiceNo",
                header: "Invoice #",
                cell: (r) =>
                  r.convertedInvoiceNumber ? (
                    <Link
                      to="/billing/$id"
                      params={{ id: r.convertedSalesOrderId || r.convertedInvoiceNumber }}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {r.convertedInvoiceNumber}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  ),
              },
              {
                key: "amount",
                header: "Invoice Value",
                align: "right",
                cell: (r) => <div className="font-semibold text-foreground">{inr(r.grandTotal)}</div>,
              },
              {
                key: "adjusted",
                header: "Adjusted",
                align: "right",
                cell: (r) => (
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {inr(r.adjustedAmount)}
                  </div>
                ),
              },
              {
                key: "status",
                header: "Status",
                cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>,
              },
            ]}
          />
        </TabsContent>
      </Tabs>

      <GenerateCreditNoteDrawer
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setEditingNote(null);
        }}
        creditNoteToEdit={editingNote}
        onSave={() => void refresh()}
        onConverted={() => void refresh()}
      />

      {/* Detail Sheet */}
      <Sheet open={!!detail} onOpenChange={(v) => { if (!v) setDetail(null); }}>
        <SheetContent
          hideCloseButton
          className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l shadow-2xl"
        >
          {detail && (
            <>
              <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                      {detail.code}
                    </span>
                    <StatusBadge tone={tone(detail.status)}>{detail.status}</StatusBadge>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-foreground truncate">
                    {detail.customerName}
                    {detail.customerPhone ? ` · ${detail.customerPhone}` : ""}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDetail(null)}
                    className="cursor-pointer h-8 text-xs font-medium"
                  >
                    Close
                  </Button>
                </div>
              </div>

              <div className="p-6 space-y-5 flex-1 overflow-y-auto bg-muted/15">
                {detailLoading && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading line items & breakdown...
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-border/70 bg-card p-5 text-sm shadow-2xs">
                  <Field k="Date" v={formatDisplayDate(detail.issueDate)} />
                  <Field
                    k="Type"
                    v={detail.noteType === "direct" ? "Direct Amount (No Product)" : "Product-Based"}
                  />
                  <Field k="Reason" v={detail.reason} />
                  <Field k="GST Mode" v={detail.noteType === "direct" ? "N/A" : detail.gstOption} />
                  <Field k="Payment Mode" v={detail.paymentMode || "—"} />
                  {detail.referenceNo && <Field k="Reference No." v={detail.referenceNo} />}
                  {detail.customerProductDetails && (
                    <div className="col-span-2">
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        Linked Customer Product
                      </div>
                      <div className="font-medium">
                        {detail.customerProductDetails.productName}
                        {detail.customerProductDetails.modelName
                          ? ` (${detail.customerProductDetails.modelName})`
                          : ""}
                        {detail.customerProductDetails.serialNumber
                          ? ` · SN: ${detail.customerProductDetails.serialNumber}`
                          : ""}
                      </div>
                    </div>
                  )}
                  {detail.description && (
                    <div className="col-span-2">
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        Description
                      </div>
                      <div className="text-xs text-foreground">{detail.description}</div>
                    </div>
                  )}
                  {detail.convertedInvoiceNumber && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Linked Invoice</div>
                      <Link
                        to="/billing/$id"
                        params={{ id: detail.convertedSalesOrderId || detail.convertedInvoiceNumber }}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-primary hover:underline"
                      >
                        {detail.convertedInvoiceNumber}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  )}
                </div>

                {detail.items && detail.items.length > 0 && (
                  <Card>
                    <CardContent className="space-y-2 p-4 text-xs">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Line Items ({detail.items.length})
                      </div>
                      {detail.items.map((item) => (
                        <div
                          key={item.creditNoteItemId}
                          className="flex items-center justify-between gap-2 border-b border-border/50 pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">{item.itemName}</p>
                            <p className="text-[11px] text-muted-foreground">
                              Qty {item.quantity} × {inr(item.offerPrice)} · GST {item.gstRate}%
                              {item.hsn ? ` · HSN ${item.hsn}` : ""}
                            </p>
                          </div>
                          <span className="shrink-0 font-semibold tabular-nums">
                            {inr(item.lineTotal)}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardContent className="space-y-1.5 bg-card p-4 text-sm">
                    <Row k="Sub Total" v={inr(detail.subtotalAmount)} />
                    {detail.discountAmount > 0 && (
                      <Row k="Bill Discount" v={`− ${inr(detail.discountAmount)}`} />
                    )}
                    <Row k="Taxable Base" v={inr(detail.taxableAmount)} />
                    <Row k={`GST (${detail.gstOption})`} v={inr(detail.taxAmount)} />
                    <Row k="Order / CN Amount" v={inr(detail.grandTotal)} bold />
                    <Separator />
                    <Row k="Amount Received" v={inr(detail.creditAmount)} />
                    {detail.adjustedAmount > 0 && (
                      <Row k="Adjusted to Invoices" v={inr(detail.adjustedAmount)} />
                    )}
                    {detail.refundedAmount > 0 && (
                      <Row k="Amount Refunded" v={`− ${inr(detail.refundedAmount)}`} />
                    )}
                    {detail.retainedAdvanceAmount > 0 && (
                      <Row k="Retained in Customer Advance" v={inr(detail.retainedAdvanceAmount)} />
                    )}
                    <Row k="Available Refundable Balance" v={inr(detail.remainingCredit)} bold />
                    <Separator />
                    <Row
                      k="Remaining / Unsettled Amount"
                      v={inr(detail.remainingUnsettledAmount ?? detail.balancePayable)}
                      bold
                    />
                  </CardContent>
                </Card>

                {detail.payments && detail.payments.length > 0 && (
                  <Card>
                    <CardContent className="space-y-2 p-4 text-xs">
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span>Deposit Installments ({detail.payments.length})</span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Total: {inr(detail.creditAmount)}
                        </span>
                      </div>
                      {detail.payments.map((p) => (
                        <div
                          key={p.paymentId}
                          className="flex items-center justify-between gap-2 border-b border-border/50 pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-mono font-semibold text-foreground">
                              <span>{p.receiptNumber}</span>
                              <Badge variant="outline" className="text-[10px] font-normal">
                                {p.paymentMode}
                              </Badge>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {formatDisplayDate(p.paymentDate)}
                              {p.referenceNo ? ` · Ref: ${p.referenceNo}` : ""}
                            </div>
                          </div>
                          <span className="shrink-0 font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                            +{inr(p.amount)}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {detail.refundHistory && detail.refundHistory.length > 0 && (
                  <Card>
                    <CardContent className="space-y-2 p-4 text-xs">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Refund & Settlement History ({detail.refundHistory.length})
                      </div>
                      {detail.refundHistory.map((rfd) => (
                        <div
                          key={rfd.refundId}
                          className="flex items-center justify-between gap-2 border-b border-border/50 pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-mono font-semibold text-foreground">
                              <span>{rfd.code}</span>
                              <Badge variant="outline" className="text-[10px]">
                                {rfd.paymentMode}
                              </Badge>
                              {rfd.status === "Reversed" && (
                                <Badge variant="destructive" className="text-[10px]">
                                  Reversed
                                </Badge>
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {formatDisplayDate(rfd.refundDate)}
                              {rfd.referenceNo ? ` · Ref: ${rfd.referenceNo}` : ""}
                              {rfd.retainedToAdvanceAmount > 0
                                ? ` · Retained ${inr(rfd.retainedToAdvanceAmount)} to Advance`
                                : ""}
                            </div>
                          </div>
                          <span
                            className={cn(
                              "shrink-0 font-bold tabular-nums",
                              rfd.status === "Reversed"
                                ? "line-through text-muted-foreground"
                                : "text-emerald-700 dark:text-emerald-400"
                            )}
                          >
                            {inr(rfd.refundAmount)}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {detail.notes && (
                  <div className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
                    {detail.notes}
                  </div>
                )}

                <div className="flex items-center gap-2 rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-info" />
                  Credit notes are GST-compliant and auto-adjust against the linked invoice on conversion.
                </div>

                <div className="flex flex-wrap gap-2">
                  {hasPermission("billing:edit") &&
                    (detail.status === "Draft" || detail.status === "Issued") &&
                    detail.refundedAmount === 0 &&
                    detail.retainedAdvanceAmount === 0 && (
                      <Button
                        variant="outline"
                        className="flex-1 cursor-pointer"
                        onClick={() => handleEditInWizard(detail)}
                      >
                        <FileText className="h-4 w-4" />
                        Edit Details
                      </Button>
                    )}
                  <Button
                    variant="outline"
                    className="flex-1 cursor-pointer"
                    onClick={() => toast.info(`Printing credit note ${detail.code}...`)}
                  >
                    <Printer className="h-4 w-4" />
                    Print
                  </Button>
                  {detail.status !== "Draft" &&
                    detail.status !== "Invoiced" &&
                    detail.status !== "Cancelled" &&
                    detail.remainingCredit > 0 && (
                      <Button
                        variant="outline"
                        className="flex-1 cursor-pointer border-amber-500/50 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                        onClick={() => setRefundTarget(detail)}
                      >
                        <Banknote className="h-4 w-4" />
                        Refund / Return Amount
                      </Button>
                    )}
                  {detail.status === "Draft" && detail.creditAmount === 0 && (
                    <Button
                      variant="outline"
                      disabled={isDeletingDraftId === detail.creditNoteId}
                      className="flex-1 cursor-pointer border-destructive/40 text-destructive hover:bg-destructive/5"
                      onClick={() => setDeleteDraftTarget(detail)}
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete Draft
                    </Button>
                  )}
                  {detail.status === "Draft" && (
                    <Button
                      variant="outline"
                      disabled={isIssuingId === detail.creditNoteId}
                      title={getIssueBlocker(detail) ?? undefined}
                      className="flex-1 cursor-pointer border-primary/40 text-primary"
                      onClick={() => void handleIssueDraft(detail)}
                    >
                      {isIssuingId === detail.creditNoteId ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ReceiptText className="h-4 w-4" />
                      )}
                      Issue Note
                    </Button>
                  )}
                  {detail.noteType !== "direct" &&
                    detail.status !== "Draft" &&
                    detail.status !== "Invoiced" &&
                    detail.status !== "Cancelled" &&
                    detail.status !== "Refunded" &&
                    detail.status !== "Refund Issued" &&
                    Number(detail.grandTotal || 0) - Number(detail.creditAmount || 0) > 0 && (
                      <Button
                        variant="outline"
                        className="flex-1 cursor-pointer border-emerald-500/50 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                        onClick={() => setDepositTarget(detail)}
                      >
                        <BadgeIndianRupee className="h-4 w-4" />
                        Add Deposit
                      </Button>
                    )}
                  {detail.noteType !== "direct" &&
                    detail.status !== "Invoiced" &&
                    detail.status !== "Cancelled" &&
                    detail.status !== "Refunded" &&
                    detail.status !== "Refund Issued" &&
                    detail.status !== "Partially Settled" && (
                      <Button
                        className="flex-1 bg-primary text-white cursor-pointer"
                        onClick={() => setConvertTarget(detail)}
                      >
                        <BadgeIndianRupee className="h-4 w-4" />
                        Generate Invoice
                      </Button>
                    )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AddCreditNoteDepositModal
        open={!!depositTarget}
        onOpenChange={(v) => {
          if (!v) setDepositTarget(null);
        }}
        creditNote={depositTarget}
        companyName={branding?.companyName}
        companyPhone={branding?.companyPhone}
        onSuccess={async (updatedCn) => {
          setDetail(updatedCn);
          await refresh();
        }}
      />

      <ConvertCreditNoteToInvoiceModal
        open={!!convertTarget}
        onOpenChange={(v) => {
          if (!v) setConvertTarget(null);
        }}
        creditNote={convertTarget}
        onSuccess={async (result) => {
          setDetail(result.creditNote);
          await refresh();
        }}
      />

      <RefundCreditNoteModal
        open={!!refundTarget}
        onOpenChange={(v) => {
          if (!v) setRefundTarget(null);
        }}
        creditNote={refundTarget}
        onSuccess={async (result) => {
          setDetail(result.creditNote);
          await refresh();
        }}
      />

      <ConfirmDialog
        open={!!deleteDraftTarget}
        onOpenChange={(v) => {
          if (!v) setDeleteDraftTarget(null);
        }}
        title={deleteDraftTarget ? `Delete Draft ${deleteDraftTarget.code}?` : "Delete Draft?"}
        description="Unfunded draft credit notes will be permanently removed."
        confirmLabel="Delete Draft"
        variant="destructive"
        onConfirm={() => void handleConfirmDeleteDraft()}
      />
    </AppShell>
  );
}
