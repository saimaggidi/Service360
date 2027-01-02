import { Link } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { PaginationBar, StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { customerService } from "../services/customer.service";
import type { CustomerApiItem, CustomerStatsApiResponse, GuestOverviewDto } from "@/types/customer.types";
import type { MasterOptionItem } from "@/types/masters.types";
import { mastersService } from "@/features/masters";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  UserRound,
  UserCheck,
  UserX,
  UserPlus,
  Plus,
  Search,
  LayoutGrid,
  Map as MapIcon,
  List,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
} from "lucide-react";
import { CustomerBulkImportDialog } from "./CustomerBulkImportDialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  ActiveFilterChips,
  TableSortHeader,
  getSortChipLabel,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { cn } from "@/lib/utils";
import { formatDisplayDate as formatCustomerDate } from "@/lib/date-utils";

type ViewMode = "table" | "grid" | "map";

export function CustomersPage() {
  const [view, setView] = useState<ViewMode>("table");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const [customerSegmentFilter, setCustomerSegmentFilter] = useState<"All" | "B2B" | "B2C">("All");
  const [zoneFilter, setZoneFilter] = useState("All");
  const [productCategoryFilter, setProductCategoryFilter] = useState("All");
  const [productFilter, setProductFilter] = useState("All");
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"createdAt" | "customerSegment" | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [customerTypeTab, setCustomerTypeTab] = useState<"registered" | "guest">("registered");
  const [convertingGuest, setConvertingGuest] = useState<CustomerApiItem | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const [customersList, setCustomersList] = useState<CustomerApiItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<{
    total: number;
    active: number;
    inactive: number;
    newThisMonth: number;
  } | null>(null);
  const [guestOverview, setGuestOverview] = useState<GuestOverviewDto | null>(null);

  // Master options for filters loaded on-demand when filter panel is toggled
  const [statusOptions, setStatusOptions] = useState<MasterOptionItem[]>([]);
  const [locationOptions, setLocationOptions] = useState<MasterOptionItem[]>([]);
  const [productCategoryOptions, setProductCategoryOptions] = useState<MasterOptionItem[]>([]);
  const [productOptions, setProductOptions] = useState<MasterOptionItem[]>([]);
  const [serviceCategoryOptions, setServiceCategoryOptions] = useState<MasterOptionItem[]>([]);
  const [loadingFilterOptions, setLoadingFilterOptions] = useState(false);
  const filterOptionsLoadedRef = useRef(false);

  const loadFilterOptions = useCallback(async (force = false) => {
    if (filterOptionsLoadedRef.current && !force) return;
    try {
      setLoadingFilterOptions(true);
      const [tagsRes, locsRes, catsRes, prodsRes, svcCatsRes] = await Promise.allSettled([
        mastersService.getOptions("customer-tags"),
        mastersService.getOptions("locations"),
        mastersService.getOptions("product-categories"),
        mastersService.getOptions("products"),
        mastersService.getOptions("service-types"),
      ]);

      const extractOptionRecords = (
        res: MasterOptionItem[] | { data?: MasterOptionItem[] } | unknown
      ): MasterOptionItem[] => {
        if (Array.isArray(res)) return res as MasterOptionItem[];
        if (res && typeof res === "object" && "data" in res && Array.isArray((res as { data?: unknown }).data)) {
          return (res as { data: MasterOptionItem[] }).data;
        }
        return [];
      };

      if (tagsRes.status === "fulfilled") {
        setStatusOptions(extractOptionRecords(tagsRes.value));
      }
      if (locsRes.status === "fulfilled") {
        setLocationOptions(extractOptionRecords(locsRes.value));
      }
      if (catsRes.status === "fulfilled") {
        setProductCategoryOptions(extractOptionRecords(catsRes.value));
      }
      if (prodsRes.status === "fulfilled") {
        setProductOptions(extractOptionRecords(prodsRes.value));
      }
      if (svcCatsRes.status === "fulfilled") {
        setServiceCategoryOptions(extractOptionRecords(svcCatsRes.value));
      }
      filterOptionsLoadedRef.current = true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[CustomersPage] Failed to load filter options:", msg);
    } finally {
      setLoadingFilterOptions(false);
    }
  }, []);

  // Debounce search query
  useEffect(() => {
    if (q === debouncedQ) return;
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [q, debouncedQ]);

  const handleConfirmConvert = async () => {
    if (!convertingGuest) return;
    try {
      setIsConverting(true);
      await customerService.convertGuestToRegular(convertingGuest.id);
      toast.success(`${convertingGuest.name} successfully converted to regular registered customer!`);
      setConvertingGuest(null);
      fetchCustomers();
      fetchStats();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to convert guest customer");
    } finally {
      setIsConverting(false);
    }
  };

  // Fetch customers from GET /api/customers
  const fetchCustomers = useCallback(() => {
    setLoading(true);
    let isCancelled = false;

    customerService
      .listCustomers({
        page: currentPage,
        limit: pageSize,
        search: debouncedQ,
        zoneId: zoneFilter !== "All" ? zoneFilter : undefined,
        status: statusFilter !== "All" ? statusFilter : undefined,
        tagId: statusFilter !== "All" ? statusFilter : undefined,
        customerSegment: customerSegmentFilter !== "All" ? customerSegmentFilter : undefined,
        productCategoryId: productCategoryFilter !== "All" ? productCategoryFilter : undefined,
        productId: productFilter !== "All" ? productFilter : undefined,
        serviceCategory:
          customerTypeTab === "guest" && serviceCategoryFilter !== "All"
            ? serviceCategoryFilter
            : undefined,
        isGuest: customerTypeTab === "guest",
        sortBy: sortBy ?? undefined,
        sortOrder: sortOrder ?? undefined,
      })
      .then((res) => {
        if (!isCancelled) {
          setCustomersList(res.data);
          setTotalElements(res.totalElements);
          setTotalPages(res.totalPages || 1);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [currentPage, pageSize, debouncedQ, zoneFilter, statusFilter, customerSegmentFilter, productCategoryFilter, productFilter, serviceCategoryFilter, customerTypeTab, sortBy, sortOrder]);

  useEffect(() => {
    return fetchCustomers();
  }, [fetchCustomers]);

  // Fetch customer & guest statistics in parallel on mount / refresh
  const fetchStats = useCallback(() => {
    let isCurrent = true;
    void Promise.allSettled([
      customerService.getOverview(),
      customerService.getGuestOverview(),
    ]).then(([regRes, guestRes]) => {
      if (!isCurrent) return;
      if (regRes.status === "fulfilled") {
        setOverview(regRes.value);
      } else {
        const msg = regRes.reason instanceof Error ? regRes.reason.message : String(regRes.reason);
        console.warn("[CustomersPage] Failed to load customer overview:", msg);
      }
      if (guestRes.status === "fulfilled") {
        setGuestOverview(guestRes.value);
      } else {
        const msg = guestRes.reason instanceof Error ? guestRes.reason.message : String(guestRes.reason);
        console.warn("[CustomersPage] Failed to load guest overview:", msg);
      }
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    return fetchStats();
  }, [fetchStats]);

  const activeFilterCount =
    customerTypeTab === "guest"
      ? (productCategoryFilter !== "All" ? 1 : 0)
      : (zoneFilter !== "All" ? 1 : 0) +
        (statusFilter !== "All" ? 1 : 0) +
        (customerSegmentFilter !== "All" ? 1 : 0) +
        (productCategoryFilter !== "All" ? 1 : 0) +
        (productFilter !== "All" ? 1 : 0);

  const handleResetFilters = () => {
    setZoneFilter("All");
    setStatusFilter("All");
    setCustomerSegmentFilter("All");
    setProductCategoryFilter("All");
    setProductFilter("All");
    setServiceCategoryFilter("All");
    setSortBy(null);
    setSortOrder(null);
    setCurrentPage(1);
  };

  useEffect(() => {
    if (
      zoneFilter !== "All" ||
      statusFilter !== "All" ||
      productCategoryFilter !== "All" ||
      productFilter !== "All" ||
      serviceCategoryFilter !== "All"
    ) {
      void loadFilterOptions();
    }
  }, [zoneFilter, statusFilter, productCategoryFilter, productFilter, serviceCategoryFilter, loadFilterOptions]);

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (zoneFilter !== "All") {
      const matchedZone = locationOptions.find(
        (loc) => (loc.id || loc._id || loc.code || loc.name || "") === zoneFilter
      );
      const zoneLabel = matchedZone
        ? matchedZone.name || matchedZone.label || matchedZone.code || zoneFilter
        : zoneFilter;
      chips.push({
        id: "zoneFilter",
        label: "Zone",
        value: zoneLabel,
        onRemove: () => {
          setZoneFilter("All");
          setCurrentPage(1);
        },
      });
    }
    if (statusFilter !== "All") {
      const matchedStatus = statusOptions.find(
        (opt) => (opt.id || opt._id || opt.code || opt.name || "") === statusFilter
      );
      const statusLabel = matchedStatus
        ? matchedStatus.name || matchedStatus.label || matchedStatus.code || statusFilter
        : statusFilter;
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusLabel,
        onRemove: () => {
          setStatusFilter("All");
          setCurrentPage(1);
        },
      });
    }
    if (productFilter !== "All") {
      const matchedProduct = productOptions.find(
        (prod) => String(prod.productId || prod.id || prod._id || prod.code || prod.name || "") === productFilter
      );
      const productLabel = matchedProduct
        ? String(
            matchedProduct.name ||
              matchedProduct.productName ||
              matchedProduct.label ||
              matchedProduct.code ||
              productFilter
          )
        : productFilter;
      chips.push({
        id: "productFilter",
        label: "Product",
        value: productLabel,
        onRemove: () => {
          setProductFilter("All");
          setCurrentPage(1);
        },
      });
    }
    if (productCategoryFilter !== "All") {
      const matchedCat = productCategoryOptions.find(
        (cat) => String(cat.id || cat._id || cat.code || cat.name || "") === productCategoryFilter
      );
      const catLabel = matchedCat
        ? String(matchedCat.name || matchedCat.label || matchedCat.code || productCategoryFilter)
        : productCategoryFilter;
      chips.push({
        id: "productCategoryFilter",
        label: "Product Category",
        value: catLabel,
        onRemove: () => {
          setProductCategoryFilter("All");
          setCurrentPage(1);
        },
      });
    }
    if (customerTypeTab === "guest" && serviceCategoryFilter !== "All") {
      chips.push({
        id: "serviceCategoryFilter",
        label: "Service Category",
        value: serviceCategoryFilter,
        onRemove: () => {
          setServiceCategoryFilter("All");
          setCurrentPage(1);
        },
      });
    }
    if (customerSegmentFilter !== "All") {
      chips.push({
        id: "customerSegmentFilter",
        label: "Type",
        value: customerSegmentFilter,
        onRemove: () => {
          setCustomerSegmentFilter("All");
          setCurrentPage(1);
        },
      });
    }
    if (sortBy && sortOrder) {
      chips.push({
        id: "sortOrder",
        label: sortBy === "customerSegment" ? "Customer Type" : "Created Date",
        value:
          sortBy === "customerSegment"
            ? sortOrder === "asc"
              ? "B2B First"
              : "B2C First"
            : getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortBy(null);
          setSortOrder(null);
          setCurrentPage(1);
        },
      });
    }
    return chips;
  }, [zoneFilter, statusFilter, customerSegmentFilter, productFilter, sortBy, sortOrder, locationOptions, statusOptions, productOptions]);

  const activeCount = useMemo(() => {
    return customersList.filter((c) => c.status === "Active").length;
  }, [customersList]);

  const inactiveCount = useMemo(() => {
    return customersList.filter((c) => c.status === "Inactive").length;
  }, [customersList]);

  // Compute stats values directly from GET /api/customers/overview with fallback to list
  const totalCustomerCount = overview?.total ?? totalElements;
  const activeCustomerCount = overview ? overview.active : (activeCount || (totalElements > 0 ? totalElements : 0));
  const inactiveCustomerCount = overview ? overview.inactive : inactiveCount;

  const statCardsData = useMemo(() => {
    if (customerTypeTab === "guest") {
      const guestTotal = guestOverview?.guestTotal ?? totalElements;
      const totalServices = guestOverview?.guestServiceCalls ?? 0;
      const totalRevenue = guestOverview?.guestSpendTotal ?? 0;
      return [
        {
          label: "Total Guest Customers",
          value: guestTotal.toLocaleString("en-IN"),
          icon: UserX,
          subtext: "Temporary / direct walk-in contacts",
          tone: "warning" as StatusTone,
          valueClassName: "text-amber-600 dark:text-amber-400",
        },
        {
          label: "Guest Service Calls",
          value: totalServices.toLocaleString("en-IN"),
          icon: UserCheck,
          subtext: "Service requests logged for guests",
          tone: "info" as StatusTone,
          valueClassName: "text-foreground",
        },
        {
          label: "Guest Spend & Dues",
          value: `₹${totalRevenue.toLocaleString("en-IN")}`,
          icon: UserRound,
          subtext: "Revenue collected & outstanding",
          tone: "success" as StatusTone,
          valueClassName: "text-emerald-600 dark:text-emerald-400",
        },
      ];
    }
    return [
      {
        label: "Total Customer",
        value: totalCustomerCount.toLocaleString("en-IN"),
        icon: UserRound,
        subtext: overview?.newThisMonth ? `+${overview.newThisMonth} this month` : undefined,
        tone: "primary" as StatusTone,
        valueClassName: "text-foreground",
      },
      {
        label: "Active Customer",
        value: activeCustomerCount.toLocaleString("en-IN"),
        icon: UserCheck,
        subtext: totalCustomerCount > 0 ? `${Math.round((activeCustomerCount / totalCustomerCount) * 100)}% active rate` : undefined,
        tone: "success" as StatusTone,
        valueClassName: "text-emerald-600 dark:text-emerald-400",
      },
      {
        label: "Inactive Customer",
        value: inactiveCustomerCount.toLocaleString("en-IN"),
        icon: UserX,
        subtext: "Needs re-engagement",
        tone: "muted" as StatusTone,
        valueClassName: "text-muted-foreground",
      },
      {
        label: "New This Month",
        value: (overview?.newThisMonth ?? 0).toLocaleString("en-IN"),
        icon: Sparkles,
        subtext: "Added in the last 30 days",
        tone: "info" as StatusTone,
        valueClassName: "text-foreground",
      },
    ];
  }, [customerTypeTab, overview, guestOverview, totalElements, customersList, totalCustomerCount, activeCustomerCount, inactiveCustomerCount]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + customersList.length, totalElements);

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {customerTypeTab === "guest" ? "Guest Customers Directory" : "All Customer List"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              fetchCustomers();
              fetchStats();
            }}
            disabled={loading}
            className="h-9 gap-1.5 cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </Button>

          {hasPermission("customers:create") && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setImportOpen(true)}
                className="h-9 gap-1.5 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Import Customers CSV
              </Button>
              <Button size="sm" asChild>
                <Link to="/customers/new">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Customer
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Customer Category Segmented Tabs */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 p-1 bg-muted/60 rounded-xl border border-border/80">
          <button
            type="button"
            onClick={() => {
              setCustomerTypeTab("registered");
              setServiceCategoryFilter("All");
              setCurrentPage(1);
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              customerTypeTab === "registered"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserRound className="h-3.5 w-3.5" />
            <span>Registered Customers</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-primary/10 text-primary font-bold">
              {overview?.total ?? 0}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomerTypeTab("guest");
              setZoneFilter("All");
              setStatusFilter("All");
              setCustomerSegmentFilter("All");
              setProductFilter("All");
              setServiceCategoryFilter("All");
              setCurrentPage(1);
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              customerTypeTab === "guest"
                ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 shadow-xs font-bold border border-amber-500/30"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserX className="h-3.5 w-3.5" />
            <span>Guest Customers</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/25 text-amber-800 dark:text-amber-300 font-bold">
              {guestOverview?.guestTotal ?? 0}
            </span>
          </button>
        </div>

        {customerTypeTab === "guest" && (
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>Guest customers have simplified profiles (no AMC/Warranty tabs) and can be converted to registered anytime.</span>
          </div>
        )}
      </div>

      {/* Stat cards */}
      <div
        className={cn(
          "mt-3 grid grid-cols-2 gap-3",
          customerTypeTab === "guest" ? "md:grid-cols-3" : "md:grid-cols-4"
        )}
      >
        {statCardsData.map((s) => (
          <StatCard
            key={s.label}
            label={s.label}
            value={s.value}
            hint={s.subtext}
            icon={s.icon}
            tone={s.tone}
            valueClassName={s.valueClassName}
          />
        ))}
      </div>

      {/* Filter bar */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by customer name, phone, code or city…"
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => {
                const next = !showFilters;
                setShowFilters(next);
                if (next) {
                  void loadFilterOptions();
                }
              }}
              activeCount={activeFilterCount}
            />

            <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
              <ViewToggleBtn
                active={view === "table"}
                onClick={() => setView("table")}
                icon={List}
                label="Table"
              />
              <ViewToggleBtn
                active={view === "grid"}
                onClick={() => setView("grid")}
                icon={LayoutGrid}
                label="Grid"
              />
              <ViewToggleBtn
                active={view === "map"}
                onClick={() => setView("map")}
                icon={MapIcon}
                label="Map"
              />
            </div>
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={customerTypeTab === "guest" ? 2 : 4}
          onReset={handleResetFilters}
        >
          {customerTypeTab !== "guest" && (
            <>
              <FilterField label="Customer Type">
            <Select
              value={customerSegmentFilter}
              onValueChange={(val) => {
                setCustomerSegmentFilter(val as "All" | "B2B" | "B2C");
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All (B2B &amp; B2C)</SelectItem>
                <SelectItem value="B2B">B2B</SelectItem>
                <SelectItem value="B2C">B2C</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Zone">
            <Select
              value={zoneFilter}
              onValueChange={(val) => {
                setZoneFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Zones" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Zones</SelectItem>
                {loadingFilterOptions && locationOptions.length === 0 ? (
                  <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Loading zones...
                  </div>
                ) : (
                  locationOptions.map((loc) => {
                    const locId = loc.id || loc._id || loc.code || loc.name || "";
                    const label = loc.name || loc.label || loc.code || locId;
                    return (
                      <SelectItem key={locId} value={locId}>
                        {label}
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Customer Tag">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Tags" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Tags</SelectItem>
                {loadingFilterOptions && statusOptions.length === 0 ? (
                  <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Loading status options...
                  </div>
                ) : statusOptions.length === 0 ? (
                  <div className="p-2 text-center text-xs text-muted-foreground">
                    No status options found
                  </div>
                ) : (
                  statusOptions.map((opt) => {
                    const optId = opt.id || opt._id || opt.code || opt.name || "";
                    const label = opt.name || opt.label || opt.code || optId;
                    return (
                      <SelectItem key={optId} value={optId}>
                        {label}
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
          </FilterField>
            </>
          )}

          <FilterField label="Product Category">
            <Select
              value={productCategoryFilter}
              onValueChange={(val) => {
                setProductCategoryFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Product Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Product Categories</SelectItem>
                {loadingFilterOptions && productCategoryOptions.length === 0 ? (
                  <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Loading categories...
                  </div>
                ) : productCategoryOptions.length === 0 ? (
                  <div className="p-2 text-center text-xs text-muted-foreground">
                    No categories found
                  </div>
                ) : (
                  productCategoryOptions.map((cat) => {
                    const catId = String(cat.id || cat._id || cat.code || cat.name || "");
                    const label = String(cat.name || cat.label || cat.code || catId);
                    return (
                      <SelectItem key={catId} value={catId}>
                        {label}
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
          </FilterField>

          {customerTypeTab !== "guest" && (
            <FilterField label="Product">
            <Select
              value={productFilter}
              onValueChange={(val) => {
                setProductFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Products" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Products</SelectItem>
                {loadingFilterOptions && productOptions.length === 0 ? (
                  <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Loading products...
                  </div>
                ) : productOptions.length === 0 ? (
                  <div className="p-2 text-center text-xs text-muted-foreground">
                    No products found
                  </div>
                ) : (
                  productOptions.map((prod) => {
                    const prodId = String(prod.productId || prod.id || prod._id || prod.code || prod.name || "");
                    const label = String(prod.name || prod.productName || prod.label || prod.code || prodId);
                    return (
                      <SelectItem key={prodId} value={prodId}>
                        {label}
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
          </FilterField>
          )}
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* Views */}
      {view === "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">SL.No.</th>
                  <th className="px-4 py-3 font-semibold">
                    <TableSortHeader
                      label={customerTypeTab === "guest" ? "Guest Customer" : "Customer"}
                      sortKey="customerSegment"
                      activeSortBy={sortBy}
                      activeSortOrder={sortOrder}
                      ascLabel="B2B First"
                      descLabel="B2C First"
                      onSort={(_key, order) => {
                        setSortBy(order ? "customerSegment" : null);
                        setSortOrder(order);
                        setCurrentPage(1);
                      }}
                    />
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    {customerTypeTab === "guest" ? "Product Category" : "Area / City"}
                  </th>
                  <th className="px-4 py-3 font-semibold">{customerTypeTab === "guest" ? "Service Calls / Visits" : "Products"}</th>
                  {customerTypeTab === "guest" && (
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Next Service Date</th>
                  )}
                  <th className="px-4 py-3 font-semibold">
                    <TableSortHeader
                      label={customerTypeTab === "guest" ? "First Visit Date" : "Created Date"}
                      sortKey="createdAt"
                      activeSortBy={sortBy}
                      activeSortOrder={sortOrder}
                      onSort={(_key, order) => {
                        setSortBy(order ? "createdAt" : null);
                        setSortOrder(order);
                        setCurrentPage(1);
                      }}
                    />
                  </th>
                  <th className="px-4 py-3 font-semibold">Status / Type</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={customerTypeTab === "guest" ? 8 : 7} className="p-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs font-medium">Loading customer records from server...</span>
                      </div>
                    </td>
                  </tr>
                ) : customersList.length === 0 ? (
                  <tr>
                    <td colSpan={customerTypeTab === "guest" ? 8 : 7} className="p-12 text-center text-muted-foreground">
                      <div className="text-sm font-medium">No customers found</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {debouncedQ || zoneFilter !== "All" || statusFilter !== "All" || customerSegmentFilter !== "All" || productFilter !== "All"
                          ? "Try adjusting your search query or filters"
                          : "Create your first customer to get started"}
                      </div>
                    </td>
                  </tr>
                ) : (
                  customersList.map((r, i) => {
                    const serialNo = String((currentPage - 1) * pageSize + i + 1).padStart(2, "0");
                    const addressSnippet = [r.mainArea, r.city].filter(Boolean).join(", ") || "—";
                    const createdFormatted = formatCustomerDate(r.createdAt);

                    return (
                      <tr key={r.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                        <td className="px-4 py-4">
                          <Link to="/customers/$id" params={{ id: r.id }} className="block group">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                                {r.name}
                              </span>
                              {r.customerSegment === "B2B" && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                                  B2B
                                </span>
                              )}
                            </div>
                            {r.tradeName && (
                              <div className="text-xs text-muted-foreground font-medium">Trade: {r.tradeName}</div>
                            )}
                            {r.contactPerson && r.contactPerson !== r.name && (
                              <div className="text-xs text-muted-foreground mt-0.5">
                                {r.contactPerson}
                                {r.designation && <span className="opacity-75"> ({r.designation})</span>}
                              </div>
                            )}
                            <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
                              {r.phone}
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-4 max-w-[280px]">
                          {customerTypeTab === "guest" ? (
                            r.productCategoryNames && r.productCategoryNames.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {r.productCategoryNames.map((cat) => (
                                  <Badge
                                    key={cat}
                                    variant="outline"
                                    className="bg-primary/10 text-primary border-primary/30 text-[10px] font-semibold px-2 py-0.5 whitespace-nowrap"
                                  >
                                    {cat}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )
                          ) : (
                            <>
                              <div className="text-sm leading-relaxed text-foreground/90 font-medium">
                                {addressSnippet}
                              </div>
                              {r.zoneName && (
                                <div className="text-xs text-muted-foreground mt-0.5">
                                  Zone: <span className="font-medium text-foreground/75">{r.zoneName}</span>
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="px-4 py-4 text-foreground/90">
                          <div className="font-medium text-xs">
                            {customerTypeTab === "guest" ? (
                              <span>{r.productsCount ?? 0} {r.productsCount === 1 ? "Service Visit" : "Service Visits"}</span>
                            ) : (
                              <span>{r.productsCount ?? 0} {r.productsCount === 1 ? "Product" : "Products"}</span>
                            )}
                          </div>
                          {(customerTypeTab === "guest" || r.isGuest) && r.totalSpent !== undefined && r.totalSpent > 0 && (
                            <div className="text-xs text-muted-foreground mt-0.5">
                              Spent: ₹{r.totalSpent.toLocaleString("en-IN")}
                            </div>
                          )}
                        </td>
                        {customerTypeTab === "guest" && (
                          <td className="px-4 py-4 tabular-nums text-xs whitespace-nowrap">
                            {r.nextServiceDate ? (
                              <span className="font-semibold text-primary">
                                {formatCustomerDate(r.nextServiceDate)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        )}
                        <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                          {createdFormatted}
                        </td>
                        <td className="px-4 py-4">
                          {customerTypeTab === "guest" || r.isGuest ? (
                            <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 text-[10px] font-bold">
                              Guest Client
                            </Badge>
                          ) : (
                            <StatusBadge tone={r.status === "Active" ? "success" : r.status === "VIP" ? "info" : "muted"}>
                              {r.status || "Active"}
                            </StatusBadge>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button variant="outline" size="sm" asChild className="h-8 text-xs font-semibold cursor-pointer">
                              <Link to="/customers/$id" params={{ id: r.id }}>
                                View
                              </Link>
                            </Button>
                            {(customerTypeTab === "guest" || r.isGuest) && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setConvertingGuest(r)}
                                className="h-8 text-xs font-semibold text-emerald-700 border-emerald-300 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-950/40 cursor-pointer"
                                title="Convert to full registered customer"
                              >
                                <UserPlus className="h-3.5 w-3.5 mr-1" />
                                Convert
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalElements}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      )}

      {view === "grid" && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {customersList.map((r) => (
            <Card key={r.id} className="border-border/70 shadow-[var(--shadow-elegant)] hover:border-primary/40 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{r.name}</div>
                    {r.contactPerson && r.contactPerson !== r.name && (
                      <div className="text-xs text-muted-foreground mt-0.5">{r.contactPerson}</div>
                    )}
                    <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">{r.phone}</div>
                  </div>
                  <StatusBadge tone={r.status === "Active" ? "success" : r.status === "VIP" ? "info" : "muted"}>
                    {r.status || "Active"}
                  </StatusBadge>
                </div>
                <div className="mt-3 text-xs text-foreground/90">
                  <span className="font-medium">{[r.mainArea, r.city].filter(Boolean).join(", ") || "—"}</span>
                  {r.zoneName && <span className="text-muted-foreground ml-1.5">• {r.zoneName}</span>}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {r.productsCount ?? 0} Products
                  {r.totalSpent ? ` • ₹${r.totalSpent.toLocaleString("en-IN")}` : ""}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t">
                  <span className="text-muted-foreground text-[11px]">
                    Created:{" "}
                    <span className="text-foreground tabular-nums">
                      {formatCustomerDate(r.createdAt)}
                    </span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button variant="outline" size="sm" asChild className="h-7 text-xs">
                      <Link to="/customers/$id" params={{ id: r.id }}>
                        View
                      </Link>
                    </Button>
                    {(customerTypeTab === "guest" || r.isGuest) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConvertingGuest(r)}
                        className="h-7 text-xs font-semibold text-emerald-700 border-emerald-300 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-950/40 cursor-pointer"
                        title="Convert to full registered customer"
                      >
                        <UserPlus className="h-3 w-3 mr-1" />
                        Convert
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {customersList.length === 0 && !loading && (
            <div className="col-span-full p-12 text-center text-muted-foreground">
              No customers found
            </div>
          )}
        </div>
      )}

      {view === "map" && (
        <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="grid h-[420px] place-items-center p-4">
            <div className="text-center text-muted-foreground">
              <MapIcon className="mx-auto h-8 w-8" />
              <div className="mt-2 text-sm font-medium">Map view — {totalElements} customers</div>
              <div className="text-xs text-muted-foreground mt-1">Geographic distribution of clients across zones</div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagination for Grid / Map Views */}
      {view !== "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <PaginationBar
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalElements}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      )}

      {/* Convert Guest Customer Confirmation Dialog */}
      <AlertDialog open={Boolean(convertingGuest)} onOpenChange={(open) => !open && setConvertingGuest(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Convert to Registered Customer
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-1 text-sm">
              <div>
                Are you sure you want to convert <span className="font-semibold text-foreground">{convertingGuest?.name}</span> ({convertingGuest?.phone}) into a full registered customer?
              </div>
              <div className="text-xs text-muted-foreground bg-muted/50 p-2.5 rounded-lg border">
                This will grant this customer a full profile with support for AMC contracts, warranties, product registrations, and documents.
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isConverting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isConverting}
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmConvert();
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              {isConverting ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Converting...
                </>
              ) : (
                "Confirm & Convert"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <CustomerBulkImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          fetchCustomers();
          fetchStats();
        }}
      />
    </AppShell>
  );
}

function ViewToggleBtn({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}
