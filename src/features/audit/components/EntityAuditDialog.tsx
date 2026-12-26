import { useEffect, useMemo, useState } from "react";
import { getActiveUser, hasPermission, isAdministrator, type PermissionKey } from "@/lib/permissions";
import { StatusBadge } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDisplayDateTime } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { History, Loader2 } from "lucide-react";
import { auditService, type AuditLogDto } from "../services/audit.service";

function formatAuditTime(epochSeconds: number): string {
  if (!epochSeconds) return "—";
  return new Date(epochSeconds * 1000).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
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

function humanizeKey(key: string): string {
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
      return formatAuditTime(Math.floor(val / 1000));
    }
    if (isDateKey && val > 1_000_000_000 && val < 5_000_000_000) {
      return formatAuditTime(val);
    }
    return String(val);
  }
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "string") {
    if (UUID_PATTERN.test(val.trim())) return "—";
    if (/(date|at|time)$/i.test(key) && !Number.isNaN(Date.parse(val))) {
      return formatDisplayDateTime(val);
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
        return formatted === "—" ? null : `${humanizeKey(k)}: ${formatted}`;
      })
      .filter(Boolean)
      .slice(0, 6);
    return summary.length > 0 ? summary.join(", ") : "—";
  }
  return String(val);
}

export interface EntityAuditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityType: string;
  entityId: string;
  entityLabel?: string;
}

export function EntityAuditDialog({
  open,
  onOpenChange,
  entityType,
  entityId,
  entityLabel,
}: EntityAuditDialogProps) {
  const [items, setItems] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!entityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await auditService.list({ entityType, entityId, limit: 50 });
      const payload = (res as unknown as { data?: typeof res })?.data ?? res;
      const list = Array.isArray(payload?.items) ? payload.items : [];
      setItems(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load audit history");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && entityId) {
      void load();
    }
  }, [open, entityType, entityId]);

  // Chronological order (oldest -> newest) so columns progress left to right: Created | Update 1 | Latest
  const timeline = useMemo(() => {
    const sorted = [...items].sort(
      (a, b) => Number(a.createdDate || 0) - Number(b.createdDate || 0),
    );
    const seen = new Set<string>();
    return sorted.filter((evt) => {
      const key = evt.id
        ? evt.id
        : `${evt.action}|${evt.entityId || evt.entityLabel}|${evt.createdDate}|${evt.actorUserId || evt.actorName}|${evt.description}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [items]);

  const fieldKeys = useMemo(() => {
    const keySet = new Set<string>();
    for (const evt of timeline) {
      const obj = evt.newValue && typeof evt.newValue === "object" ? evt.newValue : {};
      for (const k of Object.keys(obj)) {
        if (
          !/(Ids?|_(id|ids))$/.test(k) &&
          k !== "id" &&
          k !== "receiptAttached" &&
          k !== "idempotencyKey" &&
          k !== "idempotency_key"
        ) {
          keySet.add(k);
        }
      }
    }
    return Array.from(keySet).filter((k) =>
      timeline.some((evt) => {
        const obj = evt.newValue && typeof evt.newValue === "object" ? evt.newValue : {};
        return formatDiffValue(obj[k], k) !== "—";
      }),
    );
  }, [timeline]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[85dvh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <span>Audit History — {UUID_PATTERN.test((entityLabel || entityId || "").trim()) ? entityType : (entityLabel || entityId)}</span>
            {!loading && <StatusBadge tone="muted">{timeline.length}</StatusBadge>}
          </DialogTitle>
          <DialogDescription>
            Side-by-side timeline of initial values and every subsequent update. Scroll horizontally to view all revisions.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
          {error && (
            <div className="flex items-center justify-between rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-destructive">
              <span>{error}</span>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => void load()}>
                Retry
              </Button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Loading audit history...</span>
            </div>
          ) : timeline.length === 0 ? (
            <div className="rounded-md border border-dashed p-8 text-center text-muted-foreground">
              No audit history recorded for this document yet.
            </div>
          ) : (
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full min-w-max text-left text-[11px] border-collapse">
                <thead className="bg-muted/60 border-b">
                  <tr>
                    <th className="sticky left-0 z-10 bg-muted/95 p-2.5 font-semibold border-r min-w-[150px]">
                      Field
                    </th>
                    {timeline.map((evt, idx) => {
                      const isFirst = idx === 0;
                      const isLast = idx === timeline.length - 1 && timeline.length > 1;
                      const headerLabel = isFirst
                        ? "Initial / Previous"
                        : isLast
                          ? "New Value"
                          : `Update #${idx}`;
                      return (
                        <th key={evt.id} className="p-2.5 font-semibold border-r last:border-r-0 min-w-[180px] align-top">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge tone={evt.severity}>{headerLabel}</StatusBadge>
                          </div>
                          <div className="mt-1 font-normal text-[10px] text-muted-foreground truncate max-w-[180px]">
                            {evt.actorName}
                          </div>
                          <div className="font-mono font-normal text-[10px] text-muted-foreground">
                            {formatAuditTime(evt.createdDate)}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {fieldKeys.map((key) => {
                    const values = timeline.map((evt) => {
                      const obj = evt.newValue && typeof evt.newValue === "object" ? evt.newValue : {};
                      return formatDiffValue(obj[key], key);
                    });
                    return (
                      <tr key={key} className="hover:bg-muted/20">
                        <td className="sticky left-0 z-10 bg-card p-2 font-medium border-r">
                          {humanizeKey(key)}
                        </td>
                        {values.map((val, idx) => {
                          const prev = idx > 0 ? values[idx - 1] : val;
                          const changed = idx > 0 && val !== prev;
                          return (
                            <td
                              key={`${key}-${timeline[idx].id}`}
                              className={cn(
                                "p-2 font-mono border-r last:border-r-0",
                                changed
                                  ? "bg-amber-50/80 dark:bg-amber-950/25 font-semibold text-primary"
                                  : "text-foreground",
                              )}
                            >
                              {val === "[REDACTED]" ? (
                                <span className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-[10px] italic font-normal text-muted-foreground">
                                  Redacted
                                </span>
                              ) : (
                                val
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export interface EntityAuditButtonProps {
  entityType: string;
  entityId: string;
  entityLabel?: string;
  size?: "sm" | "default" | "icon";
  className?: string;
}

export function EntityAuditButton({
  entityType,
  entityId,
  entityLabel,
  size = "sm",
  className,
}: EntityAuditButtonProps) {
  const [open, setOpen] = useState(false);

  const canSeeAudit =
    isAdministrator() ||
    (hasPermission("audit:view" as PermissionKey) &&
      (getActiveUser().permissions ?? []).some((p) => p.endsWith(":edit")));

  if (!canSeeAudit) {
    return null;
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={size}
        onClick={() => setOpen(true)}
        className={className ?? "gap-1.5 cursor-pointer"}
        title="View Audit History"
      >
        <History className="h-3.5 w-3.5" />
        {size !== "icon" && <span>Audit</span>}
      </Button>
      <EntityAuditDialog
        open={open}
        onOpenChange={setOpen}
        entityType={entityType}
        entityId={entityId}
        entityLabel={entityLabel}
      />
    </>
  );
}
