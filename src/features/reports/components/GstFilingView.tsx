import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FilterExpandablePanel,
  FilterField,
  FilterToggleButton,
} from "@/components/shared";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { formatInrCurrency } from "@/features/sales/utils/sales-analytics";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type {
  GstBundleDetailDto,
  GstBundleDto,
  GstFilingStatus,
  GstInvoiceRowDto,
  GstSegment,
} from "@/types/gst-filing.types";
import { gstFilingService } from "../services/gst-filing.service";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileCheck2,
  Loader2,
  PackageCheck,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";

type GstTabKey = "all" | "b2b" | "b2c" | "due" | "month" | "bundles";
type GstPeriodPreset =
  | "all"
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "this_fy"
  | "last_fy"
  | "month_pick"
  | "custom";

const GST_PERIOD_OPTIONS: Array<{ value: GstPeriodPreset; label: string }> = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_fy", label: "This FY (Apr–Mar)" },
  { value: "last_fy", label: "Last FY" },
  { value: "month_pick", label: "Specific Month" },
  { value: "custom", label: "Custom Date" },
  { value: "all", label: "All Time" },
];

function getIstParts(date = new Date()): { year: number; month: number; day: number } {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m, day: d };
}

function istStartSec(isoDate: string): number {
  return Math.floor(new Date(`${isoDate}T00:00:00+05:30`).getTime() / 1000);
}

function istEndSec(isoDate: string): number {
  return Math.floor(new Date(`${isoDate}T23:59:59+05:30`).getTime() / 1000);
}

function monthBounds(year: number, month: number): { fromSec: number; toSec: number } {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return {
    fromSec: istStartSec(`${year}-${mm}-01`),
    toSec: istEndSec(`${year}-${mm}-${String(lastDay).padStart(2, "0")}`),
  };
}

function resolveGstPeriodBounds(
  preset: GstPeriodPreset,
  selectedMonth: string,
  customFrom: string,
  customTo: string,
): { fromSec: number; toSec: number; label: string } {
  const { year, month } = getIstParts();

  if (preset === "all") {
    return {
      label: "All Time",
      fromSec: 0,
      toSec: istEndSec("2099-12-31"),
    };
  }
  if (preset === "this_month") {
    return { label: "This Month", ...monthBounds(year, month) };
  }
  if (preset === "last_month") {
    const lmYear = month === 1 ? year - 1 : year;
    const lmMonth = month === 1 ? 12 : month - 1;
    return { label: "Last Month", ...monthBounds(lmYear, lmMonth) };
  }
  if (preset === "this_quarter") {
    const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
    const qEndMonth = qStartMonth + 2;
    const start = monthBounds(year, qStartMonth);
    const end = monthBounds(year, qEndMonth);
    return { label: "This Quarter", fromSec: start.fromSec, toSec: end.toSec };
  }
  if (preset === "this_fy") {
    const fyStartYear = month >= 4 ? year : year - 1;
    return {
      label: `FY ${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, "0")}`,
      fromSec: istStartSec(`${fyStartYear}-04-01`),
      toSec: istEndSec(`${fyStartYear + 1}-03-31`),
    };
  }
  if (preset === "last_fy") {
    const fyStartYear = (month >= 4 ? year : year - 1) - 1;
    return {
      label: `FY ${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, "0")}`,
      fromSec: istStartSec(`${fyStartYear}-04-01`),
      toSec: istEndSec(`${fyStartYear + 1}-03-31`),
    };
  }
  if (preset === "month_pick") {
    const [yStr, mStr] = selectedMonth.split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    if (Number.isFinite(y) && Number.isFinite(m) && m >= 1 && m <= 12) {
      return { label: selectedMonth, ...monthBounds(y, m) };
    }
    return { label: "This Month", ...monthBounds(year, month) };
  }
  const fromIso = customFrom || `${year}-${String(month).padStart(2, "0")}-01`;
  const toIso = customTo && customTo >= fromIso ? customTo : fromIso;
  return {
    label: `${fromIso} -> ${toIso}`,
    fromSec: istStartSec(fromIso),
    toSec: istEndSec(toIso),
  };
}

function getFilingTone(status: string): StatusTone {
  if (status === "Filed") return "success";
  if (status === "Draft") return "warning";
  return "muted";
}

function getDueTone(status: string): StatusTone {
  return status === "Due" ? "warning" : "success";
}

function formatUnixIst(sec: number | null | undefined): string {
  if (!sec || sec <= 0) return "—";
  return formatDisplayDate(sec * 1000);
}

function toIstInputDate(sec: number | null): string {
  if (!sec || sec <= 0) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(sec * 1000));
}

