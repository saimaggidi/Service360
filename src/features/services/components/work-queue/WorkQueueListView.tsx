import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Phone,
  UserPlus,
} from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  TableSortHeader,
  compareSortValues,
  type TableSortOrder,
} from "@/components/shared";
import { formatDateTimeParts, formatDisplayDate } from "@/lib/date-utils";
import type {
  WorkQueueItemDto,
  WorkQueueSortBy,
  WorkQueueTab,
} from "@/types/service-work-queue.types";

interface WorkQueueListViewProps {
  tab: WorkQueueTab;
  items: WorkQueueItemDto[];
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  sortBy: WorkQueueSortBy;
  sortOrder?: TableSortOrder;
  onToggleSort: (col: WorkQueueSortBy) => void;
  onSetSort?: (col: WorkQueueSortBy, order: TableSortOrder) => void;
  groupByTechnician: boolean;
  canSettleOrReopen: boolean;
  onOpenSr: (item: WorkQueueItemDto) => void;
  onAssign: (ids: string[], mode: "assign" | "reassign") => void;
  onReschedule: (ids: string[]) => void;
  onMarkReceived: (ids: string[], meta?: { techName: string; items: WorkQueueItemDto[] }) => void;
  onOpenApproval: (item: WorkQueueItemDto) => void;
}

function priorityTone(p: string): StatusTone {
  switch (p) {
    case "Critical":
      return "destructive";
    case "High":
      return "warning";
    case "Medium":
      return "info";
    default:
      return "info";
  }
}

function coverageBadgeMeta(warrantyType?: string | null): { label: string; className: string } | null {
  const raw = (warrantyType || "").trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower.includes("amc")) {
    return {
      label: "AMC",
      className: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
    };
  }
  if (lower.includes("out-of-warranty") || lower.includes("out of warranty")) {
    return {
      label: "Out-of-Warranty",
      className: "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
    };
  }
  if (lower.includes("warranty")) {
    return {
      label: "Warranty",
      className: "border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
    };
  }
  if (lower.includes("paid")) {
    return {
      label: "Paid",
      className: "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
    };
  }
  return {
    label: raw,
    className: "border-border bg-muted text-muted-foreground",
  };
}

function workStatusLabel(item: WorkQueueItemDto): { label: string; tone: StatusTone } {
  if (item.workStatus === "unassigned") return { label: "Unassigned", tone: "warning" };
  if (item.workStatus === "in_progress") {
    return { label: "In Progress", tone: "success" };
  }
  if (item.workStatus === "assigned") {
    return { label: "Assigned", tone: "info" };
  }
  if (item.workStatus === "work_completed") {
    if (item.paymentStatus === "awaiting_approval") {
      return { label: "Verify Work", tone: "info" };
    }
    if (item.paymentStatus === "direct_office") {
      return { label: "Direct Office", tone: "info" };
    }
    if (item.paymentStatus === "with_technician") {
      return { label: "With Technician", tone: "warning" };
    }
    if (item.paymentStatus === "customer_unpaid") {
      return { label: "Customer Due", tone: "destructive" };
    }
    if (item.approvalStatus === "pending") {
      return { label: "Pending Approval", tone: "info" };
    }
    return { label: "Work Complete", tone: "success" };
  }
  return { label: "Cancelled", tone: "destructive" };
}

