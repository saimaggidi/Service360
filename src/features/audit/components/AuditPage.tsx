import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import {
  ActiveFilterChips,
  FilterExpandablePanel,
  FilterField,
  FilterToggleButton,
  formatFilterDateLabel,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Eye,
  FileClock,
  Fingerprint,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { useAudit } from "../hooks/useAudit";
import type { AuditLogDto } from "../services/audit.service";
import { EntityAuditDialog } from "./EntityAuditDialog";

const INVOICE_ENTITY_TYPES = new Set([
  "invoice",
  "sales_order",
  "service_invoice",
  "purchase_order",
  "credit_note",
  "expense",
]);

function getEpochRange(preset: string, startDate: string, endDate: string) {
  const now = new Date();
  const startOfDay = (d: Date) =>
    Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 1000);
  const endOfDay = (d: Date) => startOfDay(d) + 86399;

  if (preset === "today") return { fromDate: startOfDay(now), toDate: endOfDay(now) };
  if (preset === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return { fromDate: startOfDay(y), toDate: endOfDay(y) };
  }
  if (preset === "this_week") {
    const w = new Date(now);
    w.setDate(w.getDate() - 7);
    return { fromDate: startOfDay(w), toDate: endOfDay(now) };
  }
  if (preset === "this_month") {
    const m = new Date(now.getFullYear(), now.getMonth(), 1);
    return { fromDate: startOfDay(m), toDate: endOfDay(now) };
  }
  if (preset === "custom") {
    return {
      fromDate: startDate ? startOfDay(new Date(startDate)) : undefined,
      toDate: endDate ? endOfDay(new Date(endDate)) : undefined,
    };
  }
  return { fromDate: undefined, toDate: undefined };
}

function formatTimestamp(epochSeconds: number): string {
  if (!epochSeconds) return "—";
  return new Date(epochSeconds * 1000).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const FIELD_LABEL_OVERRIDES: Record<string, string> = {
  sparePartName: "Spare Part",
  staffName: "Staff Member",
  technicianName: "Technician",
  assignedAgent: "Assigned Agent",
  productName: "Product",
  customerName: "Customer",
  supplierName: "Supplier",
  roleName: "Security Role",
  paymentMode: "Payment Mode",
  taxName: "Tax",
  brandName: "Brand",
  categoryName: "Category",
  unitName: "Unit",
  locationName: "Location",
  referralName: "Referral",
  serviceType: "Service Type",
  serviceRequests: "Service Requests",
  invoices: "Invoices",
  salesOrders: "Sales Orders",
  productNames: "Products",
  sparePartNames: "Spare Parts",
  staffNames: "Staff Members",
  leads: "Leads",
  customers: "Customers",
};

function humanizeFieldKey(key: string): string {
  if (FIELD_LABEL_OVERRIDES[key]) return FIELD_LABEL_OVERRIDES[key];
  return key
    .replace(/_/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (s) => s.toUpperCase());
}

function formatDiffValue(val: unknown, key = ""): string {
  if (val === undefined || val === null || val === "") return "—";
  if (typeof val === "number") {
    const isDateKey = /(date|at|time)$/i.test(key);
    if (isDateKey && val > 1_000_000_000_000 && val < 5_000_000_000_000) {
      return formatTimestamp(Math.floor(val / 1000));
    }
    if (isDateKey && val > 1_000_000_000 && val < 5_000_000_000) {
      return formatTimestamp(val);
    }
    return String(val);
  }
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "string") {
    if (UUID_PATTERN.test(val.trim())) return "—";
    if (/(date|at|time)$/i.test(key) && !Number.isNaN(Date.parse(val))) {
      return new Date(val).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }
    return val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "None";
    const formatted = val
      .map((item) => {
        if (typeof item === "string" && UUID_PATTERN.test(item.trim())) return null;
        if (!item || typeof item !== "object") return String(item);
        const obj = item as Record<string, unknown>;
        const label =
          (typeof obj.itemName === "string" && obj.itemName) ||
          (typeof obj.productName === "string" && obj.productName) ||
          (typeof obj.sparePartName === "string" && obj.sparePartName) ||
          (typeof obj.name === "string" && obj.name) ||
          (typeof obj.sku === "string" && obj.sku) ||
          (typeof obj.paymentMode === "string" && obj.paymentMode) ||
          (typeof obj.metricLabel === "string" && obj.metricLabel) ||
          "Item";
        const qty = obj.quantity ?? obj.qty;
        const amount = obj.amount ?? obj.totalAmount ?? obj.lineTotal;
        if (qty !== undefined) return `${label} (Qty: ${String(qty)})`;
        if (amount !== undefined) return `${label}: ₹${String(amount)}`;
        return label;
      })
      .filter((v): v is string => Boolean(v));
    return formatted.length > 0 ? formatted.join(", ") : "—";
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const label =
      (typeof obj.name === "string" && obj.name) ||
      (typeof obj.itemName === "string" && obj.itemName) ||
      (typeof obj.code === "string" && obj.code);
    if (label) return label;
    const summary = Object.entries(obj)
      .filter(([k, v]) => !/(Ids?|_(id|ids))$/.test(k) && v !== null && v !== undefined && v !== "")
      .map(([k, v]) => {
        const formatted = formatDiffValue(v, k);
        return formatted === "—" ? null : `${humanizeFieldKey(k)}: ${formatted}`;
      })
      .filter(Boolean)
      .slice(0, 6);
    return summary.length > 0 ? summary.join(", ") : "—";
  }
  return String(val);
}

