import React, { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PaginationBar, StatCard, StatusBadge } from "@/components/data-primitives";
import {
  FilterExpandablePanel,
  FilterField,
  FilterToggleButton,
  ActiveFilterChips,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Award,
  CheckCircle2,
  Eye,
  Gift,
  IndianRupee,
  LayoutGrid,
  List,
  Loader2,
  Phone,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useReferrals } from "../hooks/useReferrals";
import { AddReferralDrawer } from "./AddReferralDrawer";
import { formatDisplayDate } from "@/lib/date-utils";
import type { CreateReferralInput, ReferralDto } from "@/types/referral.types";

const formatInr = (val?: number | null): string =>
  `₹${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function ReferralsPage() {
  const {
    referrals,
    overview,
    loading,
    error,
    filters,
    setFilters,
    createReferral,
    updateReferral,
  } = useReferrals();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);
  const [editingReferral, setEditingReferral] = useState<ReferralDto | null>(
    null,
  );
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState<"table" | "card">("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setCurrentPage(1);
  }, [referrals.length, filters.search, filters.status, filters.category]);

  const paginatedReferrals = useMemo(() => {
    const source = sortOrder
      ? [...referrals].sort((a, b) =>
          compareSortValues(a.createdDate, b.createdDate, sortOrder, "date")
        )
      : referrals;
    const totalPages = Math.ceil(source.length / pageSize) || 1;
    const activePage = Math.min(currentPage, totalPages);
    const start = (activePage - 1) * pageSize;
    return source.slice(start, start + pageSize);
  }, [referrals, currentPage, pageSize, sortOrder]);

  const activeFilterCount =
    (filters.status && filters.status !== "all" ? 1 : 0) +
    (filters.category ? 1 : 0);

  const handleResetFilters = () => {
    setFilters({ search: filters.search, status: "all" });
    setSortOrder(null);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (filters.status && filters.status !== "all") {
      chips.push({
        id: "status",
        label: "Status",
        value: filters.status,
        onRemove: () => setFilters((prev) => ({ ...prev, status: "all" })),
      });
    }
    if (filters.category) {
      chips.push({
        id: "category",
        label: "Category",
        value: filters.category,
        onRemove: () => setFilters((prev) => ({ ...prev, category: undefined })),
      });
    }
    if (sortOrder) {
      chips.push({
        id: "sortOrder",
        label: "Created",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => setSortOrder(null),
      });
    }
    return chips;
  }, [filters.status, filters.category, sortOrder]);

  const handleOpenCreate = () => {
    setEditingReferral(null);
    setDrawerOpen(true);
  };

  const handleDrawerSubmit = async (
    input: CreateReferralInput,
    editId?: string,
  ) => {
    if (editId) {
      await updateReferral(editId, input);
      toast.success("Referral profile updated.");
    } else {
      await createReferral(input);
      toast.success(
        "Referral profile created and available in Lead Source dropdowns.",
      );
    }
  };

  return (
    <AppShell
      title="Referral Program"
      subtitle="Manage referral partners, track attributed leads & sales, and approve product commissions."
      actions={
        <Button
          size="sm"
          onClick={handleOpenCreate}
          className="gap-1.5 font-semibold cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Referral
        </Button>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Total Referrals"
          value={String(overview.total)}
          icon={Gift}
          tone="primary"
        />
        <StatCard
          label="Active Profiles"
          value={String(overview.active)}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Referred Leads"
          value={String(overview.referredLeads)}
          icon={Users}
          tone="info"
        />
        <StatCard
          label="Acquired Customers"
          value={String(overview.acquiredCustomers)}
          icon={Award}
          tone="primary"
        />
        <StatCard
          label="Business Generated"
          value={formatInr(overview.businessGenerated)}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          label="Pending Commission"
          value={formatInr(overview.pendingCommission)}
          icon={IndianRupee}
          tone="warning"
        />
      </div>

      {/* Filter bar */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by referral name, company, code, or phone…"
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
              value={filters.search || ""}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters((p) => !p)}
              activeCount={activeFilterCount}
            />

            <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setView("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  view === "table"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
              <button
                type="button"
                onClick={() => setView("card")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  view === "card"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Card</span>
              </button>
            </div>
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={2}
          onReset={handleResetFilters}
        >
          <FilterField label="Status">
            <Select
              value={filters.status || "all"}
              onValueChange={(val) =>
                setFilters((prev) => ({
                  ...prev,
                  status: val as "all" | "Active" | "Inactive",
                }))
              }
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Category">
            <Select
              value={filters.category || "all"}
              onValueChange={(val) =>
                setFilters((prev) => ({
                  ...prev,
                  category: val === "all" ? undefined : val,
                }))
              }
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="Customer">Customer</SelectItem>
                <SelectItem value="Technician">Technician</SelectItem>
                <SelectItem value="Employee">Employee</SelectItem>
                <SelectItem value="Channel Partner">
                  Channel Partner
                </SelectItem>
                <SelectItem value="Agency">Agency</SelectItem>
                <SelectItem value="Dealer">Dealer</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {view === "table" ? (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Loading referral profiles...</span>
              </div>
            ) : error ? (
              <div className="py-12 text-center text-sm text-destructive">
                {error}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                    <th className="px-4 py-3 font-semibold">Referral</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold text-right">Leads</th>
                    <th className="px-4 py-3 font-semibold text-right">Customers</th>
                    <th className="px-4 py-3 font-semibold text-right">Sales</th>
                    <th className="px-4 py-3 font-semibold text-right">Business</th>
                    <th className="px-4 py-3 font-semibold text-right">Commission</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">
                      <TableSortHeader
                        label="Created"
                        sortKey="createdAt"
                        activeSortBy={sortOrder ? "createdAt" : null}
                        activeSortOrder={sortOrder}
                        onSort={(_key, order) => {
                          setSortOrder(order);
                          setCurrentPage(1);
                        }}
                      />
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedReferrals.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-10 text-center text-muted-foreground italic text-xs">
                        No referral profiles found. Click &ldquo;Add Referral&rdquo; to register a referral partner.
                      </td>
                    </tr>
                  ) : (
                    paginatedReferrals.map((ref) => (
                      <tr key={ref.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4">
                          <div className="flex flex-col">
                            <Link
                              to="/referrals/$id"
                              params={{ id: ref.id }}
                              className="font-semibold text-sm hover:underline text-primary"
                            >
                              {ref.name}
                            </Link>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                              <span className="font-mono">{ref.code}</span>
                              {ref.companyName && (
                                <span>• {ref.companyName}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant="outline" className="text-xs">
                            {ref.referralCategory}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col text-xs">
                            <span className="flex items-center gap-1 font-medium">
                              <Phone className="h-3 w-3 text-muted-foreground" />
                              {ref.phone}
                            </span>
                            {(ref.city || ref.email) && (
                              <span className="text-muted-foreground truncate max-w-[180px] mt-0.5">
                                {ref.city || ref.email}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums font-medium">
                          {ref.referredLeadsCount ?? 0}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums font-medium">
                          {ref.acquiredCustomersCount ?? 0}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums font-medium">
                          {ref.productSalesCount ?? 0}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums font-semibold">
                          {formatInr(ref.totalBusinessGenerated)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          <div className="flex flex-col items-end text-xs">
                            <span className="font-semibold">
                              {formatInr(ref.totalCommissionEarned)}
                            </span>
                            <span className="text-muted-foreground">
                              Pending: {formatInr(ref.pendingCommission)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge
                            tone={ref.status === "Active" ? "success" : "muted"}
                          >
                            {ref.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-4 text-xs text-muted-foreground tabular-nums">
                          {formatDisplayDate(ref.createdDate)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground ml-auto"
                          >
                            <Link to="/referrals/$id" params={{ id: ref.id }}>
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
          <PaginationBar
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={referrals.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      ) : (
        <>
          {loading ? (
            <div className="mt-4 flex items-center justify-center py-16 text-muted-foreground gap-2 border rounded-xl bg-card">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading referral profiles...</span>
            </div>
          ) : error ? (
            <div className="mt-4 py-12 text-center text-sm text-destructive border rounded-xl bg-card">
              {error}
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedReferrals.map((ref) => (
                <Card
                  key={ref.id}
                  className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-shadow"
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to="/referrals/$id"
                          params={{ id: ref.id }}
                          className="font-semibold text-sm hover:underline text-primary truncate block"
                        >
                          {ref.name}
                        </Link>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <span className="font-mono">{ref.code}</span>
                          {ref.companyName && <span className="truncate">• {ref.companyName}</span>}
                        </div>
                      </div>
                      <StatusBadge tone={ref.status === "Active" ? "success" : "muted"}>
                        {ref.status}
                      </StatusBadge>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <Badge variant="outline" className="text-xs">
                        {ref.referralCategory}
                      </Badge>
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {ref.phone}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/30 p-2.5 text-center text-xs">
                      <div>
                        <div className="text-muted-foreground text-[10px]">Leads</div>
                        <div className="font-bold tabular-nums">{ref.referredLeadsCount ?? 0}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground text-[10px]">Customers</div>
                        <div className="font-bold tabular-nums">{ref.acquiredCustomersCount ?? 0}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground text-[10px]">Sales</div>
                        <div className="font-bold tabular-nums">{ref.productSalesCount ?? 0}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t pt-2.5 text-xs">
                      <div>
                        <div className="text-muted-foreground text-[10px]">Business Generated</div>
                        <div className="font-bold tabular-nums">{formatInr(ref.totalBusinessGenerated)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-muted-foreground text-[10px]">Pending Comm.</div>
                        <div className="font-semibold tabular-nums">{formatInr(ref.pendingCommission)}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-muted-foreground">
                        {formatDisplayDate(ref.createdDate)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
                      >
                        <Link to="/referrals/$id" params={{ id: ref.id }}>
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {paginatedReferrals.length === 0 && (
                <div className="col-span-full p-12 text-center text-muted-foreground border rounded-xl bg-card text-xs italic">
                  No referral profiles found. Click &ldquo;Add Referral&rdquo; to register a referral partner.
                </div>
              )}
            </div>
          )}
          <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
            <PaginationBar
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={referrals.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </Card>
        </>
      )}

      <AddReferralDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialReferral={editingReferral}
        onSubmit={handleDrawerSubmit}
      />
    </AppShell>
  );
}
