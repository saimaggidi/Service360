import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { staffService } from "../services/staff.service";
import { getRecentMonthOptions } from "../utils/staff-performance";
import type { StaffOption, StaffType } from "@/types/staff.types";
import type {
  StaffTargetMetricDto,
  TargetMetricDefinition,
} from "@/types/staff-performance.types";

interface EditableMetricRow {
  metricKey: string;
  metricLabel: string;
  unit: "count" | "currency" | "percent";
  description: string;
  defaultTarget: number;
  isActive: boolean;
  targetValue: number;
  weightage: number;
  incentiveNote: string;
}

interface SetStaffTargetsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided, edits targets for this staff member (+ optional peers). */
  staffId?: string;
  staffName?: string;
  staffType: StaffType;
  initialMonth: string;
  catalog: TargetMetricDefinition[];
  existingMetrics?: StaffTargetMetricDto[];
  peers: StaffOption[];
  onSaved: () => void;
}

export function SetStaffTargetsModal({
  open,
  onOpenChange,
  staffId,
  staffName,
  staffType,
  initialMonth,
  catalog,
  existingMetrics,
  peers,
  onSaved,
}: SetStaffTargetsModalProps) {
  const [month, setMonth] = useState(initialMonth);
  const [rows, setRows] = useState<EditableMetricRow[]>([]);
  const [selectedPeerIds, setSelectedPeerIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const monthOptions = getRecentMonthOptions(12);
  const sameTypePeers = peers.filter(
    (p) => p.staffType === staffType && p.id !== staffId,
  );

  useEffect(() => {
    if (!open) return;
    setMonth(initialMonth);
    setSelectedPeerIds([]);

    const existingMap = new Map(
      (existingMetrics ?? []).map((m) => [m.metricKey, m]),
    );

    setRows(
      catalog.map((def, idx) => {
        const existing = existingMap.get(def.metricKey);
        const hasAnyConfigured = (existingMetrics ?? []).some(
          (m) => m.isActive && m.targetValue > 0,
        );
        return {
          metricKey: def.metricKey,
          metricLabel: def.metricLabel,
          unit: def.unit,
          description: def.description,
          defaultTarget: def.defaultTarget,
          isActive: existing
            ? existing.isActive
            : !hasAnyConfigured && idx < 3,
          targetValue: existing ? existing.targetValue : 0,
          weightage: existing ? existing.weightage : 0,
          incentiveNote: existing?.incentiveNote ?? "",
        };
      }),
    );
  }, [open, initialMonth, catalog, existingMetrics]);

  const totalWeightage = rows
    .filter((r) => r.isActive && r.targetValue > 0)
    .reduce((sum, r) => sum + (Number(r.weightage) || 0), 0);

  const handleApplyDefaults = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        targetValue: r.targetValue > 0 ? r.targetValue : r.defaultTarget,
      })),
    );
  };

  const togglePeer = (id: string) => {
    setSelectedPeerIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const handleSave = async () => {
    if (!staffId && selectedPeerIds.length === 0) {
      toast.error(`Select at least one ${staffType} member.`);
      return;
    }

    setSaving(true);
    try {
      const payloadTargets = rows.map((r) => ({
        metricKey: r.metricKey,
        targetValue: Math.max(0, Number(r.targetValue) || 0),
        weightage: Math.min(100, Math.max(0, Number(r.weightage) || 0)),
        incentiveNote: r.incentiveNote.trim() || null,
        isActive: r.isActive,
      }));

      if (staffId) {
        const res = await staffService.upsertStaffTargets(staffId, {
          month,
          targets: payloadTargets,
          applyToStaffIds: selectedPeerIds.length > 0 ? selectedPeerIds : undefined,
        });
        toast.success(
          res.staffIds.length > 1
            ? `Targets saved for ${staffName ?? "staff"} and ${res.staffIds.length - 1} peer(s).`
            : `Monthly targets saved for ${staffName ?? "staff"}.`,
        );
      } else {
        const res = await staffService.bulkAssignTargets({
          month,
          staffType,
          staffIds: selectedPeerIds,
          targets: payloadTargets,
        });
        toast.success(`Targets assigned to ${res.staffIds.length} ${staffType} member(s).`);
      }

      onOpenChange(false);
      onSaved();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to save monthly targets";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] sm:max-h-[90dvh] sm:max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Target className="h-5 w-5 text-primary" />
            {staffId ? `Set Monthly Targets â€” ${staffName ?? ""}` : `Bulk Assign Targets (${staffType})`}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="text-sm text-muted-foreground">
              Configure role-specific KPIs for{" "}
              <Badge variant="secondary" className="mx-1 font-semibold">
                {staffType}
              </Badge>
              . Enable only the metrics this staff member is responsible for.
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border bg-muted/20 p-3">
            <div className="w-full sm:w-auto sm:min-w-[180px] space-y-1">
              <Label className="text-xs font-semibold">Target Month</Label>
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="h-9 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              {totalWeightage > 0 && (
                <Badge
                  variant={totalWeightage === 100 ? "default" : "outline"}
                  className="text-xs"
                >
                  Weightage Total: {totalWeightage}%
                </Badge>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleApplyDefaults}
                className="h-9 cursor-pointer gap-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Fill Suggested Values
              </Button>
            </div>
          </div>

          <div className="space-y-2.5">
            {rows.map((row, idx) => (
              <div
                key={row.metricKey}
                className={`rounded-lg border p-3 transition-colors ${
                  row.isActive ? "border-border bg-card" : "border-border/50 bg-muted/20 opacity-70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Switch
                      checked={row.isActive}
                      onCheckedChange={(checked) =>
                        setRows((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, isActive: checked } : item,
                          ),
                        )
                      }
                    />
                    <div>
                      <div className="text-sm font-semibold">{row.metricLabel}</div>
                      <div className="text-[11px] text-muted-foreground">{row.description}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-32 space-y-1">
                      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Target ({row.unit === "currency" ? "â‚¹" : row.unit === "percent" ? "%" : "Qty"})
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        disabled={!row.isActive}
                        value={row.targetValue}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setRows((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, targetValue: Number.isFinite(val) ? val : 0 } : item,
                            ),
                          );
                        }}
                        className="h-8 text-xs font-semibold tabular-nums"
                      />
                    </div>
                    <div className="w-20 space-y-1">
                      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Weight %
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        disabled={!row.isActive}
                        value={row.weightage}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setRows((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, weightage: Number.isFinite(val) ? val : 0 } : item,
                            ),
                          );
                        }}
                        className="h-8 text-xs tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {sameTypePeers.length > 0 && (
            <div className="rounded-lg border bg-muted/15 p-3">
              <div className="mb-2 flex items-center justify-between">
                <Label className="text-xs font-bold">
                  {staffId
                    ? `Also apply these targets to other ${staffType} members:`
                    : `Select ${staffType} members to assign:`}
                </Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px]"
                    onClick={() => setSelectedPeerIds(sameTypePeers.map((p) => p.id))}
                  >
                    Select All
                  </Button>
                  {selectedPeerIds.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px]"
                      onClick={() => setSelectedPeerIds([])}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
              <div className="grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3">
                {sameTypePeers.map((peer) => {
                  const checked = selectedPeerIds.includes(peer.id);
                  return (
                    <label
                      key={peer.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                        checked
                          ? "border-primary bg-primary/5 font-medium text-primary"
                          : "border-border/70 bg-background hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePeer(peer.id)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      <span className="truncate">{peer.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="cursor-pointer gap-1.5"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Targets
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

