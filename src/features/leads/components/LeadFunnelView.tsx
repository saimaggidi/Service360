import React, { useState, useMemo, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Kanban,
  Eye,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  SlidersHorizontal,
  RotateCcw,
  Check,
  Phone,
  Copy,
  Calendar,
  ShoppingBag,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatDisplayDate } from "@/lib/date-utils";
import type { LeadApiItem } from "@/types/lead.types";
import type { MasterLookupItem } from "../hooks/useLeads";

export interface LeadFunnelViewProps {
  leads: LeadApiItem[];
  statuses: MasterLookupItem[];
  onStatusChange: (leadId: string, newStatus: MasterLookupItem) => Promise<boolean> | void;
  loading?: boolean;
  onRefresh?: () => void;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export interface FunnelStageConfig {
  id: string;
  name: string;
  color: string;
  code?: string;
  visible: boolean;
}

const FUNNEL_STAGES_STORAGE_KEY = "service360_lead_funnel_stages_config_v2";

export function LeadFunnelView({
  leads,
  statuses,
  onStatusChange,
}: LeadFunnelViewProps) {
  // 1. Build stage columns strictly from live master statuses or live lead records
  const effectiveStages = useMemo(() => {
    if (statuses && statuses.length > 0) {
      return statuses.map((s) => ({
        id: s.id,
        name: s.name,
        color: s.color || "#3B82F6",
        code: s.code,
      }));
    }
    const stagesFromLeads = new Map<string, { id: string; name: string; color: string; code?: string }>();
    leads.forEach((l) => {
      if (l.status && l.status.name) {
        const id = l.status.id || l.status.code || l.status.name;
        if (!stagesFromLeads.has(id)) {
          stagesFromLeads.set(id, {
            id,
            name: l.status.name,
            color: l.status.color || "#3B82F6",
            code: l.status.code,
          });
        }
      }
    });
    if (stagesFromLeads.size > 0) {
      return Array.from(stagesFromLeads.values());
    }
    return [];
  }, [statuses, leads]);

  // 2. Load custom order and visibility from localStorage, reconciling against effective stages
  const [stages, setStages] = useState<FunnelStageConfig[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(FUNNEL_STAGES_STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const validSaved: FunnelStageConfig[] = [];
            parsed.forEach((item: unknown) => {
              if (item && typeof item === "object" && "id" in item && "name" in item) {
                const conf = item as FunnelStageConfig;
                // Only keep if it exists in current effective stages
                const match = effectiveStages.find(
                  (e) =>
                    e.id === String(conf.id) ||
                    e.name.toLowerCase().trim() === String(conf.name).toLowerCase().trim()
                );
                if (match) {
                  validSaved.push({
                    id: match.id,
                    name: match.name,
                    color: match.color || String(conf.color || "#3B82F6"),
                    code: match.code || (conf.code ? String(conf.code) : undefined),
                    visible: conf.visible !== false,
                  });
                }
              }
            });

            // Append any effective stages missing from storage
            effectiveStages.forEach((eff) => {
              if (!validSaved.some((s) => s.id === eff.id)) {
                validSaved.push({ ...eff, visible: true });
              }
            });

            if (validSaved.length > 0) {
              return validSaved;
            }
          }
        }
      } catch (e) {
        console.warn("[LeadFunnelView] Failed to parse saved stage order:", e);
      }
    }

    return effectiveStages.map((s) => ({ ...s, visible: true }));
  });

  // Reconcile if effectiveStages changes (e.g. when Masters finish loading asynchronously)
  useEffect(() => {
    setStages((prev) => {
      const copy: FunnelStageConfig[] = [];
      prev.forEach((p) => {
        const effMatch = effectiveStages.find(
          (e) => e.id === p.id || e.name.toLowerCase().trim() === p.name.toLowerCase().trim()
        );
        if (effMatch) {
          copy.push({
            id: effMatch.id,
            name: effMatch.name,
            color: effMatch.color || p.color,
            code: effMatch.code || p.code,
            visible: p.visible !== false,
          });
        }
      });

      effectiveStages.forEach((eff) => {
        if (!copy.some((c) => c.id === eff.id)) {
          copy.push({ ...eff, visible: true });
        }
      });

      return copy.length > 0 ? copy : effectiveStages.map((s) => ({ ...s, visible: true }));
    });
  }, [effectiveStages]);

  const saveStageConfig = (newStages: FunnelStageConfig[]) => {
    setStages(newStages);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(FUNNEL_STAGES_STORAGE_KEY, JSON.stringify(newStages));
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Drag and Drop State
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);

  // Customize Stages Dialog
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [tempStages, setTempStages] = useState<FunnelStageConfig[]>(stages);

  useEffect(() => {
    if (customizeOpen) {
      setTempStages(stages);
    }
  }, [customizeOpen, stages]);

  // Stage column shifts (1-click move left/right between visible stages)
  const handleMoveColumn = (stageId: string, direction: -1 | 1) => {
    const visibleIdx = visibleStages.findIndex((s) => s.id === stageId);
    if (visibleIdx === -1) return;

    const targetVisibleIdx = visibleIdx + direction;
    if (targetVisibleIdx < 0 || targetVisibleIdx >= visibleStages.length) return;

    const targetStage = visibleStages[targetVisibleIdx];
    const currentIndexInAll = stages.findIndex((s) => s.id === stageId);
    const targetIndexInAll = stages.findIndex((s) => s.id === targetStage.id);

    if (currentIndexInAll === -1 || targetIndexInAll === -1) return;

    const newStages = [...stages];
    const [moved] = newStages.splice(currentIndexInAll, 1);
    newStages.splice(targetIndexInAll, 0, moved);

    saveStageConfig(newStages);
    toast.success(`Moved stage "${moved.name}" ${direction === -1 ? "left" : "right"}`);
  };

  const handleResetStageOrder = () => {
    const reset = effectiveStages.map((s) => ({ ...s, visible: true }));
    saveStageConfig(reset);
    setTempStages(reset);
    toast.info("Funnel stages restored to default master sequence.");
  };

  // Group leads into stages strictly matching Master status IDs or names
  const groupedLeads = useMemo(() => {
    const map = new Map<string, LeadApiItem[]>();
    stages.forEach((st) => map.set(st.id, []));

    const defaultFirstStage = stages[0];

    leads.forEach((lead) => {
      const leadStatusId = lead.status?.id || lead.leadStatusId;
      const leadStatusName = lead.status?.name?.toLowerCase().trim() || "";

      // 1. Strict match by ID
      let matchedStage = stages.find((st) => st.id === leadStatusId);

      // 2. Strict match by Name
      if (!matchedStage && leadStatusName) {
        matchedStage = stages.find((st) => st.name.toLowerCase().trim() === leadStatusName);
      }

      // 3. Match by Code
      if (!matchedStage && lead.status?.code) {
        matchedStage = stages.find(
          (st) => st.code && st.code.toLowerCase() === lead.status!.code!.toLowerCase()
        );
      }

      // 4. Fallback to first stage
      if (!matchedStage && defaultFirstStage) {
        matchedStage = defaultFirstStage;
      }

      if (matchedStage) {
        const currentList = map.get(matchedStage.id) || [];
        currentList.push(lead);
        map.set(matchedStage.id, currentList);
      }
    });

    return map;
  }, [leads, stages]);

  // Hide empty stages by default (empty sections with 0 leads are not displayed)
  const [hideEmptyStages, setHideEmptyStages] = useState(true);

  // Count how many stages currently have 0 leads
  const hiddenEmptyStagesCount = useMemo(() => {
    return stages.filter(
      (st) => st.visible !== false && (groupedLeads.get(st.id) || []).length === 0
    ).length;
  }, [stages, groupedLeads]);

  // Filter visible columns for the board: hide empty sections with 0 leads
  const visibleStages = useMemo(() => {
    return stages.filter((s) => {
      if (s.visible === false) return false;

      // When hideEmptyStages is true (and user is not currently dragging a card to drop)
      if (hideEmptyStages && !draggingLeadId) {
        const stageLeads = groupedLeads.get(s.id) || [];
        if (stageLeads.length > 0) return true;

        // Fallback: If ALL stages have 0 leads, keep the first active stage visible so the board is never blank
        const anyStageHasLeads = Array.from(groupedLeads.values()).some((arr) => arr.length > 0);
        if (!anyStageHasLeads && s.id === stages[0]?.id) return true;

        return false;
      }

      return true;
    });
  }, [stages, hideEmptyStages, draggingLeadId, groupedLeads]);

  // HTML5 Drag and Drop handlers for Leads
  const handleDragStartLead = (e: React.DragEvent, lead: LeadApiItem, stageId: string) => {
    e.dataTransfer.setData("application/json", JSON.stringify({ leadId: lead.id, fromStageId: stageId }));
    e.dataTransfer.effectAllowed = "move";
    setDraggingLeadId(lead.id);
  };

  const handleDragEndLead = () => {
    setDraggingLeadId(null);
    setDragOverColumnId(null);
  };

  const handleDragOverColumn = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColumnId !== stageId) {
      setDragOverColumnId(stageId);
    }
  };

  const handleDropLead = async (e: React.DragEvent, targetStage: FunnelStageConfig) => {
    e.preventDefault();
    setDragOverColumnId(null);
    setDraggingLeadId(null);

    const rawData = e.dataTransfer.getData("application/json");
    if (!rawData) return;

    try {
      const parsed: unknown = JSON.parse(rawData);
      if (!parsed || typeof parsed !== "object") return;
      const leadId = (parsed as { leadId?: string }).leadId;
      if (!leadId) return;

      const lead = leads.find((l) => l.id === leadId);
      if (!lead) return;

      // Skip if already in this stage
      if (
        lead.status?.id === targetStage.id ||
        lead.status?.name?.toLowerCase().trim() === targetStage.name.toLowerCase().trim()
      ) {
        return;
      }

      // Resolve real master status lookup item if available
      const resolvedStatus = statuses.find(
        (s) => s.id === targetStage.id || s.name.toLowerCase().trim() === targetStage.name.toLowerCase().trim()
      ) || {
        id: targetStage.id,
        name: targetStage.name,
        color: targetStage.color,
        code: targetStage.code,
      };

      toast.success(`Moving "${lead.customerName}" → ${resolvedStatus.name}`);
      await onStatusChange(leadId, resolvedStatus);
    } catch (err) {
      console.error("[LeadFunnelView] Drop error:", err);
    }
  };

  const todayMidnight = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t.getTime();
  }, []);

  return (
    <div className="space-y-3">
      {/* ---------------- TOP RIGHT CONTROLS: DOWN OF THE FILTER ---------------- */}
      <div className="flex items-center justify-end gap-2.5">
        {/* Hide Empty Stages Switch */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-xl border bg-card text-xs shadow-2xs select-none h-8 border-border/80">
          <span className="font-semibold text-foreground text-xs">Hide Empty Stages</span>
          {hiddenEmptyStagesCount > 0 && hideEmptyStages && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-mono bg-muted text-muted-foreground">
              {hiddenEmptyStagesCount} hidden
            </Badge>
          )}
          <Switch
            checked={hideEmptyStages}
            onCheckedChange={setHideEmptyStages}
            className="cursor-pointer scale-75"
          />
        </div>

        {/* Customize Stages Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCustomizeOpen(true)}
          className="gap-1.5 font-bold text-xs h-8 cursor-pointer bg-card border-border/80 shadow-2xs hover:bg-muted/40"
          title="Reorder and customize pipeline stages"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
          <span>Customize Stages ({visibleStages.length})</span>
        </Button>
      </div>

      {/* ---------------- HORIZONTAL KANBAN FUNNEL LANES ---------------- */}
      <div className="overflow-x-auto pb-4 pt-1">
        <div className="flex gap-4 min-w-max items-start">
          {visibleStages.map((stage, stageIndex) => {
            const stageLeads = groupedLeads.get(stage.id) || [];
            const stageValue = stageLeads.reduce(
              (sum, l) => sum + (l.estimatedValue || l.catalogMrp || 0),
              0
            );
            const isDragOver = dragOverColumnId === stage.id;

            return (
              <div
                key={stage.id}
                onDragOver={(e) => handleDragOverColumn(e, stage.id)}
                onDragLeave={() => {
                  if (dragOverColumnId === stage.id) setDragOverColumnId(null);
                }}
                onDrop={(e) => handleDropLead(e, stage)}
                className={cn(
                  "w-[310px] shrink-0 rounded-2xl border transition-all duration-200 flex flex-col bg-muted/30 shadow-xs",
                  isDragOver
                    ? "border-primary bg-primary/[0.04] ring-2 ring-primary/30 shadow-md scale-[1.01]"
                    : "border-border/80 hover:border-border"
                )}
              >
                {/* Column Header Deck */}
                <div
                  className="p-3.5 rounded-t-2xl border-b border-border/70 bg-card space-y-2 select-none"
                  style={{ borderTop: `4px solid ${stage.color || "#3B82F6"}` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-offset-1 ring-border"
                        style={{ backgroundColor: stage.color || "#3B82F6" }}
                      />
                      <h4 className="text-xs font-bold text-foreground truncate" title={stage.name}>
                        {stage.name}
                      </h4>
                      <Badge
                        variant="secondary"
                        className="text-[10px] font-black px-1.5 py-0 rounded-full h-5 shrink-0 bg-muted"
                      >
                        {stageLeads.length}
                      </Badge>
                    </div>

                    {/* Column Stage Reorder Controls */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleMoveColumn(stage.id, -1)}
                        disabled={stageIndex === 0}
                        className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-20"
                        title="Move Stage Left"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleMoveColumn(stage.id, 1)}
                        disabled={stageIndex === visibleStages.length - 1}
                        className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-20"
                        title="Move Stage Right"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Stage Metrics Sub-bar */}
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                    <span className="font-medium">Total Value:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      ₹{stageValue.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {/* Column Body / Draggable Cards Lane */}
                <div className="p-2.5 space-y-2.5 min-h-[460px] max-h-[calc(100vh-320px)] overflow-y-auto">
                  {stageLeads.map((lead) => {
                    const isDragging = draggingLeadId === lead.id;
                    const leadValue = lead.estimatedValue || lead.catalogMrp || 0;
                    const isOverdue = lead.nextFollowUpAt && lead.nextFollowUpAt < todayMidnight;
                    const isToday =
                      lead.nextFollowUpAt &&
                      lead.nextFollowUpAt >= todayMidnight &&
                      lead.nextFollowUpAt < todayMidnight + 24 * 60 * 60 * 1000;

                    return (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={(e) => handleDragStartLead(e, lead, stage.id)}
                        onDragEnd={handleDragEndLead}
                        className={cn(
                          "group rounded-xl border bg-card p-3 shadow-2xs hover:shadow-md transition-all duration-150 cursor-grab active:cursor-grabbing relative flex flex-col justify-between gap-2.5",
                          isDragging
                            ? "opacity-35 scale-95 border-dashed border-primary ring-2 ring-primary/40"
                            : "border-border/70 hover:border-primary/40"
                        )}
                      >
                        {/* Card Top Row: Code + Source Badge + Move Menu */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-mono font-bold text-muted-foreground">
                              {lead.code || lead.id.slice(-6)}
                            </span>
                            {lead.source?.name && (
                              <Badge
                                variant="outline"
                                className="text-[9px] px-1.5 py-0 font-medium truncate max-w-[100px] bg-muted/30"
                              >
                                {lead.source.name}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {/* Quick Status Move Dropdown */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer rounded-md opacity-70 group-hover:opacity-100"
                                  title="Quick Move to Stage"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48 text-xs">
                                <DropdownMenuLabel className="text-[10px] uppercase font-bold text-muted-foreground">
                                  Move Lead to Stage
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {stages.map((target) => {
                                  const isCurrent = target.id === stage.id;
                                  return (
                                    <DropdownMenuItem
                                      key={target.id}
                                      disabled={isCurrent}
                                      onClick={() => {
                                        const resolvedStatus = statuses.find(
                                          (s) =>
                                            s.id === target.id ||
                                            s.name.toLowerCase().trim() === target.name.toLowerCase().trim()
                                        ) || {
                                          id: target.id,
                                          name: target.name,
                                          color: target.color,
                                          code: target.code,
                                        };
                                        onStatusChange(lead.id, resolvedStatus);
                                        toast.success(`Moved "${lead.customerName}" → ${resolvedStatus.name}`);
                                      }}
                                      className="cursor-pointer gap-2"
                                    >
                                      <span
                                        className="h-2 w-2 rounded-full shrink-0"
                                        style={{ backgroundColor: target.color || "#3B82F6" }}
                                      />
                                      <span className={cn(isCurrent && "font-bold text-primary")}>
                                        {target.name} {isCurrent && "(Current)"}
                                      </span>
                                    </DropdownMenuItem>
                                  );
                                })}
                              </DropdownMenuContent>
                            </DropdownMenu>

                            <div
                              className="text-muted-foreground/40 group-hover:text-muted-foreground cursor-grab active:cursor-grabbing p-0.5"
                              title="Drag to reorder or move"
                            >
                              <GripVertical className="h-3.5 w-3.5" />
                            </div>
                          </div>
                        </div>

                        {/* Customer Info */}
                        <div className="space-y-0.5">
                          <Link
                            to="/leads/$id"
                            params={{ id: lead.id }}
                            className="font-bold text-xs text-foreground hover:text-primary transition-colors flex items-center gap-1 group/link line-clamp-1"
                          >
                            <span>{lead.customerName}</span>
                            <Eye className="h-3 w-3 opacity-0 group-hover/link:opacity-100 transition-opacity text-primary shrink-0" />
                          </Link>

                          {lead.phone && (
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                              <a
                                href={`tel:${lead.phone}`}
                                className="hover:text-primary transition-colors flex items-center gap-1"
                              >
                                <Phone className="h-3 w-3 text-muted-foreground/70" />
                                <span>{lead.phone}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(lead.phone);
                                  toast.success(`Copied phone: ${lead.phone}`);
                                }}
                                className="opacity-0 group-hover:opacity-100 hover:text-foreground cursor-pointer transition-opacity"
                                title="Copy Phone Number"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Product Requirement */}
                        {lead.productsSummary && (
                          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground bg-muted/40 px-2 py-1 rounded-md border border-border/40">
                            <ShoppingBag className="h-3 w-3 text-primary shrink-0" />
                            <span className="truncate">{lead.productsSummary}</span>
                          </div>
                        )}

                        {/* Card Bottom Row: Value & Next Follow-up */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-xs">
                          <div>
                            <span className="font-mono font-extrabold text-xs text-emerald-600 dark:text-emerald-400">
                              ₹{leadValue.toLocaleString("en-IN")}
                            </span>
                          </div>

                          {lead.nextFollowUpAt && (
                            <div
                              className={cn(
                                "flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded",
                                isOverdue
                                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                                  : isToday
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                                  : "text-muted-foreground"
                              )}
                              title={`Next Follow-up: ${formatDisplayDate(lead.nextFollowUpAt)}`}
                            >
                              <Calendar className="h-3 w-3 shrink-0" />
                              <span>{formatDisplayDate(lead.nextFollowUpAt, { month: "short", day: "numeric" })}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Empty Stage Dropzone */}
                  {stageLeads.length === 0 && (
                    <div
                      className={cn(
                        "h-36 rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-4 text-center transition-all",
                        isDragOver
                          ? "border-primary bg-primary/10 text-primary scale-102"
                          : "border-border/60 text-muted-foreground/60 bg-background/50"
                      )}
                    >
                      <Kanban className="h-5 w-5 mb-1.5 opacity-40" />
                      <span className="text-xs font-semibold">No Leads</span>
                      <span className="text-[10px] mt-0.5 opacity-70">
                        {isDragOver ? "Drop lead here" : "Drag a lead card here"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Ghost lane for revealing empty stages if any are hidden */}
          {hideEmptyStages && hiddenEmptyStagesCount > 0 && !draggingLeadId && (
            <div className="w-[220px] shrink-0 rounded-2xl border-2 border-dashed border-border/70 p-4 flex flex-col items-center justify-center text-center gap-2 bg-muted/10 self-stretch min-h-[460px]">
              <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <SlidersHorizontal className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <h5 className="text-xs font-bold text-foreground">
                  {hiddenEmptyStagesCount} Empty {hiddenEmptyStagesCount === 1 ? "Stage" : "Stages"} Hidden
                </h5>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Only stages with leads are currently visible.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setHideEmptyStages(false)}
                className="h-8 text-xs font-semibold cursor-pointer mt-1 border-border/80 hover:bg-background"
              >
                Show All Stages
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ---------------- CUSTOMIZE STAGES DIALOG ---------------- */}
      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Customize Pipeline Funnel Stages
            </DialogTitle>
            <DialogDescription className="text-xs">
              Change stage order from left to right or toggle stage visibility in the funnel.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 py-2 max-h-[50vh] overflow-y-auto">
            {tempStages.map((stage, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === tempStages.length - 1;
              const leadsCount = (groupedLeads.get(stage.id) || []).length;

              return (
                <div
                  key={stage.id}
                  className="flex items-center justify-between p-2.5 rounded-xl border bg-muted/20 gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: stage.color || "#3B82F6" }}
                    />
                    <div>
                      <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <span>{stage.name}</span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-mono">
                          {leadsCount} leads
                        </Badge>
                      </div>
                      <span className="text-[10px] text-muted-foreground">Position #{idx + 1}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isFirst}
                        onClick={() => {
                          const copy = [...tempStages];
                          const [item] = copy.splice(idx, 1);
                          copy.splice(idx - 1, 0, item);
                          setTempStages(copy);
                        }}
                        className="h-7 w-7 text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-20"
                        title="Move Up / Left"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isLast}
                        onClick={() => {
                          const copy = [...tempStages];
                          const [item] = copy.splice(idx, 1);
                          copy.splice(idx + 1, 0, item);
                          setTempStages(copy);
                        }}
                        className="h-7 w-7 text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-20"
                        title="Move Down / Right"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-1.5 pl-2 border-l border-border/60">
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        {stage.visible ? "Visible" : "Hidden"}
                      </span>
                      <Switch
                        checked={stage.visible}
                        onCheckedChange={(checked) => {
                          setTempStages((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, visible: checked } : s))
                          );
                        }}
                        className="scale-80 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetStageOrder}
              className="h-8 text-xs cursor-pointer mr-auto gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Default
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCustomizeOpen(false)}
              className="h-8 text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                saveStageConfig(tempStages);
                setCustomizeOpen(false);
                toast.success("Pipeline stages sequence updated successfully!");
              }}
              className="h-8 text-xs font-bold gap-1 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Save Pipeline Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
