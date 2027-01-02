import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PaginationBar } from "@/components/data-primitives";
import {
  StatusBadge,
  StatCard,
  type StatusTone,
  EntityCell,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  ActiveFilterChips,
  formatFilterDateLabel,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { exportServiceSchedulePdf } from "@/features/services/utils/service-schedule-pdf";
import type {
  CoverageTag,
  ServiceDueStatus,
  ServiceScheduleCounts,
  ServiceScheduleDuePeriod,
  ServiceScheduleFilterOptions,
  ServiceScheduleItem,
  ServiceScheduleResponse,
  ServiceScheduleTab,
} from "@/types/customer-product.types";
import { toast } from "sonner";
import {
  Search,
  Download,
  Plus,
  Wrench,
  ShieldCheck,
  BadgeCheck,
  Wallet,
  AlertTriangle,
  CalendarClock,
  Loader2,
  MapPin,
  Phone,
  X,
} from "lucide-react";

const coverageTone: Record<CoverageTag, StatusTone> = {
  AMC: "success",
  Warranty: "info",
  Paid: "warning",
};

const dueTone: Record<ServiceDueStatus, StatusTone> = {
  Overdue: "destructive",
  "Due Today": "warning",
  "Due Soon": "info",
  Upcoming: "muted",
  "Not Scheduled": "muted",
};

function formatDisplayDate(iso?: string | null): string {
  if (!iso) return "—";
  const parts = iso.slice(0, 10).split("-");
  if (parts.length !== 3) return iso;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDueDaysLabel(daysUntilDue: number | null): string {
  if (daysUntilDue === null) return "No schedule set";
  if (daysUntilDue < 0) return `${Math.abs(daysUntilDue)}d overdue`;
  if (daysUntilDue === 0) return "Due today";
  if (daysUntilDue === 1) return "Due tomorrow";
  return `In ${daysUntilDue} days`;
}

export function ServiceListPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ServiceScheduleTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [zoneId, setZoneId] = useState<string>("all");
  const [area, setArea] = useState<string>("all");
  const [productName, setProductName] = useState<string>("all");
  const [productCategoryId, setProductCategoryId] = useState<string>("all");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [customerTypeId, setCustomerTypeId] = useState<string>("all");
  const [duePeriod, setDuePeriod] = useState<ServiceScheduleDuePeriod>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<"lastServiceDate" | "nextServiceDate" | null>(null);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [data, setData] = useState<ServiceScheduleResponse | null>(null);
  const [counts, setCounts] = useState<ServiceScheduleCounts | null>(null);
  const [filterOptions, setFilterOptions] = useState<ServiceScheduleFilterOptions | null>(null);
  const [missedModalRow, setMissedModalRow] = useState<ServiceScheduleItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildFilterParams = useCallback(
    () => ({
      search: debouncedSearch || undefined,
      zoneId: zoneId !== "all" ? zoneId : undefined,
      area: area !== "all" ? area : undefined,
      productName: productName !== "all" ? productName : undefined,
      productCategoryId: productCategoryId !== "all" ? productCategoryId : undefined,
      categoryId: categoryId !== "all" ? categoryId : undefined,
      customerTypeId: customerTypeId !== "all" ? customerTypeId : undefined,
      duePeriod,
      fromDate: duePeriod === "custom" && fromDate ? fromDate : undefined,
      toDate: duePeriod === "custom" && toDate ? toDate : undefined,
    }),
    [
      debouncedSearch,
      zoneId,
      area,
      productName,
      productCategoryId,
      categoryId,
      customerTypeId,
      duePeriod,
      fromDate,
      toDate,
    ],
  );

  const buildQueryParams = useCallback(
    (exportAll = false) => ({
      ...buildFilterParams(),
      tab: activeTab,
      page: exportAll ? 1 : currentPage,
      limit: exportAll ? 200 : pageSize,
      exportAll: exportAll ? true : undefined,
      includeMeta: exportAll ? true : false,
      sortBy: sortBy ?? undefined,
      sortOrder: sortOrder ?? undefined,
    }),
    [buildFilterParams, activeTab, currentPage, pageSize, sortBy, sortOrder],
  );

  // 1. Load filter dropdown options once on mount
  useEffect(() => {
    let active = true;
    customerProductService
      .getServiceScheduleFilterOptions()
      .then((opts) => {
        if (active) setFilterOptions(opts);
      })
      .catch(() => {
        // Non-fatal: table list can still load
      });
    return () => {
      active = false;
    };
  }, []);

  // 2. Load separate lightweight tab counts when filters/search change (NOT on page/tab clicks)
  useEffect(() => {
    let active = true;
    customerProductService
      .getServiceScheduleCounts(buildFilterParams())
      .then((c) => {
        if (active) setCounts(c);
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      active = false;
    };
  }, [buildFilterParams]);

  // 3. Load only the current tab's paginated rows
  const loadSchedule = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await customerProductService.getServiceSchedule(buildQueryParams(false));
      setData(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load service schedule";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const availableAreas = useMemo(() => {
    const allAreas = filterOptions?.areas ?? [];
    if (zoneId === "all") return allAreas;
    return allAreas.filter((a) => !a.zoneId || a.zoneId === zoneId);
  }, [filterOptions?.areas, zoneId]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (zoneId !== "all") count += 1;
    if (area !== "all") count += 1;
    if (productName !== "all") count += 1;
    if (productCategoryId !== "all") count += 1;
    if (categoryId !== "all") count += 1;
    if (customerTypeId !== "all") count += 1;
    if (duePeriod !== "all") count += 1;
    return count;
  }, [zoneId, area, productName, productCategoryId, categoryId, customerTypeId, duePeriod]);

  const clearAllFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setZoneId("all");
    setArea("all");
    setProductName("all");
    setProductCategoryId("all");
    setCategoryId("all");
    setCustomerTypeId("all");
    setDuePeriod("all");
    setFromDate("");
    setToDate("");
    setSortBy(null);
    setSortOrder(null);
    setCurrentPage(1);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (zoneId !== "all") {
      const zoneName = filterOptions?.zones.find((z) => z.value === zoneId)?.label ?? zoneId;
      chips.push({
        id: "zoneId",
        label: "Zone",
        value: zoneName,
        onRemove: () => {
          setZoneId("all");
          setArea("all");
          setCurrentPage(1);
        },
      });
    }
    if (area !== "all") {
      chips.push({
        id: "area",
        label: "Area",
        value: area,
        onRemove: () => {
          setArea("all");
          setCurrentPage(1);
        },
      });
    }
    if (productName !== "all") {
      chips.push({
        id: "productName",
        label: "Product",
        value: productName,
        onRemove: () => {
          setProductName("all");
          setCurrentPage(1);
        },
      });
    }
    if (productCategoryId !== "all") {
      const pCatLabel =
        filterOptions?.productCategories?.find((c) => c.value === productCategoryId)?.label ??
        productCategoryId;
      chips.push({
        id: "productCategoryId",
        label: "Product Category",
        value: pCatLabel,
        onRemove: () => {
          setProductCategoryId("all");
          setCurrentPage(1);
        },
      });
    }
    if (categoryId !== "all") {
      const catName =
        filterOptions?.categories.find((c) => c.value === categoryId)?.label ?? categoryId;
      chips.push({
        id: "categoryId",
        label: "Category",
        value: catName,
        onRemove: () => {
          setCategoryId("all");
          setCurrentPage(1);
        },
      });
    }
    if (customerTypeId !== "all") {
      const ctName =
        filterOptions?.customerTypes.find((c) => c.value === customerTypeId)?.label ??
        customerTypeId;
      chips.push({
        id: "customerTypeId",
        label: "Customer Type",
        value: ctName,
        onRemove: () => {
          setCustomerTypeId("all");
          setCurrentPage(1);
        },
      });
    }
    if (duePeriod !== "all") {
      chips.push({
        id: "duePeriod",
        label: "Due Window",
        value: formatFilterDateLabel(duePeriod, fromDate, toDate, {
          today: "Due Today",
          this_week: "Due This Week",
          this_month: "Due This Month",
          last_month: "Last Month Due",
        }),
        onRemove: () => {
          setDuePeriod("all");
          setFromDate("");
          setToDate("");
          setCurrentPage(1);
        },
      });
    }
    if (sortBy && sortOrder) {
      chips.push({
        id: "sortOrder",
        label: sortBy === "lastServiceDate" ? "Last Service" : "Upcoming Due",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortBy(null);
          setSortOrder(null);
          setCurrentPage(1);
        },
      });
    }
    return chips;
  }, [
    zoneId,
    area,
    productName,
    categoryId,
    customerTypeId,
    duePeriod,
    fromDate,
    toDate,
    sortBy,
    sortOrder,
    filterOptions,
  ]);

  const handleZoneChange = (val: string) => {
    setZoneId(val);
    setArea("all");
    setCurrentPage(1);
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      const fullRes = await customerProductService.getServiceSchedule(buildQueryParams(true));
      const exportItems =
        selectedIds.size > 0
          ? fullRes.items.filter((item) => selectedIds.has(item.customerProductId))
          : fullRes.items;

      if (exportItems.length === 0) {
        toast.error("No matching rows selected to export");
        return;
      }

      const tabLabels: Record<ServiceScheduleTab, string> = {
        all: "All Customer Products",
        amc: "AMC Covered Products",
        warranty: "Warranty Products",
        paid: "Paid Service Customers",
        pending: "Pending / Missed Services",
      };
      const chips: string[] = [`Tab: ${tabLabels[activeTab]}`];
      if (selectedIds.size > 0) chips.push(`Selected: ${exportItems.length} item(s)`);
      if (debouncedSearch) chips.push(`Search: "${debouncedSearch}"`);
      if (zoneId !== "all") {
        const zLabel = filterOptions?.zones.find((z) => z.value === zoneId)?.label ?? zoneId;
        chips.push(`Zone: ${zLabel}`);
      }
      if (area !== "all") chips.push(`Area: ${area}`);
      if (productName !== "all") chips.push(`Product: ${productName}`);
      if (categoryId !== "all") {
        const cLabel =
          filterOptions?.categories.find((c) => c.value === categoryId)?.label ?? categoryId;
        chips.push(`Category: ${cLabel}`);
      }
      if (customerTypeId !== "all") {
        const tLabel =
          filterOptions?.customerTypes.find((t) => t.value === customerTypeId)?.label ??
          customerTypeId;
        chips.push(`Customer Type: ${tLabel}`);
      }
      if (duePeriod !== "all") chips.push(`Due Window: ${duePeriod.replace(/_/g, " ")}`);

      exportServiceSchedulePdf(exportItems, {
        title: `Service List — ${tabLabels[activeTab]}`,
        activeFilters: chips,
        totalCount: fullRes.pagination.total,
      });
      toast.success(`Downloaded PDF with ${exportItems.length} record(s)`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to export PDF";
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleScheduleService = (row: ServiceScheduleItem) => {
    router.navigate({
      to: "/customers/$id/new-service",
      params: { id: row.customerId },
      search: {
        customerProductId: row.customerProductId,
        lockProduct: true,
        productName: row.productName,
        serialNumber: row.serialNumber ?? undefined,
      },
    });
  };

  const tabCounts = counts ?? data?.tabCounts ?? {
    all: 0,
    amc: 0,
    warranty: 0,
    paid: 0,
    pending: 0,
  };
  const items = data?.items ?? [];
  const totalItems = data?.pagination.total ?? 0;

  const sortedItems = useMemo(() => {
    if (!sortBy || !sortOrder) {
      return [...items].sort((a, b) => {
        const aActive = Boolean(a.openServiceNumber);
        const bActive = Boolean(b.openServiceNumber);
        if (aActive !== bActive) return aActive ? -1 : 1;
        return 0;
      });
    }
    return [...items].sort((a, b) =>
      compareSortValues(a[sortBy], b[sortBy], sortOrder, "date")
    );
  }, [items, sortBy, sortOrder]);

  const visibleIds = useMemo(() => items.map((i) => i.customerProductId), [items]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedIds.has(id)) && !allVisibleSelected;

  const toggleSelectAllVisible = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of visibleIds) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  };

  const toggleSelectRow = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  return (
    <AppShell title="Service List">
      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <button
          type="button"
          className="text-left cursor-pointer"
          onClick={() => {
            setActiveTab("all");
            setCurrentPage(1);
          }}
        >
          <StatCard label="All Products" value={String(tabCounts.all)} icon={Wrench} />
        </button>
        <button
          type="button"
          className="text-left cursor-pointer"
          onClick={() => {
            setActiveTab("amc");
            setCurrentPage(1);
          }}
        >
          <StatCard label="AMC Covered" value={String(tabCounts.amc)} icon={ShieldCheck} tone="success" />
        </button>
        <button
          type="button"
          className="text-left cursor-pointer"
          onClick={() => {
            setActiveTab("warranty");
            setCurrentPage(1);
          }}
        >
          <StatCard label="Under Warranty" value={String(tabCounts.warranty)} icon={BadgeCheck} tone="info" />
        </button>
        <button
          type="button"
          className="text-left cursor-pointer"
          onClick={() => {
            setActiveTab("paid");
            setCurrentPage(1);
          }}
        >
          <StatCard label="Paid Customers" value={String(tabCounts.paid)} icon={Wallet} tone="warning" />
        </button>
        <button
          type="button"
          className="text-left cursor-pointer"
          onClick={() => {
            setActiveTab("pending");
            setCurrentPage(1);
          }}
        >
          <StatCard
            label="Pending / Missed"
            value={String(tabCounts.pending)}
            icon={AlertTriangle}
            tone="destructive"
          />
        </button>
      </div>

      {/* Coverage & Pending Tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val as ServiceScheduleTab);
            setCurrentPage(1);
          }}
        >
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="all" className="gap-1.5 text-xs">
              All Products
              <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold">
                {tabCounts.all}
              </span>
            </TabsTrigger>
            <TabsTrigger value="amc" className="gap-1.5 text-xs">
              AMC
              <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold">
                {tabCounts.amc}
              </span>
            </TabsTrigger>
            <TabsTrigger value="warranty" className="gap-1.5 text-xs">
              Warranty
              <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold">
                {tabCounts.warranty}
              </span>
            </TabsTrigger>
            <TabsTrigger value="paid" className="gap-1.5 text-xs">
              Paid Customers
              <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold">
                {tabCounts.paid}
              </span>
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-1.5 text-xs">
              Pending / Missed
              <span className="rounded-full bg-destructive/15 text-destructive px-1.5 py-0.5 text-[10px] font-semibold">
                {tabCounts.pending}
              </span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Search & Multi-Filter Bar */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search customer, phone, code, product, serial #..."
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <FilterToggleButton
              isOpen={filtersOpen}
              onToggle={() => setFiltersOpen((prev) => !prev)}
              activeCount={activeFilterCount}
            />
            {(activeFilterCount > 0 || debouncedSearch) && (
              <Button variant="ghost" size="sm" onClick={clearAllFilters} className="gap-1 text-xs">
                <X className="h-3.5 w-3.5" />
                Clear all
              </Button>
            )}
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 rounded-md border bg-primary/5 px-2.5 py-1 text-xs">
                  <span className="font-semibold text-primary">
                    {selectedIds.size} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-muted-foreground hover:text-foreground underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={handleExportPdf}
                  disabled={isExporting || isLoading}
                >
                  {isExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Export Selected PDF ({selectedIds.size})
                </Button>
              </div>
            )}
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={filtersOpen}
          cols={3}
          activeCount={activeFilterCount}
          onReset={clearAllFilters}
        >
            <FilterField label="Zone">
              <Select value={zoneId} onValueChange={handleZoneChange}>
                <SelectTrigger>
                  <SelectValue placeholder="All Zones" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Zones</SelectItem>
                  {(filterOptions?.zones ?? []).map((z) => (
                    <SelectItem key={z.value} value={z.value}>
                      {z.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Area">
              <Select
                value={area}
                onValueChange={(val) => {
                  setArea(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Areas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas</SelectItem>
                  {availableAreas.map((a) => (
                    <SelectItem key={a.value} value={a.value}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Product">
              <Select
                value={productName}
                onValueChange={(val) => {
                  setProductName(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Products" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Products</SelectItem>
                  {(filterOptions?.products ?? []).map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Product Category">
              <Select
                value={productCategoryId}
                onValueChange={(val) => {
                  setProductCategoryId(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Product Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Product Categories</SelectItem>
                  {(filterOptions?.productCategories ?? []).map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Customer Category">
              <Select
                value={categoryId}
                onValueChange={(val) => {
                  setCategoryId(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {(filterOptions?.categories ?? []).map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Customer Type">
              <Select
                value={customerTypeId}
                onValueChange={(val) => {
                  setCustomerTypeId(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Customer Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customer Types</SelectItem>
                  {(filterOptions?.customerTypes ?? []).map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Service Due Window">
              <Select
                value={duePeriod}
                onValueChange={(val) => {
                  setDuePeriod(val as ServiceScheduleDuePeriod);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Dates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Dates</SelectItem>
                  <SelectItem value="overdue">Overdue Only</SelectItem>
                  <SelectItem value="today">Due Today</SelectItem>
                  <SelectItem value="this_week">Due This Week (7d)</SelectItem>
                  <SelectItem value="this_month">Due This Month</SelectItem>
                  <SelectItem value="last_month">Last Month Due</SelectItem>
                  <SelectItem value="custom">Custom Date Range</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>

            {duePeriod === "custom" && (
              <>
                <FilterField label="From Due Date">
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </FilterField>
                <FilterField label="To Due Date">
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => {
                      setToDate(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </FilterField>
              </>
            )}
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={clearAllFilters} />

      {/* Main Product Service Table */}
      <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/70 bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="w-10 px-3 py-3 text-center">
                  <Checkbox
                    checked={
                      allVisibleSelected
                        ? true
                        : someVisibleSelected
                          ? "indeterminate"
                          : false
                    }
                    onCheckedChange={(checked) => toggleSelectAllVisible(checked === true)}
                    aria-label="Select all visible rows"
                  />
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Customer &amp; Location</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Product &amp; Category</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Coverage Tag</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Service Limit</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">
                  <TableSortHeader
                    label="Last Service"
                    sortKey="lastServiceDate"
                    activeSortBy={sortBy}
                    activeSortOrder={sortOrder}
                    onSort={(key, order) => {
                      setSortBy(key as "lastServiceDate" | "nextServiceDate");
                      setSortOrder(order);
                      setCurrentPage(1);
                    }}
                  />
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left">
                  <TableSortHeader
                    label="Upcoming Due"
                    sortKey="nextServiceDate"
                    activeSortBy={sortBy}
                    activeSortOrder={sortOrder}
                    onSort={(key, order) => {
                      setSortBy(key as "lastServiceDate" | "nextServiceDate");
                      setSortOrder(order);
                      setCurrentPage(1);
                    }}
                  />
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span className="text-xs font-medium">Loading product service schedule...</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground text-xs">
                    No customer products found matching the selected filters.
                  </td>
                </tr>
              ) : (
                sortedItems.map((row) => (
                  <tr
                    key={row.customerProductId}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-3 py-3 align-top text-center">
                      <Checkbox
                        checked={selectedIds.has(row.customerProductId)}
                        onCheckedChange={(checked) =>
                          toggleSelectRow(row.customerProductId, checked === true)
                        }
                        aria-label={`Select ${row.customerName} - ${row.productName}`}
                      />
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="space-y-1.5 w-[260px]">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              className="text-left font-semibold text-foreground hover:text-primary hover:underline cursor-pointer"
                              onClick={() =>
                                router.navigate({
                                  to: "/customers/$id",
                                  params: { id: row.customerId },
                                })
                              }
                            >
                              {row.customerName}
                            </button>
                            {row.isGuest && (
                              <Badge
                                variant="outline"
                                className="text-[9px] px-1.5 py-0 font-bold uppercase bg-amber-500/10 text-amber-700 border-amber-300"
                              >
                                Guest
                              </Badge>
                            )}
                          </div>
                          {row.customerPhone && (
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-muted-foreground font-mono">
                              <Phone className="h-3 w-3 shrink-0 text-primary/70" />
                              <span>{row.customerPhone}</span>
                            </div>
                          )}
                        </div>
                        {(row.zoneName || row.area || row.customerAddress) && (
                          <div className="rounded-md border border-border/70 bg-muted/30 px-2.5 py-1.5 text-[11px] space-y-0.5">
                            {(row.zoneName || row.area) && (
                              <div className="flex items-start gap-1 font-medium text-foreground">
                                <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                                <span className="break-words whitespace-normal leading-snug">
                                  {[row.zoneName, row.area].filter(Boolean).join(" · ")}
                                </span>
                              </div>
                            )}
                            {row.customerAddress && (
                              <div className="break-words whitespace-normal text-[10px] leading-snug text-muted-foreground pl-4">
                                {row.customerAddress}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold text-foreground">{row.productName}</div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {row.productCategoryName || row.categoryName || "—"}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <StatusBadge tone={coverageTone[row.coverageTag]}>
                        {row.coverageTag}
                      </StatusBadge>
                      {row.coverageTag === "AMC" && row.amcEndDate && (
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          Ends {formatDisplayDate(row.amcEndDate)}
                        </div>
                      )}
                      {row.coverageTag === "Warranty" && row.warrantyEndDate && (
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          Till {formatDisplayDate(row.warrantyEndDate)}
                        </div>
                      )}
                      {row.expiredEntitlementNote && (
                        <div className="mt-1 text-[10px] font-medium text-destructive">
                          {row.expiredEntitlementNote}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top text-xs">
                      <div className="font-medium text-foreground">{row.serviceLimitLabel}</div>
                      {row.amcPlanName && (
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {row.amcPlanName}
                        </div>
                      )}
                      {(row.coverageTag === "AMC" || row.coverageTag === "Warranty") &&
                        (row.totalVisitsCount ?? 0) > 0 && (
                          <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                            <span className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-foreground">
                              {row.completedVisitsCount ?? 0}/{row.totalVisitsCount}
                            </span>
                            <span className="text-muted-foreground">
                              ({row.remainingVisitsCount ?? Math.max(0, (row.totalVisitsCount ?? 0) - (row.completedVisitsCount ?? 0))} left)
                            </span>
                          </div>
                        )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      {row.lastServiceDate ? (
                        <>
                          <div className="text-xs font-medium text-foreground">
                            {formatDisplayDate(row.lastServiceDate)}
                          </div>
                          {row.lastServiceNumber && (
                            <div className="mt-0.5 text-[11px] text-muted-foreground">
                              {row.lastServiceNumber}
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">No prior service</span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {row.openServiceNumber ? (
                          <StatusBadge tone="success">
                            Active
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone={dueTone[row.dueStatus]}>{row.dueStatus}</StatusBadge>
                        )}
                        {row.missedCyclesCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setMissedModalRow(row)}
                            className="cursor-pointer"
                            title="View unresolved missed service cycles"
                          >
                            <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                              Missed ({row.missedCyclesCount})
                            </Badge>
                          </button>
                        )}
                      </div>
                      {row.openServiceNumber ? (
                        <div className="mt-1 text-xs font-medium text-muted-foreground">
                          {row.openServiceStatus === "Pending Approval"
                            ? "Pending Office Approval"
                            : row.openServiceStatus || "In Progress"}
                        </div>
                      ) : (
                        <>
                          <div className="mt-1 text-xs font-medium text-foreground">
                            {row.nextServiceDate ? formatDisplayDate(row.nextServiceDate) : "—"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {formatDueDaysLabel(row.daysUntilDue)}
                            {activeTab === "pending" && row.missedCyclesCount > 0
                              ? ` · ${row.missedCyclesCount} cycle${row.missedCyclesCount > 1 ? "s" : ""} missed`
                              : ""}
                          </div>
                        </>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1 text-xs"
                        disabled={Boolean(row.openServiceNumber)}
                        title={
                          row.openServiceNumber
                            ? `Active service (${row.openServiceNumber}) is already scheduled. Close or cancel it first.`
                            : "Schedule a new service"
                        }
                        onClick={() => handleScheduleService(row)}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        {row.openServiceNumber ? "Active" : "Schedule"}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          disabled={isLoading}
          pageSizeOptions={[10, 25, 50, 100]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </Card>

      <Dialog
        open={Boolean(missedModalRow)}
        onOpenChange={(open) => {
          if (!open) setMissedModalRow(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unresolved Missed Services</DialogTitle>
            <DialogDescription>
              {missedModalRow?.customerName} · {missedModalRow?.productName}
              {missedModalRow?.lastServiceDate
                ? ` (Last completed: ${formatDisplayDate(missedModalRow.lastServiceDate)})`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2 max-h-72 overflow-y-auto">
            {(missedModalRow?.missedCycleDates ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No unresolved missed service dates.</p>
            ) : (
              (missedModalRow?.missedCycleDates ?? []).map((dt, idx) => (
                <div
                  key={`${dt}-${idx}`}
                  className="flex items-center justify-between rounded-lg border bg-destructive/5 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-foreground">
                      Missed Cycle #{idx + 1}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Due date: {formatDisplayDate(dt)}
                    </div>
                  </div>
                  <Badge variant="destructive" className="text-[10px]">
                    Unresolved
                  </Badge>
                </div>
              ))
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" size="sm" onClick={() => setMissedModalRow(null)}>
              Close
            </Button>
            {missedModalRow && (
              <Button
                size="sm"
                onClick={() => {
                  const target = missedModalRow;
                  setMissedModalRow(null);
                  handleScheduleService(target);
                }}
              >
                Schedule Service
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

