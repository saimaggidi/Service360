import { Fragment, useMemo, useState } from "react";
import { hasPermission } from "@/lib/permissions";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Phone,
  Users,
} from "lucide-react";
import { PaginationBar, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type { WorkQueueItemDto } from "@/types/service-work-queue.types";

interface PendingApprovalStaffSummaryTableProps {
  items: WorkQueueItemDto[];
  loading: boolean;
  canSettleOrReopen: boolean;
  onOpenApproval: (item: WorkQueueItemDto) => void;
  onOpenSr: (item: WorkQueueItemDto) => void;
}

interface StaffApprovalGroup {
  key: string;
  technicianId: string | null;
  staffName: string;
  items: WorkQueueItemDto[];
  invoiceCount: number;
  totalBilling: number;
  staffCollected: number;
  directOffice: number;
  pendingHandover: number;
  customerDue: number;
}

function formatInr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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

function getItemStatusMeta(item: WorkQueueItemDto): { label: string; tone: StatusTone } {
  if (item.paymentStatus === "awaiting_approval") return { label: "Verify Work", tone: "info" };
  if (item.paymentStatus === "direct_office") return { label: "Direct Office", tone: "info" };
  if (item.paymentStatus === "with_technician") return { label: "With Technician", tone: "warning" };
  if (item.paymentStatus === "customer_unpaid") return { label: "Customer Due", tone: "destructive" };
  return { label: "Pending Approval", tone: "info" };
}

export function PendingApprovalStaffSummaryTable({
  items,
  loading,
  canSettleOrReopen,
  onOpenApproval,
  onOpenSr,
}: PendingApprovalStaffSummaryTableProps) {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());
  const [staffPage, setStaffPage] = useState(1);
  const [staffPageSize, setStaffPageSize] = useState(10);
  const [childPageMap, setChildPageMap] = useState<Record<string, { page: number; size: number }>>({});

  const { groups, totals } = useMemo(() => {
    const map = new Map<string, StaffApprovalGroup>();

    for (const item of items) {
      const key = item.technicianId ?? "unassigned";
      const staffName = item.technicianName?.trim() || "Unassigned / Direct Office";
      const existing = map.get(key) ?? {
        key,
        technicianId: item.technicianId,
        staffName,
        items: [],
        invoiceCount: 0,
        totalBilling: 0,
        staffCollected: 0,
        directOffice: 0,
        pendingHandover: 0,
        customerDue: 0,
      };

      const billing = Math.max(0, Number(item.totalCharges || 0));
      const directOffice = Math.max(0, Number(item.directOfficeAmount || 0));
      const staffCollected = Math.max(0, Number(item.amountCollected || 0) - directOffice);
      const handedOver = Math.max(
        Number(item.officeVerifiedCash || 0),
        Number(item.cashHandedOver || 0),
      );
      const pendingHandover = Math.max(0, staffCollected - handedOver);
      const customerDue = Math.max(0, Number(item.amountDue || 0));

      existing.items.push(item);
      existing.invoiceCount += 1;
      existing.totalBilling += billing;
      existing.staffCollected += staffCollected;
      existing.directOffice += directOffice;
      existing.pendingHandover += pendingHandover;
      existing.customerDue += customerDue;

      map.set(key, existing);
    }

    const sorted = Array.from(map.values()).sort((a, b) => {
      if (b.pendingHandover !== a.pendingHandover) return b.pendingHandover - a.pendingHandover;
      if (b.invoiceCount !== a.invoiceCount) return b.invoiceCount - a.invoiceCount;
      return a.staffName.localeCompare(b.staffName);
    });

    const summary = sorted.reduce(
      (acc, g) => ({
        staffCount: acc.staffCount + 1,
        invoiceCount: acc.invoiceCount + g.invoiceCount,
        totalBilling: acc.totalBilling + g.totalBilling,
        staffCollected: acc.staffCollected + g.staffCollected,
        directOffice: acc.directOffice + g.directOffice,
        pendingHandover: acc.pendingHandover + g.pendingHandover,
        customerDue: acc.customerDue + g.customerDue,
      }),
      {
        staffCount: 0,
        invoiceCount: 0,
        totalBilling: 0,
        staffCollected: 0,
        directOffice: 0,
        pendingHandover: 0,
        customerDue: 0,
      },
    );

    return { groups: sorted, totals: summary };
  }, [items]);

  const toggleExpanded = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (loading && items.length === 0) {
    return (
      <div className="space-y-2 rounded-xl border bg-card p-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-muted/50" />
        ))}
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <Card>
        <CardContent className="py-14 text-center text-sm text-muted-foreground">
          No pending approval invoices found for any staff member.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Top Staff Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Staff Pending</div>
          <div className="mt-0.5 text-lg font-bold tabular-nums">{totals.staffCount}</div>
        </div>
        <div className="rounded-xl border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Invoices to Approve</div>
          <div className="mt-0.5 text-lg font-bold tabular-nums">{totals.invoiceCount}</div>
        </div>
        <div className="rounded-xl border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Total Billing</div>
          <div className="mt-0.5 text-lg font-bold tabular-nums">
            {formatInr(totals.totalBilling)}
          </div>
        </div>
        <div className="rounded-xl border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Staff Collected</div>
          <div className="mt-0.5 text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatInr(totals.staffCollected)}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 px-3.5 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
            Need to Handover
          </div>
          <div className="mt-0.5 text-lg font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {formatInr(totals.pendingHandover)}
          </div>
        </div>
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-destructive">Customer Due</div>
          <div className="mt-0.5 text-lg font-bold tabular-nums text-destructive">
            {formatInr(totals.customerDue)}
          </div>
        </div>
      </div>

      {/* Collapsible Staff Summary Table */}
      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b bg-muted/40 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-3" />
              <th className="px-3 py-3">Staff Member</th>
              <th className="px-3 py-3 text-center">Invoices to Approve</th>
              <th className="px-3 py-3 text-right">Billing Amount</th>
              <th className="px-3 py-3 text-right">Collected by Staff</th>
              <th className="px-3 py-3 text-right">Need to Handover</th>
              <th className="px-3 py-3 text-right">Customer Due</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {groups
              .slice((staffPage - 1) * staffPageSize, staffPage * staffPageSize)
              .map((group) => {
              const isExpanded = expandedKeys.has(group.key);
              const childPaging = childPageMap[group.key] ?? { page: 1, size: 10 };
              const pagedGroupItems = group.items.slice(
                (childPaging.page - 1) * childPaging.size,
                childPaging.page * childPaging.size,
              );
              return (
                <Fragment key={group.key}>
                  <tr
                    onClick={() => toggleExpanded(group.key)}
                    className={cn(
                      "cursor-pointer transition-colors hover:bg-muted/35",
                      isExpanded && "bg-primary/4 hover:bg-primary/6",
                    )}
                  >
                    <td className="px-3 py-3 text-muted-foreground">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border bg-background">
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                          {getInitials(group.staffName)}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{group.staffName}</div>
                          <div className="text-[11px] text-muted-foreground">
                            Click to {isExpanded ? "collapse" : "view"} {group.invoiceCount}{" "}
                            {group.invoiceCount === 1 ? "service" : "services"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <Badge variant="secondary" className="font-mono font-semibold">
                        {group.invoiceCount}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">
                      {formatInr(group.totalBilling)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatInr(group.staffCollected)}
                      </div>
                      {group.directOffice > 0 && (
                        <div className="text-[10px] text-muted-foreground">
                          + Direct {formatInr(group.directOffice)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span
                        className={cn(
                          "font-bold",
                          group.pendingHandover > 0
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatInr(group.pendingHandover)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span
                        className={cn(
                          "font-bold",
                          group.customerDue > 0
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatInr(group.customerDue)}
                      </span>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-muted/20">
                      <td colSpan={7} className="p-3 sm:px-6 sm:py-4">
                        <div className="rounded-xl border bg-background shadow-xs overflow-hidden">
                          <div className="flex items-center justify-between border-b bg-muted/40 px-3.5 py-2">
                            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                              <Users className="h-3.5 w-3.5 text-primary" />
                              <span>
                                {group.staffName} — Pending Approval Service Invoices (
                                {group.invoiceCount})
                              </span>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="border-b bg-muted/25 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                <tr>
                                  <th className="px-3 py-2">SR / Category</th>
                                  <th className="px-3 py-2">Customer &amp; Equipment</th>
                                  <th className="px-3 py-2">Completed</th>
                                  <th className="px-3 py-2 text-right">Billing</th>
                                  <th className="px-3 py-2 text-right">Collected</th>
                                  <th className="px-3 py-2 text-right">Handover</th>
                                  <th className="px-3 py-2 text-right">Cust. Due</th>
                                  <th className="px-3 py-2">Status</th>
                                  <th className="px-3 py-2 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y">
                                {pagedGroupItems.map((item) => {
                                  const billing = Math.max(0, Number(item.totalCharges || 0));
                                  const direct = Math.max(0, Number(item.directOfficeAmount || 0));
                                  const collected = Math.max(
                                    0,
                                    Number(item.amountCollected || 0) - direct,
                                  );
                                  const handedOver = Math.max(
                                    Number(item.officeVerifiedCash || 0),
                                    Number(item.cashHandedOver || 0),
                                  );
                                  const handoverPending = Math.max(0, collected - handedOver);
                                  const due = Math.max(0, Number(item.amountDue || 0));
                                  const statusMeta = getItemStatusMeta(item);

                                  return (
                                    <tr
                                      key={item.id}
                                      onClick={() => onOpenSr(item)}
                                      className="cursor-pointer transition-colors hover:bg-muted/30"
                                    >
                                      <td className="px-3 py-2.5">
                                        <div className="font-mono font-bold text-primary">
                                          {item.srNumber}
                                        </div>
                                        <div className="text-[11px] text-muted-foreground">
                                          {item.serviceCategory}
                                        </div>
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="font-medium text-foreground">
                                            {item.customerName}
                                          </span>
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
                                        {item.customerPhone && (
                                          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                            <Phone className="h-2.5 w-2.5" />
                                            {item.customerPhone}
                                          </div>
                                        )}
                                        {(item.equipment || item.productCategoryName) && (
                                          <div className="text-[11px] text-muted-foreground truncate max-w-[240px]">
                                            {item.equipment || item.serviceCategory}
                                            {item.productCategoryName ? ` · ${item.productCategoryName}` : ""}
                                          </div>
                                        )}
                                      </td>
                                      <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                                        {item.completedDate
                                          ? formatDisplayDate(item.completedDate)
                                          : formatDisplayDate(item.scheduledDate)}
                                      </td>
                                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                                        {formatInr(billing)}
                                      </td>
                                      <td className="px-3 py-2.5 text-right tabular-nums">
                                        <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                                          {formatInr(collected)}
                                        </div>
                                        {direct > 0 && (
                                          <div className="text-[10px] text-muted-foreground">
                                            Direct {formatInr(direct)}
                                          </div>
                                        )}
                                      </td>
                                      <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span
                                          className={cn(
                                            "font-semibold",
                                            handoverPending > 0
                                              ? "text-amber-600 dark:text-amber-400"
                                              : "text-muted-foreground",
                                          )}
                                        >
                                          {formatInr(handoverPending)}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span
                                          className={cn(
                                            "font-semibold",
                                            due > 0
                                              ? "text-destructive"
                                              : "text-muted-foreground",
                                          )}
                                        >
                                          {formatInr(due)}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <StatusBadge tone={statusMeta.tone}>
                                          {statusMeta.label}
                                        </StatusBadge>
                                      </td>
                                      <td
                                        className="px-3 py-2.5 text-right"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <div className="inline-flex items-center gap-1">
                                          {canSettleOrReopen &&
                                            hasPermission("services:approve") &&
                                            item.approvalStatus !== "approved" && (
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
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                          {group.items.length > 10 && (
                            <PaginationBar
                              compact
                              currentPage={childPaging.page}
                              pageSize={childPaging.size}
                              totalItems={group.items.length}
                              pageSizeOptions={[10, 25, 50, 100]}
                              onPageChange={(nextPage) =>
                                setChildPageMap((prev) => ({
                                  ...prev,
                                  [group.key]: { ...childPaging, page: nextPage },
                                }))
                              }
                              onPageSizeChange={(nextSize) =>
                                setChildPageMap((prev) => ({
                                  ...prev,
                                  [group.key]: { page: 1, size: nextSize },
                                }))
                              }
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {groups.length > 0 && (
          <PaginationBar
            currentPage={staffPage}
            pageSize={staffPageSize}
            totalItems={groups.length}
            pageSizeOptions={[10, 25, 50, 100]}
            onPageChange={setStaffPage}
            onPageSizeChange={(size) => {
              setStaffPageSize(size);
              setStaffPage(1);
            }}
          />
        )}
      </div>
    </div>
  );
}
