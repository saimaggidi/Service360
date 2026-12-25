import { useEffect, useState } from "react";
import { hasPermission, type PermissionKey } from "@/lib/permissions";
import { StatusBadge } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
    return val
      .map((item) => {
        if (!item || typeof item !== "object") return String(item);
        const obj = item as Record<string, unknown>;
        const label =
          (typeof obj.itemName === "string" && obj.itemName) ||
          (typeof obj.productName === "string" && obj.productName) ||
          (typeof obj.name === "string" && obj.name) ||
          (typeof obj.sku === "string" && obj.sku) ||
          "Item";
        const qty = obj.quantity ?? obj.qty;
        return qty !== undefined ? `${label} (Qty: ${String(qty)})` : label;
      })
      .join(", ");
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const label =
      (typeof obj.name === "string" && obj.name) ||
      (typeof obj.itemName === "string" && obj.itemName) ||
      (typeof obj.code === "string" && obj.code);
    if (label) return label;
    return "Updated details";
  }
  return String(val);
}

function getDiffRows(entry: AuditLogDto) {
  const oldObj = entry.oldValue && typeof entry.oldValue === "object" ? entry.oldValue : {};
  const newObj = entry.newValue && typeof entry.newValue === "object" ? entry.newValue : {};
  const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).filter(
    (key) => !/Id$/i.test(key) && key !== "id" && key !== "receiptAttached",
  );
  return keys
    .map((key) => ({
      field: key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()),
      oldValue: formatDiffValue(oldObj[key], key),
      newValue: formatDiffValue(newObj[key], key),
    }))
    .filter((row) => row.oldValue !== "—" || row.newValue !== "—");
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
      setItems(Array.isArray(payload?.items) ? payload.items : []);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85dvh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <span>Audit History — {entityLabel || entityId}</span>
            {!loading && <StatusBadge tone="muted">{items.length}</StatusBadge>}
          </DialogTitle>
          <DialogDescription>
            Creation, edit, and status change history recorded for this document.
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
          ) : items.length === 0 ? (
            <div className="rounded-md border border-dashed p-8 text-center text-muted-foreground">
              No audit history recorded for this document yet.
            </div>
          ) : (
            items.map((evt) => {
              const rows = getDiffRows(evt);
              return (
                <div key={evt.id} className="rounded-lg border border-border/70 bg-card p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone={evt.severity}>{evt.action}</StatusBadge>
                      <span className="font-semibold text-foreground">{evt.actorName}</span>
                      {evt.actorRole && (
                        <span className="text-muted-foreground">({evt.actorRole})</span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatAuditTime(evt.createdDate)}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{evt.description}</p>
                  {rows.length > 0 && (
                    <div className="rounded border overflow-hidden">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-muted/50 border-b">
                          <tr>
                            <th className="p-1.5 font-semibold">Field</th>
                            <th className="p-1.5 font-semibold">Previous</th>
                            <th className="p-1.5 font-semibold">New</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {rows.map((r) => (
                            <tr key={r.field}>
                              <td className="p-1.5 font-medium">{r.field}</td>
                              <td className="p-1.5 font-mono text-muted-foreground">{r.oldValue}</td>
                              <td className="p-1.5 font-mono text-foreground">{r.newValue}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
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

  if (!hasPermission("audit:view" as PermissionKey)) {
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