export function WorkQueueListView({
  tab,
  items,
  total,
  page,
  totalPages,
  onPageChange,
  sortBy,
  sortOrder = "asc",
  onToggleSort,
  onSetSort,
  groupByTechnician,
  canSettleOrReopen,
  onOpenSr,
  onAssign,
  onReschedule,
  onMarkReceived,
  onOpenApproval,
}: WorkQueueListViewProps) {

  const grouped = useMemo(() => {
    if (!groupByTechnician || tab !== "pending_payment") return null;
    const map = new Map<string, { techName: string; items: WorkQueueItemDto[]; totalAmt: number }>();
    for (const item of items) {
      const key = item.technicianId ?? "unassigned";
      const existing = map.get(key) ?? {
        techName: item.technicianName || "Unassigned / Direct",
        items: [],
        totalAmt: 0,
      };
      existing.items.push(item);
      existing.totalAmt += item.amountCollected || item.amountDue || 0;
      map.set(key, existing);
    }
    return Array.from(map.entries());
  }, [groupByTechnician, tab, items]);

  const renderRowActions = (item: WorkQueueItemDto) => (
    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      {item.workStatus === "unassigned" && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onAssign([item.id], "assign")}
          className="h-7 cursor-pointer gap-1 px-2 text-[11px]"
        >
          <UserPlus className="h-3 w-3" />
          Assign
        </Button>
      )}
      {(item.workStatus === "assigned" || item.workStatus === "in_progress") && (
        <>
          {item.customerPhone && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              asChild
              className="h-7 w-7"
              title={`Call ${item.customerPhone}`}
            >
              <a href={`tel:${item.customerPhone}`}>
                <Phone className="h-3.5 w-3.5 text-primary" />
              </a>
            </Button>
          )}
        </>
      )}
      {item.workStatus === "work_completed" &&
        item.approvalStatus !== "approved" &&
        (item.approvalStatus === "pending" ||
          item.paymentStatus === "awaiting_approval" ||
          item.paymentStatus === "with_technician" ||
          item.paymentStatus === "customer_unpaid" ||
          item.paymentStatus === "direct_office") &&
        canSettleOrReopen && (
          <Button
            type="button"
            size="sm"
            onClick={() => onOpenApproval(item)}
            className="h-7 cursor-pointer gap-1 px-2 text-[11px]"
          >
            <CheckCircle2 className="h-3 w-3" />
            Verify &amp; Approve
          </Button>
        )}
      {tab !== "pending_payment" && (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={() => onOpenSr(item)}
          className="h-7 w-7 cursor-pointer"
          title="Open SR"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );

  const renderTable = (rawRows: WorkQueueItemDto[]) => {
    const toEpoch = (item: WorkQueueItemDto): number => {
      const sr = item as WorkQueueItemDto & {
        approvedAt?: number | string | null;
        approvalDate?: number | string | null;
        completedAt?: number | string | null;
        completedDate?: number | string | null;
      };
      const raw = sr.approvedAt ?? sr.approvalDate ?? sr.completedAt ?? sr.completedDate ?? null;
      if (!raw) return 0;
      if (typeof raw === "number") return raw > 1_000_000_000_000 ? raw : raw * 1000;
      const ms = new Date(raw).getTime();
      return Number.isNaN(ms) ? 0 : ms;
    };

    const rows =
      tab === "work_complete"
        ? [...rawRows].sort((a, b) => toEpoch(b) - toEpoch(a))
        : sortBy === "scheduledDate"
          ? [...rawRows].sort((a, b) =>
              compareSortValues(a.scheduledDate, b.scheduledDate, sortOrder, "date"),
            )
          : rawRows;
    return (
    <>
      {/* Desktop Table (>= 768px) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b bg-muted/40 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onToggleSort("srNumber")}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                >
                  SR# <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-2.5">Customer &amp; Equipment</th>
              <th className="px-3 py-2.5">Created</th>
              <th className="px-3 py-2.5">
                {tab === "pending_payment" || tab === "work_complete" ? (
                  "Completed"
                ) : (
                  <TableSortHeader
                    label="Schedule"
                    sortKey="scheduledDate"
                    activeSortBy={sortBy}
                    activeSortOrder={sortOrder}
                    onSort={(_k, order) => onSetSort?.("scheduledDate", order)}
                  />
                )}
              </th>
              <th className="px-3 py-2.5">Status / Due</th>
              <th className="px-3 py-2.5">
                {tab === "work_complete" ? (
                  "Approved"
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleSort("priority")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                  >
                    Priority <ArrowUpDown className="h-3 w-3" />
                  </button>
                )}
              </th>
              <th className="px-3 py-2.5">Technician</th>
              {tab === "pending_payment" && (
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => onToggleSort("amountDue")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                  >
                    Amount <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              )}
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => {
              const st = workStatusLabel(item);
              return (
                <tr
                  key={item.id}
                  onClick={() => onOpenSr(item)}
                  className={cn(
                    "cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/25",
                    item.isSettlementDelayed && "bg-destructive/5",
                  )}
                >
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono font-bold text-primary">
                    {item.srNumber}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-foreground">{item.customerName}</span>
                      {item.isGuest && (
                        <Badge
                          variant="outline"
                          className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs whitespace-nowrap"
                        >
                          Guest Customer
                        </Badge>
                      )}
                      {(() => {
                        const cov = coverageBadgeMeta(item.warrantyType);
                        return cov ? (
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold leading-none whitespace-nowrap",
                              cov.className,
                            )}
                          >
                            {cov.label}
                          </span>
                        ) : null;
                      })()}
                    </div>
                    <div className="max-w-[240px] truncate text-[11px] text-muted-foreground">
                      {item.equipment || item.serviceCategory}
                      {item.productCategoryName ? ` · ${item.productCategoryName}` : ""}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    {(() => {
                      if (!item.createdDate) return <span className="text-muted-foreground">—</span>;
                      const { date, time } = formatDateTimeParts(item.createdDate);
                      return (
                        <>
                          <div className="font-medium">{date}</div>
                          {time && (
                            <div className="text-[11px] text-muted-foreground">{time}</div>
                          )}
                        </>
                      );
                    })()}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    {tab === "pending_payment" || tab === "work_complete" ? (
                      (() => {
                        const sr = item as typeof item & {
                          completedAt?: number | string | null;
                          closureTimestamp?: number | null;
                          completedDate?: string | number | null;
                        };
                        const raw =
                          sr.completedAt ?? sr.closureTimestamp ?? sr.completedDate ?? null;
                        if (!raw) return <span className="text-muted-foreground">—</span>;
                        const { date, time } = formatDateTimeParts(raw);
                        return (
                          <>
                            <div className="font-medium">{date}</div>
                            {time && (
                              <div className="text-[11px] text-muted-foreground">{time}</div>
                            )}
                          </>
                        );
                      })()
                    ) : (
                      <>
                        <div className="font-medium">{formatDisplayDate(item.scheduledDate)}</div>
                        <div className="text-[11px] text-muted-foreground">{item.scheduledSlot}</div>
                      </>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      {item.overdue && item.overdueLabel && (
                        <Badge variant="destructive" className="gap-1 text-[10px]">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {item.overdueLabel}
                        </Badge>
                      )}
                      {!item.overdue && item.dueToday && (
                        <Badge variant="secondary" className="text-[10px]">
                          Due Today
                        </Badge>
                      )}
                      {item.settlementDelayDays > 0 &&
                        item.approvalStatus !== "approved" &&
                        (item.approvalStatus === "pending" ||
                          item.paymentStatus === "awaiting_approval" ||
                          item.paymentStatus === "with_technician" ||
                          item.paymentStatus === "customer_unpaid" ||
                          item.paymentStatus === "direct_office") && (
                          <span
                            className={cn(
                              "text-[10px] font-semibold",
                              item.isSettlementDelayed
                                ? "text-destructive"
                                : "text-muted-foreground",
                            )}
                          >
                            {item.settlementDelayDays}d settlement delay
                          </span>
                        )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    {tab === "work_complete" ? (
                      (() => {
                        const sr = item as typeof item & {
                          approvedAt?: number | string | null;
                          approvalDate?: number | string | null;
                          approvedByName?: string | null;
                          approvedBy?: string | null;
                          verifiedBy?: string | null;
                        };
                        const raw = sr.approvedAt ?? sr.approvalDate ?? null;
                        const approver = sr.approvedByName || sr.approvedBy || sr.verifiedBy || null;
                        if (!raw && !approver) return <span className="text-muted-foreground">—</span>;
                        const parts = raw ? formatDateTimeParts(raw) : null;
                        return (
                          <>
                            <div className="font-medium">{parts ? parts.date : "—"}</div>
                            {parts?.time && (
                              <div className="text-[11px] text-muted-foreground">{parts.time}</div>
                            )}
                            {approver && (
                              <div className="text-[11px] font-medium text-primary/90">
                                By: {approver}
                              </div>
                            )}
                          </>
                        );
                      })()
                    ) : (
                      <StatusBadge tone={priorityTone(item.priority)}>{item.priority}</StatusBadge>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    {item.technicianName ? (
                      <span className="font-medium">{item.technicianName}</span>
                    ) : (
                      <span className="text-muted-foreground">Unassigned</span>
                    )}
                  </td>
                  {tab === "pending_payment" && (() => {
                    const paidToOffice =
                      Number(item.officeVerifiedCash || item.cashHandedOver || 0) +
                      Number(item.directOfficeAmount || 0);
                    const techPending = Number(item.cashShortfall || 0);
                    return (
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                        <div className="font-semibold text-foreground">
                          Bill: ₹{Number(item.totalCharges || item.amountCollected || item.amountDue || 0).toLocaleString("en-IN")}
                        </div>
                        <div className="text-[10px] text-muted-foreground space-x-1.5">
                          <span>
                            Cust Paid: ₹{Number(item.amountCollected || 0).toLocaleString("en-IN")}
                          </span>
                          {paidToOffice > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              · Office Paid: ₹{paidToOffice.toLocaleString("en-IN")}
                            </span>
                          )}
                          {techPending > 0 && (
                            <span className="text-amber-600 dark:text-amber-400 font-semibold">
                              · Tech Pending: ₹{techPending.toLocaleString("en-IN")}
                            </span>
                          )}
                          {Number(item.amountDue || 0) > 0 && (
                            <span className="text-destructive font-semibold">
                              · Due: ₹{Number(item.amountDue).toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                        {techPending > 0 && item.shortfallReason && (
                          <div className="text-[10px] text-amber-700 dark:text-amber-300 truncate max-w-[220px] ml-auto">
                            {item.shortfallReason}
                          </div>
                        )}
                      </td>
                    );
                  })()}
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    {renderRowActions(item)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List (< 768px) */}
      <div className="space-y-2.5 p-3 md:hidden">
        {rows.map((item) => {
          const st = workStatusLabel(item);
          return (
            <div
              key={item.id}
              onClick={() => onOpenSr(item)}
              className={cn(
                "cursor-pointer rounded-xl border bg-card p-3 shadow-xs",
                item.isSettlementDelayed && "border-destructive/50 bg-destructive/5",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs font-bold text-primary">{item.srNumber}</span>
                <div className="flex items-center gap-1.5">
                  <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                  <StatusBadge tone={priorityTone(item.priority)}>{item.priority}</StatusBadge>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="font-semibold">{item.customerName}</span>
                {(() => {
                  const cov = coverageBadgeMeta(item.warrantyType);
                  return cov ? (
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold leading-none whitespace-nowrap",
                        cov.className,
                      )}
                    >
                      {cov.label}
                    </span>
                  ) : null;
                })()}
              </div>
              <div className="text-xs text-muted-foreground">
                {item.serviceCategory} · {item.equipment || item.warrantyType}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {formatDisplayDate(item.scheduledDate)} · {item.scheduledSlot}
                </span>
                <span>{item.technicianName || "Unassigned"}</span>
              </div>
              {item.overdue && item.overdueLabel && (
                <Badge variant="destructive" className="mt-2 text-[10px]">
                  {item.overdueLabel}
                </Badge>
              )}
              <div className="mt-2.5 flex justify-end border-t pt-2">
                {renderRowActions(item)}
              </div>
            </div>
          );
        })}
      </div>
    </>
    );
  };

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <Card className="border-border/70">
          <CardContent className="py-14 text-center text-sm text-muted-foreground">
            No service calls match the selected tab and filters.
          </CardContent>
        </Card>
      ) : grouped ? (
        <div className="space-y-4">
          {grouped.map(([key, grp]) => {
            const settleableItems = grp.items.filter(
              (i) => i.approvalStatus !== "approved",
            );
            return (
              <Card key={key} className="overflow-hidden border-border/70">
                <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span>{grp.techName}</span>
                    <Badge variant="secondary">{grp.items.length} calls</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums">
                      Total: ₹{grp.totalAmt.toLocaleString("en-IN")}
                    </span>
                    {canSettleOrReopen && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={settleableItems.length === 0}
                        onClick={() =>
                          onMarkReceived(
                            settleableItems.map((i) => i.id),
                            { techName: grp.techName, items: settleableItems },
                          )
                        }
                        className="h-7 cursor-pointer text-xs"
                      >
                        Settle All ({settleableItems.length})
                      </Button>
                    )}
                  </div>
                </div>
                <CardContent className="p-0">{renderTable(grp.items)}</CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden border-border/70">
          <CardContent className="p-0">{renderTable(items)}</CardContent>
        </Card>
      )}

      {/* Server Pagination (25 / page) */}
      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
          <span>
            Showing page {page} of {Math.max(1, totalPages)} ({total} total calls)
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="h-7 cursor-pointer gap-1 px-2.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-7 cursor-pointer gap-1 px-2.5 text-xs"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