function getDeltaRows(entry: AuditLogDto) {
  const oldObj = entry.oldValue && typeof entry.oldValue === "object" ? entry.oldValue : {};
  const newObj = entry.newValue && typeof entry.newValue === "object" ? entry.newValue : {};
  const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).filter(
    (key) => !/(Ids?|_(id|ids))$/.test(key) && key !== "id" && key !== "receiptAttached",
  );
  return keys
    .map((key) => ({
      field: humanizeFieldKey(key),
      oldValue: formatDiffValue(oldObj[key], key),
      newValue: formatDiffValue(newObj[key], key),
    }))
    .filter((row) => row.oldValue !== "—" || row.newValue !== "—");
}

export function AuditPage() {
  const [q, setQ] = useState("");
  const [moduleFilter, setModuleFilter] = useState("All");
  const [actionFilter, setActionFilter] = useState("All");
  const [actorFilter, setActorFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<AuditLogDto | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const { fromDate, toDate } = useMemo(
    () => getEpochRange(datePreset, startDate, endDate),
    [datePreset, startDate, endDate],
  );

  const { items, overview, options, totalElements, totalPages, loading, error, refetch } =
    useAudit({
      page,
      limit: pageSize,
      search: q.trim() || undefined,
      module: moduleFilter,
      action: actionFilter,
      actorUserId: actorFilter,
      severity: severityFilter,
      status: statusFilter,
      fromDate,
      toDate,
    });

  const activeFilterCount =
    (moduleFilter !== "All" ? 1 : 0) +
    (actionFilter !== "All" ? 1 : 0) +
    (actorFilter !== "All" ? 1 : 0) +
    (severityFilter !== "All" ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setQ("");
    setModuleFilter("All");
    setActionFilter("All");
    setActorFilter("All");
    setSeverityFilter("All");
    setStatusFilter("All");
    setDatePreset("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (moduleFilter !== "All") {
      chips.push({
        id: "module",
        label: "Category",
        value: moduleFilter,
        onRemove: () => {
          setModuleFilter("All");
          setPage(1);
        },
      });
    }
    if (actionFilter !== "All") {
      chips.push({
        id: "action",
        label: "Action",
        value: actionFilter,
        onRemove: () => {
          setActionFilter("All");
          setPage(1);
        },
      });
    }
    if (actorFilter !== "All") {
      const actor = options.actors.find((a) => a.actorUserId === actorFilter);
      chips.push({
        id: "actor",
        label: "Staff / Actor",
        value: actor?.name || actorFilter,
        onRemove: () => {
          setActorFilter("All");
          setPage(1);
        },
      });
    }
    if (severityFilter !== "All") {
      chips.push({
        id: "severity",
        label: "Severity",
        value: severityFilter,
        onRemove: () => {
          setSeverityFilter("All");
          setPage(1);
        },
      });
    }
    if (statusFilter !== "All") {
      chips.push({
        id: "status",
        label: "Status",
        value: statusFilter,
        onRemove: () => {
          setStatusFilter("All");
          setPage(1);
        },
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
          setPage(1);
        },
      });
    }
    return chips;
  }, [
    moduleFilter,
    actionFilter,
    actorFilter,
    severityFilter,
    statusFilter,
    datePreset,
    startDate,
    endDate,
    options.actors,
  ]);

  const dedupedItems = useMemo(() => {
    const seen = new Set<string>();
    return items.filter((evt) => {
      const key = evt.id
        ? evt.id
        : `${evt.module}|${evt.action}|${evt.entityId || evt.entityLabel}|${evt.createdDate}|${evt.actorUserId || evt.actorName}|${evt.description}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [items]);

  const deltaRows = selectedEvent ? getDeltaRows(selectedEvent) : [];

  return (
    <AppShell
      title="Audit Trail"
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="gap-1.5 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Events"
          value={String(overview?.total ?? totalElements)}
          icon={History}
          tone="primary"
        />
        <StatCard
          label="Today's Activity"
          value={String(overview?.todayCount ?? 0)}
          icon={FileClock}
          tone="info"
        />
        <StatCard
          label="Alerts & Failures"
          value={String(overview?.failedOrAlertCount ?? 0)}
          icon={ShieldAlert}
          tone="destructive"
        />
        <StatCard
          label="Active Actors"
          value={String(overview?.uniqueActors ?? 0)}
          icon={Fingerprint}
          tone="success"
        />
      </div>

      <div className="mt-4 rounded-xl border border-border/70 bg-card p-3 shadow-[var(--shadow-elegant)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search actor, entity, description..."
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
            />
          </div>
          <FilterToggleButton
            isOpen={showFilters}
            onToggle={() => setShowFilters((v) => !v)}
            activeCount={activeFilterCount}
          />
        </div>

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
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 bg-background text-xs"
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
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 bg-background text-xs"
                  />
                </div>
              </>
            )
          }
        >
          <FilterField label="Date Range">
            <Select
              value={datePreset}
              onValueChange={(v) => {
                setDatePreset(v);
                if (v !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-background text-xs">
                <SelectValue placeholder="All Dates" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="this_week">Last 7 Days</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Category / Module">
            <Select
              value={moduleFilter}
              onValueChange={(v) => {
                setModuleFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-background text-xs">
                <SelectValue placeholder="All Modules" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Modules</SelectItem>
                {options.modules.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Staff / Actor">
            <Select
              value={actorFilter}
              onValueChange={(v) => {
                setActorFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-background text-xs">
                <SelectValue placeholder="All Staff" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Staff</SelectItem>
                {options.actors
                  .filter((a) => a.actorUserId)
                  .map((a) => (
                    <SelectItem key={a.actorUserId!} value={a.actorUserId!}>
                      {a.name}
                      {a.role ? ` (${a.role})` : ""}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Action Type">
            <Select
              value={actionFilter}
              onValueChange={(v) => {
                setActionFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-background text-xs">
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Actions</SelectItem>
                {options.actions.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Severity">
            <Select
              value={severityFilter}
              onValueChange={(v) => {
                setSeverityFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-background text-xs">
                <SelectValue placeholder="All Severities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Severities</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="destructive">Critical / Error</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Status">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                <SelectItem value="Success">Success</SelectItem>
                <SelectItem value="Failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      <div className="mt-4 space-y-2">
        {error && (
          <div className="flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-xs text-destructive">
            <span>{error}</span>
            <Button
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
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading audit logs...</span>
          </div>
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="py-14 text-center text-sm text-muted-foreground">
              No audit log events found for the selected filters.
            </CardContent>
          </Card>
        ) : (
          <>
            {dedupedItems.map((evt) => (
              <Card
                key={evt.id}
                className="transition-colors hover:bg-muted/20 cursor-pointer"
                onClick={() => {
                  setSelectedEvent(evt);
                  setShowRawJson(false);
                }}
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarFallback className="text-xs font-semibold">
                        {evt.actorName
                          .split(" ")
                          .map((p) => p[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm">{evt.actorName}</span>
                        {evt.actorRole && (
                          <span className="text-[11px] text-muted-foreground">
                            · {evt.actorRole}
                          </span>
                        )}
                        <StatusBadge tone={evt.severity}>{evt.action}</StatusBadge>
                        <StatusBadge tone="muted">{evt.module}</StatusBadge>
                        {(evt.action === "Updated" || evt.action === "Edited") &&
                          [
                            "invoice",
                            "sales_order",
                            "service_invoice",
                            "purchase_order",
                            "credit_note",
                            "expense",
                          ].includes(evt.entityType) && (
                            <StatusBadge tone="destructive">Invoice Edited</StatusBadge>
                          )}
                        {evt.status === "Failed" && (
                          <StatusBadge tone="destructive">Failed</StatusBadge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{evt.description}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground font-mono">
                        {evt.entityLabel && <span>{evt.entityLabel}</span>}
                        {evt.ipAddress && <span>IP: {evt.ipAddress}</span>}
                        <span>{formatTimestamp(evt.createdDate)}</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 gap-1 text-xs cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> Inspect
                  </Button>
                </CardContent>
              </Card>
            ))}

            {totalElements > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span>
                    Page {page} of {totalPages} ({totalElements} events)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span>Rows:</span>
                    <Select
                      value={String(pageSize)}
                      onValueChange={(v) => {
                        setPageSize(Number(v));
                        setPage(1);
                      }}
                    >
                      <SelectTrigger className="h-8 w-[72px] bg-background text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <EntityAuditDialog
        open={!!selectedEvent && INVOICE_ENTITY_TYPES.has(selectedEvent.entityType)}
        onOpenChange={(o) => !o && setSelectedEvent(null)}
        entityType={selectedEvent?.entityType || ""}
        entityId={selectedEvent?.entityId || selectedEvent?.entityLabel || ""}
        entityLabel={selectedEvent?.entityLabel || selectedEvent?.entityId || undefined}
      />

      <Dialog
        open={!!selectedEvent && !INVOICE_ENTITY_TYPES.has(selectedEvent.entityType)}
        onOpenChange={(o) => !o && setSelectedEvent(null)}
      >
        <DialogContent className="sm:max-w-2xl max-h-[88dvh] flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <UserRound className="h-4 w-4 text-primary" />
              <span>{selectedEvent?.entityLabel || selectedEvent?.entityType}</span>
              {selectedEvent && (
                <StatusBadge tone={selectedEvent.severity}>{selectedEvent.action}</StatusBadge>
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedEvent?.actorName}
              {selectedEvent?.actorRole ? ` (${selectedEvent.actorRole})` : ""} ·{" "}
              {selectedEvent ? formatTimestamp(selectedEvent.createdDate) : ""}
            </DialogDescription>
          </DialogHeader>

          {selectedEvent && (
            <div className="flex-1 overflow-y-auto space-y-4 text-xs pr-1">
              <p className="rounded-md bg-muted/40 p-3">{selectedEvent.description}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <div className="text-muted-foreground">Module</div>
                  <div className="font-semibold">{selectedEvent.module}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Status</div>
                  <div className="font-semibold">{selectedEvent.status}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">IP Address</div>
                  <div className="font-mono">{selectedEvent.ipAddress || "—"}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Entity ID</div>
                  <div className="font-mono truncate">
                    {selectedEvent.entityLabel || selectedEvent.entityId || "—"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-semibold">Change Diff</span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => setShowRawJson((v) => !v)}
                >
                  {showRawJson ? "Show Table Diff" : "Show Raw JSON"}
                </Button>
              </div>

              {showRawJson ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <pre className="overflow-auto rounded-md bg-muted p-3 text-[11px]">
                    {JSON.stringify(selectedEvent.oldValue, null, 2) || "null"}
                  </pre>
                  <pre className="overflow-auto rounded-md bg-muted p-3 text-[11px]">
                    {JSON.stringify(selectedEvent.newValue, null, 2) || "null"}
                  </pre>
                </div>
              ) : deltaRows.length > 0 ? (
                <div className="rounded-md border overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 border-b">
                      <tr>
                        <th className="p-2 font-semibold">Field</th>
                        {(selectedEvent.action === "Updated" || selectedEvent.action === "Edited") && (
                          <th className="p-2 font-semibold">Previous Value</th>
                        )}
                        <th className="p-2 font-semibold">
                          {selectedEvent.action === "Updated" || selectedEvent.action === "Edited"
                            ? "New Value"
                            : "Value"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {deltaRows.map((row) => {
                        const isEdit =
                          selectedEvent.action === "Updated" || selectedEvent.action === "Edited";
                        const changed = isEdit && row.oldValue !== "—" && row.oldValue !== row.newValue;
                        return (
                          <tr
                            key={row.field}
                            className={cn(changed && "bg-amber-50/70 dark:bg-amber-950/20")}
                          >
                            <td className="p-2 font-medium">{row.field}</td>
                            {isEdit && (
                              <td className="p-2 font-mono text-muted-foreground">
                                {row.oldValue === "[REDACTED]" ? (
                                  <span className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-[10px] italic text-muted-foreground">
                                    Redacted
                                  </span>
                                ) : (
                                  row.oldValue
                                )}
                              </td>
                            )}
                            <td
                              className={cn(
                                "p-2 font-mono",
                                changed ? "font-semibold text-primary" : "text-foreground",
                              )}
                            >
                              {row.newValue === "[REDACTED]" ? (
                                <span className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-[10px] italic font-normal text-muted-foreground">
                                  Redacted
                                </span>
                              ) : (
                                row.newValue
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-md border p-4 text-center text-muted-foreground">
                  No field-level diff recorded for this event.
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