export function GstFilingView() {
  const nowParts = getIstParts();
  const defaultMonth = `${nowParts.year}-${String(nowParts.month).padStart(2, "0")}`;
  const defaultDate = `${defaultMonth}-${String(nowParts.day).padStart(2, "0")}`;

  const [activeTab, setActiveTab] = useState<GstTabKey>("all");
  const [preset, setPreset] = useState<GstPeriodPreset>("this_fy");
  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);
  const [customFromDate, setCustomFromDate] = useState<string>(defaultDate);
  const [customToDate, setCustomToDate] = useState<string>(defaultDate);
  const [search, setSearch] = useState<string>("");
  const [filingFilter, setFilingFilter] = useState<"all" | "Unfiled" | "Draft" | "Filed">("all");
  const [dueFilter, setDueFilter] = useState<"all" | "Due" | "Completed">("all");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(50);
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [showB2cRates, setShowB2cRates] = useState<boolean>(true);
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(() => new Set());

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [invoicesData, setInvoicesData] = useState<Awaited<
    ReturnType<typeof gstFilingService.listInvoices>
  > | null>(null);
  const [bundles, setBundles] = useState<GstBundleDto[]>([]);
  const [loadingBundles, setLoadingBundles] = useState<boolean>(false);

  // Selected unfiled invoices map (stores row snapshot so selection persists across pages)
  const [selectedMap, setSelectedMap] = useState<Map<string, GstInvoiceRowDto>>(() => new Map());

  // Create Bundle Modal
  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [bundleTitle, setBundleTitle] = useState<string>("");
  const [bundlePeriod, setBundlePeriod] = useState<string>(defaultMonth);
  const [bundleStatus, setBundleStatus] = useState<GstFilingStatus>("Filed");
  const [bundleArn, setBundleArn] = useState<string>("");
  const [bundleNotes, setBundleNotes] = useState<string>("");
  const [savingBundle, setSavingBundle] = useState<boolean>(false);

  // View / Edit Bundle Modal
  const [editingDetail, setEditingDetail] = useState<GstBundleDetailDto | null>(null);
  const [editTitle, setEditTitle] = useState<string>("");
  const [editPeriod, setEditPeriod] = useState<string>("");
  const [editStatus, setEditStatus] = useState<GstFilingStatus>("Filed");
  const [editArn, setEditArn] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  // GST Start Date Modal
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [gstStartInput, setGstStartInput] = useState<string>("");
  const [savingSettings, setSavingSettings] = useState<boolean>(false);

  const bounds = useMemo(
    () => resolveGstPeriodBounds(preset, selectedMonth, customFromDate, customToDate),
    [preset, selectedMonth, customFromDate, customToDate],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const segParam = activeTab === "b2b" ? "B2B" : activeTab === "b2c" ? "B2C" : "all";
      const dueParam = activeTab === "due" ? "Due" : dueFilter;
      const res = await gstFilingService.listInvoices({
        fromDate: bounds.fromSec,
        toDate: bounds.toSec,
        segment: segParam,
        dueStatus: dueParam,
        filingStatus: filingFilter,
        search: search.trim() || undefined,
        page,
        limit,
      });
      setInvoicesData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load GST invoices");
    } finally {
      setLoading(false);
    }
  }, [activeTab, bounds.fromSec, bounds.toSec, dueFilter, filingFilter, search, page, limit]);

  const loadBundles = useCallback(async () => {
    setLoadingBundles(true);
    try {
      const list = await gstFilingService.listBundles();
      setBundles(list);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load filing bundles");
    } finally {
      setLoadingBundles(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === "bundles") {
      void loadBundles();
    }
  }, [activeTab, loadBundles]);

  const rows = invoicesData?.rows ?? [];
  const summary = invoicesData?.summary;
  const monthlySummary = invoicesData?.monthlySummary ?? [];
  const b2cRateSummary = invoicesData?.b2cRateSummary ?? [];
  const totalElements = invoicesData?.totalElements ?? 0;
  const totalPages = invoicesData?.totalPages ?? 1;

  const unfiledOnPage = useMemo(
    () => rows.filter((r) => r.filingStatus === "Unfiled"),
    [rows],
  );

  const allUnfiledOnPageSelected =
    unfiledOnPage.length > 0 && unfiledOnPage.every((r) => selectedMap.has(r.salesOrderId));

  const toggleRowSelection = (row: GstInvoiceRowDto) => {
    if (row.filingStatus !== "Unfiled") return;
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(row.salesOrderId)) next.delete(row.salesOrderId);
      else next.set(row.salesOrderId, row);
      return next;
    });
  };

  const toggleSelectAllOnPage = () => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (allUnfiledOnPageSelected) {
        for (const r of unfiledOnPage) next.delete(r.salesOrderId);
      } else {
        for (const r of unfiledOnPage) next.set(r.salesOrderId, r);
      }
      return next;
    });
  };

  const selectionTotals = useMemo(() => {
    let count = 0;
    let taxable = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    let tax = 0;
    let grand = 0;
    let hasB2b = false;
    let hasB2c = false;
    for (const r of selectedMap.values()) {
      count += 1;
      taxable += r.taxableAmount;
      cgst += r.cgstAmount;
      sgst += r.sgstAmount;
      igst += r.igstAmount;
      tax += r.taxAmount;
      grand += r.grandTotal;
      if (r.segment === "B2B") hasB2b = true;
      else hasB2c = true;
    }
    const inferredSegment: GstSegment = hasB2b && hasB2c ? "MIXED" : hasB2b ? "B2B" : "B2C";
    return { count, taxable, cgst, sgst, igst, tax, grand, inferredSegment };
  }, [selectedMap]);

  const openCreateBundleModal = () => {
    if (selectionTotals.count === 0) return;
    const segLabel = selectionTotals.inferredSegment;
    setBundleTitle(`GSTR-1 ${bundlePeriod} (${segLabel})`);
    setBundleStatus("Filed");
    setBundleArn("");
    setBundleNotes("");
    setCreateOpen(true);
  };

  const handleCreateBundle = async () => {
    if (selectionTotals.count === 0 || !bundleTitle.trim()) return;
    setSavingBundle(true);
    try {
      await gstFilingService.createBundle({
        title: bundleTitle.trim(),
        segment: selectionTotals.inferredSegment,
        returnPeriod: bundlePeriod,
        filingStatus: bundleStatus,
        arnReference: bundleArn.trim() || null,
        notes: bundleNotes.trim() || null,
        salesOrderIds: Array.from(selectedMap.keys()),
      });
      toast.success(
        bundleStatus === "Filed"
          ? "GST bundle marked as Filed"
          : "GST draft bundle saved",
      );
      setCreateOpen(false);
      setSelectedMap(new Map());
      await Promise.all([loadData(), loadBundles()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create GST bundle");
    } finally {
      setSavingBundle(false);
    }
  };

  const openEditBundle = async (bundleId: string) => {
    try {
      const detail = await gstFilingService.getBundleDetail(bundleId);
      setEditingDetail(detail);
      setEditTitle(detail.bundle.title);
      setEditPeriod(detail.bundle.returnPeriod);
      setEditStatus(detail.bundle.filingStatus);
      setEditArn(detail.bundle.arnReference ?? "");
      setEditNotes(detail.bundle.notes ?? "");
      setRemovedIds(new Set());
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load bundle details");
    }
  };

  const handleSaveBundleEdit = async () => {
    if (!editingDetail) return;
    setSavingEdit(true);
    try {
      await gstFilingService.updateBundle(editingDetail.bundle.bundleId, {
        title: editTitle.trim(),
        returnPeriod: editPeriod,
        filingStatus: editStatus,
        arnReference: editArn.trim() || null,
        notes: editNotes.trim() || null,
        removeSalesOrderIds: removedIds.size > 0 ? Array.from(removedIds) : undefined,
      });
      toast.success("GST bundle updated");
      setEditingDetail(null);
      await Promise.all([loadBundles(), loadData()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update bundle");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteBundle = async (bundleId: string) => {
    try {
      await gstFilingService.deleteBundle(bundleId);
      toast.success("Bundle reopened — invoices returned to Unfiled");
      await Promise.all([loadBundles(), loadData()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete bundle");
    }
  };

  const handleSaveGstSettings = async () => {
    setSavingSettings(true);
    try {
      const sec = gstStartInput ? istStartSec(gstStartInput) : null;
      await gstFilingService.updateGstStartDate(sec);
      toast.success(
        sec ? `GST start date set to ${gstStartInput}` : "GST start date cleared",
      );
      setSettingsOpen(false);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update GST start date");
    } finally {
      setSavingSettings(false);
    }
  };

  const draftBundles = useMemo(
    () => bundles.filter((b) => b.filingStatus === "Draft"),
    [bundles],
  );
  const filedBundles = useMemo(
    () => bundles.filter((b) => b.filingStatus === "Filed"),
    [bundles],
  );

  const activeFilterCount =
    (preset !== "this_fy" ? 1 : 0) +
    (filingFilter !== "all" ? 1 : 0) +
    (dueFilter !== "all" ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* Top Tabs + GST Start Date Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v as GstTabKey);
            setPage(1);
          }}
        >
          <TabsList className="flex-wrap">
            <TabsTrigger value="all" className="cursor-pointer">
              All GST ({summary?.totalInvoices ?? 0})
            </TabsTrigger>
            <TabsTrigger value="b2b" className="cursor-pointer">
              B2B ({summary?.b2bCount ?? 0})
            </TabsTrigger>
            <TabsTrigger value="b2c" className="cursor-pointer">
              B2C ({summary?.b2cCount ?? 0})
            </TabsTrigger>
            <TabsTrigger value="due" className="cursor-pointer">
              Due Invoices ({summary?.dueCount ?? 0})
            </TabsTrigger>
            <TabsTrigger value="month" className="cursor-pointer">
              Month-wise
            </TabsTrigger>
            <TabsTrigger value="bundles" className="cursor-pointer">
              Filed Bundles
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setGstStartInput(toIstInputDate(invoicesData?.gstStartDate ?? null));
              setSettingsOpen(true);
            }}
            className="h-8 cursor-pointer text-xs"
          >
            <Calendar className="mr-1.5 h-3.5 w-3.5 text-primary" />
            GST Start:{" "}
            {invoicesData?.gstStartDate
              ? formatUnixIst(invoicesData.gstStartDate)
              : "Not Set"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void (activeTab === "bundles" ? loadBundles() : loadData())}
            disabled={loading || loadingBundles}
            className="h-8 cursor-pointer text-xs"
          >
            <RefreshCw
              className={cn("mr-1.5 h-3.5 w-3.5", (loading || loadingBundles) && "animate-spin")}
            />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              void gstFilingService.downloadCsv({
                fromDate: bounds.fromSec,
                toDate: bounds.toSec,
                segment: activeTab === "b2b" ? "B2B" : activeTab === "b2c" ? "B2C" : "all",
                dueStatus: activeTab === "due" ? "Due" : dueFilter,
                filingStatus: filingFilter,
                search: search.trim() || undefined,
              })
            }
            className="h-8 cursor-pointer text-xs"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export GST CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && activeTab !== "bundles" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="GST Applicable Invoices"
            value={summary.totalInvoices.toLocaleString("en-IN")}
            hint={`B2B: ${summary.b2bCount} • B2C: ${summary.b2cCount}`}
          />
          <StatCard
            label="Taxable Value"
            value={formatInrCurrency(summary.taxableAmount)}
            hint={`Gross: ${formatInrCurrency(summary.grandTotal)}`}
          />
          <StatCard
            label="Total GST Collected"
            value={formatInrCurrency(summary.taxAmount)}
            hint={`CGST ${formatInrCurrency(summary.cgstAmount)} • SGST ${formatInrCurrency(summary.sgstAmount)}`}
          />
          <StatCard
            label="Filing & Due Status"
            value={`${summary.filedCount} Filed / ${summary.unfiledCount} Unfiled`}
            hint={`Due Invoices: ${summary.dueCount} (${formatInrCurrency(summary.totalDueAmount)})`}
          />
        </div>
      )}

      {/* Search + Filters Bar */}
      {activeTab !== "bundles" && (
        <div className="rounded-xl border border-border/70 bg-card p-3 shadow-[var(--shadow-elegant)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search invoice #, customer, GSTIN, phone…"
                className="h-10 rounded-full border-border/70 bg-background pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterToggleButton
                isOpen={showFilters}
                onToggle={() => setShowFilters((s) => !s)}
                activeCount={activeFilterCount}
              />
            </div>
          </div>

          <FilterExpandablePanel
            isOpen={showFilters}
            activeCount={activeFilterCount}
            cols={3}
            onReset={() => {
              setPreset("this_fy");
              setFilingFilter("all");
              setDueFilter("all");
              setPage(1);
            }}
            customDateRange={
              (preset === "month_pick" || preset === "custom") && (
                <>
                  {preset === "month_pick" && (
                    <div className="min-w-[180px] flex-1">
                      <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                        Select Month
                      </label>
                      <Input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => {
                          setSelectedMonth(e.target.value);
                          setPage(1);
                        }}
                        className="h-9 w-full bg-background text-xs"
                      />
                    </div>
                  )}
                  {preset === "custom" && (
                    <>
                      <div className="min-w-[160px] flex-1">
                        <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                          From Date
                        </label>
                        <Input
                          type="date"
                          value={customFromDate}
                          onChange={(e) => {
                            setCustomFromDate(e.target.value);
                            setPage(1);
                          }}
                          className="h-9 w-full bg-background text-xs"
                        />
                      </div>
                      <div className="min-w-[160px] flex-1">
                        <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                          To Date
                        </label>
                        <Input
                          type="date"
                          value={customToDate}
                          onChange={(e) => {
                            setCustomToDate(e.target.value);
                            setPage(1);
                          }}
                          className="h-9 w-full bg-background text-xs"
                        />
                      </div>
                    </>
                  )}
                </>
              )
            }
          >
            <FilterField label="GST Period">
              <Select
                value={preset}
                onValueChange={(val) => {
                  setPreset(val as GstPeriodPreset);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full bg-background text-xs">
                  <SelectValue placeholder="Select Period" />
                </SelectTrigger>
                <SelectContent>
                  {GST_PERIOD_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Filing Status">
              <Select
                value={filingFilter}
                onValueChange={(val) => {
                  setFilingFilter(val as "all" | "Unfiled" | "Draft" | "Filed");
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full bg-background text-xs">
                  <SelectValue placeholder="All Filing Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">All Filing Statuses</SelectItem>
                  <SelectItem value="Unfiled" className="text-xs">Unfiled</SelectItem>
                  <SelectItem value="Draft" className="text-xs">In Draft Bundle</SelectItem>
                  <SelectItem value="Filed" className="text-xs">Filed</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Payment / Due Status">
              <Select
                value={dueFilter}
                onValueChange={(val) => {
                  setDueFilter(val as "all" | "Due" | "Completed");
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full bg-background text-xs">
                  <SelectValue placeholder="All Payment Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">All Payment Statuses</SelectItem>
                  <SelectItem value="Due" className="text-xs">Due</SelectItem>
                  <SelectItem value="Completed" className="text-xs">Completed</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>
          </FilterExpandablePanel>
        </div>
      )}

      {/* B2C Rate-wise Summary (GSTR-1 Table 7) */}
      {activeTab === "b2c" && b2cRateSummary.length > 0 && (
        <Card className="border-border/70">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  GSTR-1 Table 7 — B2C Rate-wise Summary
                </h3>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowB2cRates((v) => !v)}
                className="h-7 cursor-pointer text-xs"
              >
                {showB2cRates ? "Hide" : "Show"}
              </Button>
            </div>
            {showB2cRates && (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b bg-muted/30 text-[11px] uppercase text-muted-foreground">
                      <th className="px-3 py-2 font-semibold">GST Rate</th>
                      <th className="px-3 py-2 text-right font-semibold">Invoices</th>
                      <th className="px-3 py-2 text-right font-semibold">Taxable Value</th>
                      <th className="px-3 py-2 text-right font-semibold">CGST</th>
                      <th className="px-3 py-2 text-right font-semibold">SGST</th>
                      <th className="px-3 py-2 text-right font-semibold">IGST</th>
                      <th className="px-3 py-2 text-right font-semibold">Total GST</th>
                      <th className="px-3 py-2 text-right font-semibold">Gross Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {b2cRateSummary.map((r) => (
                      <tr key={r.gstRate} className="border-b last:border-0">
                        <td className="px-3 py-2 font-mono font-semibold">{r.gstRate}%</td>
                        <td className="px-3 py-2 text-right font-mono">{r.invoiceCount}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                          {formatInrCurrency(r.taxableAmount)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatInrCurrency(r.cgstAmount)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatInrCurrency(r.sgstAmount)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatInrCurrency(r.igstAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                          {formatInrCurrency(r.taxAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                          {formatInrCurrency(r.grandTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Live Selection Action Bar */}
      {selectionTotals.count > 0 && activeTab !== "bundles" && activeTab !== "month" && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/5 px-4 py-2.5 shadow-md backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-semibold text-primary">
              {selectionTotals.count} invoice(s) selected ({selectionTotals.inferredSegment})
            </span>
            <span>
              Taxable: <strong>{formatInrCurrency(selectionTotals.taxable)}</strong>
            </span>
            <span>
              GST: <strong>{formatInrCurrency(selectionTotals.tax)}</strong>{" "}
              <span className="text-muted-foreground">
                (C: {formatInrCurrency(selectionTotals.cgst)} / S:{" "}
                {formatInrCurrency(selectionTotals.sgst)} / I:{" "}
                {formatInrCurrency(selectionTotals.igst)})
              </span>
            </span>
            <span>
              Grand Total: <strong>{formatInrCurrency(selectionTotals.grand)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSelectedMap(new Map())}
              className="h-8 cursor-pointer text-xs"
            >
              Clear
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void gstFilingService.downloadCsv({
                  salesOrderIds: Array.from(selectedMap.keys()),
                })
              }
              className="h-8 cursor-pointer text-xs"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export Selected
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={openCreateBundleModal}
              className="h-8 cursor-pointer text-xs"
            >
              <FileCheck2 className="mr-1.5 h-3.5 w-3.5" />
              File GST / Create Bundle
            </Button>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex items-center gap-2 p-4 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </CardContent>
        </Card>
      )}

      {/* Month-wise Collapsible Tab */}
      {activeTab === "month" && (
        <Card className="overflow-hidden border-border/70">
          {loading && !invoicesData ? (
            <div className="flex items-center justify-center py-12 text-xs text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />
              Loading monthly GST breakdown…
            </div>
          ) : monthlySummary.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No GST-applicable invoices found for this period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">Month</th>
                    <th className="px-4 py-3 text-right font-semibold">Invoices</th>
                    <th className="px-4 py-3 text-right font-semibold">B2B (GST)</th>
                    <th className="px-4 py-3 text-right font-semibold">B2C (GST)</th>
                    <th className="px-4 py-3 text-right font-semibold">Taxable</th>
                    <th className="px-4 py-3 text-right font-semibold">Total GST</th>
                    <th className="px-4 py-3 text-right font-semibold">Gross Total</th>
                    <th className="px-4 py-3 text-right font-semibold">Filed / Unfiled</th>
                    <th className="px-3 py-3 text-right font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {monthlySummary.map((m, idx) => {
                    const isOpen = expandedMonths.has(m.month);
                    return (
                      <Fragment key={m.month}>
                        <tr
                          onClick={() =>
                            setExpandedMonths((prev) => {
                              const next = new Set(prev);
                              if (next.has(m.month)) next.delete(m.month);
                              else next.add(m.month);
                              return next;
                            })
                          }
                          className="cursor-pointer border-b transition-colors hover:bg-muted/25"
                        >
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                            {String(idx + 1).padStart(2, "0")}
                          </td>
                          <td className="px-4 py-3 font-mono font-semibold">{m.month}</td>
                          <td className="px-4 py-3 text-right font-mono">{m.totalInvoices}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {m.b2bInvoices} ({formatInrCurrency(m.b2bTax)})
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {m.b2cInvoices} ({formatInrCurrency(m.b2cTax)})
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">
                            {formatInrCurrency(m.taxableAmount)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">
                            {formatInrCurrency(m.taxAmount)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">
                            {formatInrCurrency(m.grandTotal)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs">
                            <span className="text-emerald-600 font-medium">{m.filedInvoices} Filed</span>
                            {" / "}
                            <span className="text-amber-600 font-medium">{m.unfiledInvoices} Unfiled</span>
                          </td>
                          <td className="px-3 py-3 text-right text-muted-foreground">
                            {isOpen ? (
                              <ChevronDown className="ml-auto h-4 w-4 text-primary" />
                            ) : (
                              <ChevronRight className="ml-auto h-4 w-4" />
                            )}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="border-b bg-muted/15">
                            <td colSpan={10} className="px-6 py-3">
                              <div className="overflow-x-auto rounded-lg border border-border/70 border-l-2 border-l-primary/70 bg-background">
                                <table className="w-full text-left text-xs">
                                  <thead>
                                    <tr className="border-b bg-muted/30 text-[11px] uppercase text-muted-foreground">
                                      <th className="px-3 py-2 font-semibold">Invoice #</th>
                                      <th className="px-3 py-2 font-semibold">Date</th>
                                      <th className="px-3 py-2 font-semibold">Segment</th>
                                      <th className="px-3 py-2 font-semibold">Customer</th>
                                      <th className="px-3 py-2 font-semibold">GSTIN</th>
                                      <th className="px-3 py-2 text-right font-semibold">Taxable</th>
                                      <th className="px-3 py-2 text-right font-semibold">GST</th>
                                      <th className="px-3 py-2 text-right font-semibold">Total</th>
                                      <th className="px-3 py-2 font-semibold">Due</th>
                                      <th className="px-3 py-2 font-semibold">Filing</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {m.children.map((c) => (
                                      <tr key={c.salesOrderId} className="border-b last:border-0">
                                        <td className="px-3 py-2 font-mono font-semibold">{c.code}</td>
                                        <td className="px-3 py-2">{formatUnixIst(c.orderDate)}</td>
                                        <td className="px-3 py-2">
                                          <StatusBadge
                                            tone={c.segment === "B2B" ? "success" : "info"}
                                          >
                                            {c.segment}
                                          </StatusBadge>
                                        </td>
                                        <td className="px-3 py-2">{c.customerName}</td>
                                        <td className="px-3 py-2 font-mono text-[11px]">
                                          {c.customerGstin || "Unregistered"}
                                        </td>
                                        <td className="px-3 py-2 text-right tabular-nums">
                                          {formatInrCurrency(c.taxableAmount)}
                                        </td>
                                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                                          {formatInrCurrency(c.taxAmount)}
                                        </td>
                                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                                          {formatInrCurrency(c.grandTotal)}
                                        </td>
                                        <td className="px-3 py-2">
                                          <StatusBadge tone={getDueTone(c.dueStatus)}>
                                            {c.dueStatus}
                                          </StatusBadge>
                                        </td>
                                        <td className="px-3 py-2">
                                          <StatusBadge tone={getFilingTone(c.filingStatus)}>
                                            {c.filingStatus}
                                          </StatusBadge>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Filed Bundles Tab (Draft / Upcoming + Past Filed) */}
      {activeTab === "bundles" && (
        <div className="space-y-5">
          {[
            { heading: "Draft / Upcoming Bundles", items: draftBundles },
            { heading: "Past Filed GST Bundles", items: filedBundles },
          ].map((section) => (
            <Card key={section.heading} className="border-border/70">
              <CardContent className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{section.heading}</h3>
                  <span className="text-xs text-muted-foreground">
                    {section.items.length} bundle(s)
                  </span>
                </div>
                {loadingBundles ? (
                  <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />
                    Loading bundles…
                  </div>
                ) : section.items.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    No bundles in this section yet. Select unfiled B2B or B2C invoices to create one.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b bg-muted/40 text-[11px] uppercase text-muted-foreground">
                          <th className="px-3 py-2.5 font-semibold">Bundle #</th>
                          <th className="px-3 py-2.5 font-semibold">Title</th>
                          <th className="px-3 py-2.5 font-semibold">Period</th>
                          <th className="px-3 py-2.5 font-semibold">Segment</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Invoices</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Taxable</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Total GST</th>
                          <th className="px-3 py-2.5 font-semibold">ARN / Ref</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {section.items.map((b) => (
                          <tr key={b.bundleId} className="border-b last:border-0 hover:bg-muted/20">
                            <td className="px-3 py-2.5 font-mono font-semibold">{b.bundleCode}</td>
                            <td className="px-3 py-2.5 font-medium">{b.title}</td>
                            <td className="px-3 py-2.5 font-mono">{b.returnPeriod}</td>
                            <td className="px-3 py-2.5">
                              <StatusBadge
                                tone={b.segment === "B2B" ? "success" : "info"}
                              >
                                {b.segment}
                              </StatusBadge>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono">{b.invoiceCount}</td>
                            <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                              {formatInrCurrency(b.taxableAmount)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                              {formatInrCurrency(b.taxAmount)}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-muted-foreground">
                              {b.arnReference || "—"}
                            </td>
                            <td className="px-3 py-2.5">
                              <StatusBadge tone={getFilingTone(b.filingStatus)}>
                                {b.filingStatus}
                              </StatusBadge>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => void openEditBundle(b.bundleId)}
                                  className="h-7 cursor-pointer px-2 text-xs"
                                >
                                  <Edit3 className="mr-1 h-3.5 w-3.5" />
                                  View / Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    void gstFilingService.downloadCsv({ bundleId: b.bundleId })
                                  }
                                  className="h-7 cursor-pointer px-2 text-xs"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => void handleDeleteBundle(b.bundleId)}
                                  className="h-7 cursor-pointer px-2 text-xs text-destructive hover:text-destructive"
                                  title="Reopen / Delete bundle"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Invoice List Table (All / B2B / B2C / Due Tabs) */}
      {activeTab !== "month" && activeTab !== "bundles" && (
        <Card className="overflow-hidden border-border/70">
          {loading && !invoicesData ? (
            <div className="flex items-center justify-center py-12 text-xs text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />
              Loading GST invoices…
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No GST-applicable invoices match the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="w-10 px-3 py-3">
                      <Checkbox
                        checked={allUnfiledOnPageSelected}
                        onCheckedChange={toggleSelectAllOnPage}
                        aria-label="Select all unfiled invoices on page"
                      />
                    </th>
                    <th className="px-3 py-3 font-semibold">Invoice #</th>
                    <th className="px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3 font-semibold">Segment</th>
                    <th className="px-3 py-3 font-semibold">Customer</th>
                    <th className="px-3 py-3 font-semibold">GSTIN</th>
                    <th className="px-3 py-3 text-right font-semibold">Taxable</th>
                    <th className="px-3 py-3 text-right font-semibold">CGST</th>
                    <th className="px-3 py-3 text-right font-semibold">SGST</th>
                    <th className="px-3 py-3 text-right font-semibold">IGST</th>
                    <th className="px-3 py-3 text-right font-semibold">Total GST</th>
                    <th className="px-3 py-3 text-right font-semibold">Grand Total</th>
                    <th className="px-3 py-3 font-semibold">Due Status</th>
                    <th className="px-3 py-3 font-semibold">Filing Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const isUnfiled = r.filingStatus === "Unfiled";
                    const isSelected = selectedMap.has(r.salesOrderId);
                    return (
                      <tr
                        key={r.salesOrderId}
                        className={cn(
                          "border-b last:border-0 transition-colors hover:bg-muted/20",
                          isSelected && "bg-primary/5",
                        )}
                      >
                        <td className="px-3 py-3">
                          <Checkbox
                            checked={isSelected}
                            disabled={!isUnfiled}
                            onCheckedChange={() => toggleRowSelection(r)}
                            aria-label={`Select ${r.code}`}
                          />
                        </td>
                        <td className="px-3 py-3 font-mono text-xs font-semibold">{r.code}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                          {formatUnixIst(r.orderDate)}
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge
                            tone={r.segment === "B2B" ? "success" : "info"}
                          >
                            {r.segment}
                          </StatusBadge>
                        </td>
                        <td className="px-3 py-3 text-xs font-medium">{r.customerName}</td>
                        <td className="px-3 py-3 font-mono text-xs text-muted-foreground">
                          {r.customerGstin || "Unregistered"}
                        </td>
                        <td className="px-3 py-3 text-right text-xs font-semibold tabular-nums">
                          {formatInrCurrency(r.taxableAmount)}
                        </td>
                        <td className="px-3 py-3 text-right text-xs tabular-nums">
                          {formatInrCurrency(r.cgstAmount)}
                        </td>
                        <td className="px-3 py-3 text-right text-xs tabular-nums">
                          {formatInrCurrency(r.sgstAmount)}
                        </td>
                        <td className="px-3 py-3 text-right text-xs tabular-nums">
                          {formatInrCurrency(r.igstAmount)}
                        </td>
                        <td className="px-3 py-3 text-right text-xs font-semibold tabular-nums">
                          {formatInrCurrency(r.taxAmount)}
                        </td>
                        <td className="px-3 py-3 text-right text-xs font-semibold tabular-nums">
                          {formatInrCurrency(r.grandTotal)}
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge tone={getDueTone(r.dueStatus)}>
                            {r.dueStatus === "Due"
                              ? `Due (${formatInrCurrency(r.balanceDue)})`
                              : "Completed"}
                          </StatusBadge>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge tone={getFilingTone(r.filingStatus)}>
                              {r.filingStatus}
                            </StatusBadge>
                            {r.bundleCode && (
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {r.bundleCode}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalElements > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
              <span>
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, totalElements)} of{" "}
                {totalElements} GST invoices
              </span>
              <div className="flex items-center gap-2">
                <Select
                  value={String(limit)}
                  onValueChange={(v) => {
                    setLimit(Number(v));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-8 w-20 bg-background text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[25, 50, 100, 200].map((sz) => (
                      <SelectItem key={sz} value={String(sz)} className="text-xs">
                        {sz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 cursor-pointer px-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="font-mono">
                  {page} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 cursor-pointer px-2"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Create GST Bundle Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-primary" />
              Create GST Filing Bundle
            </DialogTitle>
            <DialogDescription>
              Bundle {selectionTotals.count} selected {selectionTotals.inferredSegment} invoice(s) —
              Taxable {formatInrCurrency(selectionTotals.taxable)} • GST{" "}
              {formatInrCurrency(selectionTotals.tax)}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Bundle Title</label>
              <Input
                value={bundleTitle}
                onChange={(e) => setBundleTitle(e.target.value)}
                placeholder="e.g. GSTR-1 Dec 2026 - B2C"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Return Period</label>
                <Input
                  type="month"
                  value={bundlePeriod}
                  onChange={(e) => setBundlePeriod(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Status</label>
                <Select
                  value={bundleStatus}
                  onValueChange={(v) => setBundleStatus(v as GstFilingStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Filed">Filed</SelectItem>
                    <SelectItem value="Draft">Draft / Upcoming</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">ARN / Ack Reference (optional)</label>
              <Input
                value={bundleArn}
                onChange={(e) => setBundleArn(e.target.value)}
                placeholder="e.g. AA2912260001234"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Notes (optional)</label>
              <Input
                value={bundleNotes}
                onChange={(e) => setBundleNotes(e.target.value)}
                placeholder="Filing remarks…"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleCreateBundle()} disabled={savingBundle}>
              {savingBundle && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              Save Bundle
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View / Edit Bundle Dialog */}
      <Dialog open={Boolean(editingDetail)} onOpenChange={(o) => !o && setEditingDetail(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Bundle {editingDetail?.bundle.bundleCode} — View & Edit
            </DialogTitle>
            <DialogDescription>
              Update filing status, ARN reference, notes, or remove invoices from this bundle.
            </DialogDescription>
          </DialogHeader>

          {editingDetail && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Title</label>
                  <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Return Period</label>
                  <Input
                    type="month"
                    value={editPeriod}
                    onChange={(e) => setEditPeriod(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Status</label>
                  <Select
                    value={editStatus}
                    onValueChange={(v) => setEditStatus(v as GstFilingStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Filed">Filed</SelectItem>
                      <SelectItem value="Draft">Draft / Upcoming</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">ARN / Reference</label>
                  <Input value={editArn} onChange={(e) => setEditArn(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Notes</label>
                <Input value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
              </div>

              <div className="max-h-56 overflow-y-auto rounded-lg border">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-[11px] uppercase text-muted-foreground">
                      <th className="px-3 py-2 font-semibold">Invoice #</th>
                      <th className="px-3 py-2 font-semibold">Customer</th>
                      <th className="px-3 py-2 text-right font-semibold">Taxable</th>
                      <th className="px-3 py-2 text-right font-semibold">GST</th>
                      <th className="px-3 py-2 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {editingDetail.invoices.map((inv) => {
                      const markedRemove = removedIds.has(inv.salesOrderId);
                      return (
                        <tr
                          key={inv.salesOrderId}
                          className={cn("border-b last:border-0", markedRemove && "opacity-40 line-through")}
                        >
                          <td className="px-3 py-2 font-mono font-semibold">{inv.code}</td>
                          <td className="px-3 py-2">{inv.customerName}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatInrCurrency(inv.taxableAmount)}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold tabular-nums">
                            {formatInrCurrency(inv.taxAmount)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setRemovedIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(inv.salesOrderId)) next.delete(inv.salesOrderId);
                                  else next.add(inv.salesOrderId);
                                  return next;
                                })
                              }
                              className="h-6 cursor-pointer px-2 text-[11px] text-destructive"
                            >
                              {markedRemove ? "Undo" : "Remove"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingDetail(null)}>
              Cancel
            </Button>
            <Button onClick={() => void handleSaveBundleEdit()} disabled={savingEdit}>
              {savingEdit && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* GST Start Date Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>GST Registration / Start Date</DialogTitle>
            <DialogDescription>
              Invoices dated before this date will be excluded from GST Tax & Filing reports.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <label className="mb-1 block text-xs font-medium">GST Start Date</label>
            <Input
              type="date"
              value={gstStartInput}
              onChange={(e) => setGstStartInput(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setGstStartInput("");
              }}
            >
              Clear
            </Button>
            <Button onClick={() => void handleSaveGstSettings()} disabled={savingSettings}>
              {savingSettings && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
