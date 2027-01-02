import { useEffect, useState } from "react";
import { Filter, Search, X } from "lucide-react";
import { FilterToggleButton } from "@/components/shared/FilterExpandablePanel";
import { mastersService } from "@/features/masters/services/masters.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_WORK_QUEUE_FILTERS,
  buildActiveFilterChips,
} from "../../utils/work-queue";
import type { StaffOption } from "@/types/staff.types";
import type {
  WorkQueueDatePreset,
  WorkQueueFilters,
  WorkQueueTab,
} from "@/types/service-work-queue.types";

interface WorkQueueFilterBarProps {
  tab: WorkQueueTab;
  filters: WorkQueueFilters;
  onChange: (updater: (prev: WorkQueueFilters) => WorkQueueFilters) => void;
  fieldAgents: StaffOption[];
  groupByTechnician: boolean;
  onGroupByTechnicianChange: (val: boolean) => void;
}

const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const SERVICE_TYPES = ["Installation", "Repair", "Routine Maintenance", "Inspection", "AMC Visit", "Complaint"];
const WARRANTY_TYPES = ["Warranty", "Out-of-Warranty", "Paid Service", "AMC"];

function toggleArrayValue(arr: string[], val: string): string[] {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

export function WorkQueueFilterBar({
  tab,
  filters,
  onChange,
  fieldAgents,
  groupByTechnician,
  onGroupByTechnicianChange,
}: WorkQueueFilterBarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<Array<{ id: string; name: string }>>([]);
  const chips = buildActiveFilterChips(filters);
  const nonSearchFilterCount = chips.filter((c) => c.key !== "search").length;

  useEffect(() => {
    let active = true;
    mastersService
      .getOptions("product-categories")
      .then((rows) => {
        if (!active || !Array.isArray(rows)) return;
        setCategoryOptions(
          rows
            .filter((r) => r && r.id && r.name)
            .map((r) => ({ id: String(r.id), name: String(r.name) })),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-2.5 rounded-xl border border-border/70 bg-card p-3 shadow-[var(--shadow-elegant)]">
      {/* Row 1: Search + Filter Toggle Button (matches existing UI pattern) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.search}
            maxLength={120}
            onChange={(e) => onChange((p) => ({ ...p, search: e.target.value.slice(0, 120) }))}
            placeholder="Search SR#, customer, technician, equipment, phone…"
            className="h-10 rounded-full border-border/70 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 justify-end">
          <FilterToggleButton
            isOpen={filtersOpen}
            onToggle={() => setFiltersOpen((o) => !o)}
            activeCount={nonSearchFilterCount}
            className="h-9 text-xs"
          />

          {tab === "pending_payment" && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <Switch
                checked={groupByTechnician}
                onCheckedChange={onGroupByTechnicianChange}
              />
              <span>Group by Technician</span>
            </label>
          )}
        </div>
      </div>

      {/* Collapsible Filter Panel */}
      {filtersOpen && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-2.5">

        {/* Priority Multi-select */}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-8 cursor-pointer gap-1.5 text-xs">
              <Filter className="h-3 w-3" />
              Priority
              {filters.priority.length > 0 && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {filters.priority.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-2" align="start">
            <div className="space-y-1">
              {PRIORITIES.map((pr) => (
                <label key={pr} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={filters.priority.includes(pr)}
                    onChange={() =>
                      onChange((p) => ({ ...p, priority: toggleArrayValue(p.priority, pr) }))
                    }
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  <span>{pr}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Technician Multi-select */}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-8 cursor-pointer gap-1.5 text-xs">
              Technician
              {filters.technicianId.length > 0 && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {filters.technicianId.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-2" align="start">
            <div className="max-h-56 space-y-1 overflow-y-auto">
              <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs font-medium hover:bg-muted">
                <input
                  type="checkbox"
                  checked={filters.technicianId.includes("unassigned")}
                  onChange={() =>
                    onChange((p) => ({
                      ...p,
                      technicianId: toggleArrayValue(p.technicianId, "unassigned"),
                    }))
                  }
                  className="h-3.5 w-3.5 accent-primary"
                />
                <span>Unassigned</span>
              </label>
              {fieldAgents.map((agent) => (
                <label
                  key={agent.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={filters.technicianId.includes(agent.id)}
                    onChange={() =>
                      onChange((p) => ({
                        ...p,
                        technicianId: toggleArrayValue(p.technicianId, agent.id),
                      }))
                    }
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  <span className="truncate">{agent.name}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Product Category Multi-select */}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-8 cursor-pointer gap-1.5 text-xs">
              Product Category
              {filters.productCategoryId.length > 0 && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {filters.productCategoryId.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-2" align="start">
            <div className="max-h-56 space-y-1 overflow-y-auto">
              <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs font-medium hover:bg-muted">
                <input
                  type="checkbox"
                  checked={filters.productCategoryId.length === 0}
                  onChange={() =>
                    onChange((p) => ({
                      ...p,
                      productCategoryId: [],
                    }))
                  }
                  className="h-3.5 w-3.5 accent-primary"
                />
                <span>All Product Categories</span>
              </label>
              {categoryOptions.length === 0 ? (
                <div className="px-2 py-1.5 text-xs text-muted-foreground">No categories found</div>
              ) : (
                categoryOptions.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={filters.productCategoryId.includes(cat.id)}
                      onChange={() =>
                        onChange((p) => ({
                          ...p,
                          productCategoryId: toggleArrayValue(p.productCategoryId, cat.id),
                        }))
                      }
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    <span className="truncate">{cat.name}</span>
                  </label>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Service Type Multi-select */}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-8 cursor-pointer gap-1.5 text-xs">
              Service Type
              {filters.serviceType.length > 0 && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {filters.serviceType.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-52 p-2" align="start">
            <div className="space-y-1">
              {SERVICE_TYPES.map((st) => (
                <label key={st} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={filters.serviceType.includes(st)}
                    onChange={() =>
                      onChange((p) => ({
                        ...p,
                        serviceType: toggleArrayValue(p.serviceType, st),
                      }))
                    }
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  <span>{st}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Warranty Type Multi-select */}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-8 cursor-pointer gap-1.5 text-xs">
              Warranty
              {filters.warrantyType.length > 0 && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {filters.warrantyType.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-2" align="start">
            <div className="space-y-1">
              {WARRANTY_TYPES.map((wt) => (
                <label key={wt} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={filters.warrantyType.includes(wt)}
                    onChange={() =>
                      onChange((p) => ({
                        ...p,
                        warrantyType: toggleArrayValue(p.warrantyType, wt),
                      }))
                    }
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  <span>{wt}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Customer Kind (Existing / Guest) */}
        <Select
          value={filters.customerKind}
          onValueChange={(v) =>
            onChange((p) => ({
              ...p,
              customerKind: v as WorkQueueFilters["customerKind"],
            }))
          }
        >
          <SelectTrigger className="h-8 w-[155px] cursor-pointer text-xs">
            <SelectValue placeholder="All Customers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Customers</SelectItem>
            <SelectItem value="existing">Existing Customer</SelectItem>
            <SelectItem value="guest">Guest Customer</SelectItem>
          </SelectContent>
        </Select>

        {/* Date Range Preset */}
        <Select
          value={filters.datePreset}
          onValueChange={(v) =>
            onChange((p) => ({ ...p, datePreset: v as WorkQueueDatePreset }))
          }
        >
          <SelectTrigger className="h-8 w-[140px] cursor-pointer text-xs">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Dates</SelectItem>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="tomorrow">Tomorrow</SelectItem>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="last_7_days">Last 7 Days</SelectItem>
            <SelectItem value="last_30_days">Last 30 Days</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>

        {filters.datePreset === "custom" && (
          <div className="flex items-center gap-1.5">
            <Input
              type="date"
              value={filters.fromDate}
              onChange={(e) => onChange((p) => ({ ...p, fromDate: e.target.value }))}
              className="h-8 w-[130px] text-xs"
            />
            <span className="text-xs text-muted-foreground">→</span>
            <Input
              type="date"
              value={filters.toDate}
              onChange={(e) => onChange((p) => ({ ...p, toDate: e.target.value }))}
              className="h-8 w-[130px] text-xs"
            />
          </div>
        )}

        {/* Area (City or PIN) */}
        <Input
          value={filters.area}
          onChange={(e) => onChange((p) => ({ ...p, area: e.target.value }))}
          placeholder="Area (city / PIN)"
          className="h-8 w-[145px] text-xs"
        />
        </div>
      )}

      {/* Row 2: Tab-specific extra filters */}
      {filtersOpen && (tab === "assigned" ||
        tab === "pending_list" ||
        tab === "pending_payment" ||
        tab === "work_complete" ||
        tab === "cancelled") && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-2.5 text-xs">
          {tab === "assigned" && (
            <>
              <span className="font-semibold text-muted-foreground">Schedule:</span>
              {(
                [
                  { key: "all", label: "All" },
                  { key: "due_today", label: "Due Today" },
                  { key: "upcoming", label: "Upcoming" },
                ] as Array<{ key: WorkQueueFilters["dueWindow"]; label: string }>
              ).map((opt) => (
                <Button
                  key={opt.key}
                  type="button"
                  size="sm"
                  variant={filters.dueWindow === opt.key ? "default" : "outline"}
                  onClick={() => onChange((p) => ({ ...p, dueWindow: opt.key }))}
                  className="h-7 cursor-pointer text-xs"
                >
                  {opt.label}
                </Button>
              ))}
            </>
          )}

          {tab === "pending_list" && (
            <>
              <span className="font-semibold text-muted-foreground">Overdue by:</span>
              {(
                [
                  { key: "all", label: "All" },
                  { key: "1_2_days", label: "1–2 days" },
                  { key: "3_7_days", label: "3–7 days" },
                  { key: "7_plus_days", label: "7+ days" },
                ] as Array<{ key: WorkQueueFilters["overdueAgeBucket"]; label: string }>
              ).map((opt) => (
                <Button
                  key={opt.key}
                  type="button"
                  size="sm"
                  variant={filters.overdueAgeBucket === opt.key ? "destructive" : "outline"}
                  onClick={() => onChange((p) => ({ ...p, overdueAgeBucket: opt.key }))}
                  className="h-7 cursor-pointer text-xs"
                >
                  {opt.label}
                </Button>
              ))}
            </>
          )}

          {tab === "pending_payment" && (
            <>
              <span className="font-semibold text-muted-foreground">Approval Type:</span>
              {(
                [
                  { key: "all", label: "All" },
                  { key: "awaiting_approval", label: "AMC / Warranty (Verify)" },
                  { key: "with_technician", label: "With Technician (Handover)" },
                  { key: "customer_unpaid", label: "Customer Due" },
                  { key: "direct_office", label: "Direct Office" },
                ] as Array<{ key: WorkQueueFilters["paymentSubStatus"]; label: string }>
              ).map((opt) => (
                <Button
                  key={opt.key}
                  type="button"
                  size="sm"
                  variant={filters.paymentSubStatus === opt.key ? "default" : "outline"}
                  onClick={() => onChange((p) => ({ ...p, paymentSubStatus: opt.key }))}
                  className="h-7 cursor-pointer text-xs"
                >
                  {opt.label}
                </Button>
              ))}

              <Select
                value={filters.paymentMode}
                onValueChange={(v) => onChange((p) => ({ ...p, paymentMode: v }))}
              >
                <SelectTrigger className="h-7 w-[125px] cursor-pointer text-xs">
                  <SelectValue placeholder="Mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modes</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Card">Card</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>

              <Button
                type="button"
                size="sm"
                variant={filters.settlementDelayOverLimit ? "destructive" : "outline"}
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    settlementDelayOverLimit: !p.settlementDelayOverLimit,
                  }))
                }
                className="h-7 cursor-pointer text-xs"
              >
                Delayed &gt; 2 days
              </Button>

              <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-medium">
                <Switch
                  checked={groupByTechnician}
                  onCheckedChange={onGroupByTechnicianChange}
                />
                <span>Group by Technician</span>
              </label>
            </>
          )}

          {tab === "work_complete" && (
            <>
              <span className="font-semibold text-muted-foreground">Settled Date:</span>
              <Input
                type="date"
                value={filters.settledFrom}
                onChange={(e) => onChange((p) => ({ ...p, settledFrom: e.target.value }))}
                className="h-7 w-[130px] text-xs"
              />
              <span>→</span>
              <Input
                type="date"
                value={filters.settledTo}
                onChange={(e) => onChange((p) => ({ ...p, settledTo: e.target.value }))}
                className="h-7 w-[130px] text-xs"
              />
              <Input
                value={filters.receivedBy}
                onChange={(e) => onChange((p) => ({ ...p, receivedBy: e.target.value }))}
                placeholder="Received by…"
                className="h-7 w-[150px] text-xs"
              />
            </>
          )}

          {tab === "cancelled" && (
            <>
              <Input
                value={filters.cancelReason}
                onChange={(e) => onChange((p) => ({ ...p, cancelReason: e.target.value }))}
                placeholder="Cancel reason…"
                className="h-7 w-[180px] text-xs"
              />
              <Input
                value={filters.cancelledBy}
                onChange={(e) => onChange((p) => ({ ...p, cancelledBy: e.target.value }))}
                placeholder="Cancelled by…"
                className="h-7 w-[160px] text-xs"
              />
            </>
          )}
        </div>
      )}

      {/* Row 3: Active Filter Chips */}
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {chips.map((chip) => (
            <Badge
              key={chip.key}
              variant="secondary"
              className="gap-1 px-2 py-0.5 text-[11px] font-medium"
            >
              {chip.label}
              <button
                type="button"
                onClick={() => onChange(chip.onRemove)}
                className="ml-0.5 cursor-pointer rounded-full hover:text-destructive"
                aria-label={`Remove ${chip.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(() => DEFAULT_WORK_QUEUE_FILTERS)}
            className="h-6 cursor-pointer px-2 text-[11px] text-primary"
          >
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}
