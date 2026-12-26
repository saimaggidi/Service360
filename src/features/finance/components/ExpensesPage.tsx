import { useSearch } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExpenseClaimDrawer, type ExpenseClaimInput } from "./ExpenseClaimDrawer";
import { useAuth } from "@/features/auth";
import { getActiveUser } from "@/lib/permissions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { formatDisplayDate } from "@/lib/date-utils";
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  Wallet,
  Receipt,
  FileText,
  Building,
  User,
  Calendar,
  Download,
  LayoutGrid,
  List,
  RefreshCw,
  Loader2,
  HardHat,
  Pencil,
} from "lucide-react";
import { FilterToggleButton, FilterExpandablePanel, FilterField, StatCard, ActiveFilterChips, TableSortHeader, getSortChipLabel, compareSortValues, type TableSortOrder, type ActiveFilterChipItem } from "@/components/shared";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { expenseService } from "../services/expense.service";
import { mediaService } from "@/features/media/media.service";
import { attachMediaIdsSafe, isMediaUuid } from "@/features/media/components/DispatchAttachmentCard";
import type { ExpenseRecord } from "@/types/expense.types";

export function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [overview, setOverview] = useState<{
    totalAmount: number;
    totalCount: number;
    technicianAmount: number;
    officeAmount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [expenseForFilter, setExpenseForFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);

  const activeFilterCount = (categoryFilter !== "All" ? 1 : 0) + (expenseForFilter !== "All" ? 1 : 0);

  const handleResetFilters = () => {
    setCategoryFilter("All");
    setExpenseForFilter("All");
    setSortOrder(null);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (expenseForFilter !== "All") {
      chips.push({
        id: "expenseForFilter",
        label: "Expense For",
        value: expenseForFilter,
        onRemove: () => setExpenseForFilter("All"),
      });
    }
    if (categoryFilter !== "All") {
      chips.push({
        id: "categoryFilter",
        label: "Category",
        value: categoryFilter,
        onRemove: () => setCategoryFilter("All"),
      });
    }
    if (sortOrder) {
      chips.push({
        id: "sortOrder",
        label: "Date",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => setSortOrder(null),
      });
    }
    return chips;
  }, [expenseForFilter, categoryFilter, sortOrder]);

  // Form & modal states
  const { user } = useAuth();
  const currentUserName = user?.name || getActiveUser()?.name || "Administrator";
  const searchParams = (useSearch({ strict: false }) || {}) as { editId?: string };
  const routeEditId = searchParams.editId || "";
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const handledEditIdRef = useRef<string | null>(null);

  // Fetch expenses from API
  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const [res, ov] = await Promise.all([
        expenseService.list(),
        expenseService.getOverview().catch(() => null),
      ]);
      setExpenses(res.data);
      if (ov) setOverview(ov);
    } catch (err: unknown) {
      console.error("Failed to load expenses:", err);
      toast.error("Could not fetch expense claims from server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    if (!routeEditId || loading || handledEditIdRef.current === routeEditId) return;
    const match = expenses.find((e) => e.id === routeEditId || e.code === routeEditId);
    if (match) {
      handledEditIdRef.current = routeEditId;
      setEditingExpense(match);
      setIsNewOpen(true);
    }
  }, [routeEditId, loading, expenses]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, expenseForFilter]);

  // Operational KPI Calculations (authoritative backend overview with local fallback)
  const stats = overview ?? expenseService.calculateStats(expenses);

  // Dynamic categories available in current records
  const availableCategories = useMemo(() => {
    const defaultCats = [
      "Fuel",
      "Travel",
      "Travel & Fuel",
      "Salaries",
      "Rent",
      "Utilities",
      "Rent & Utilities",
      "Spare Parts",
      "Consumables",
      "Operations",
      "Marketing",
    ];
    const set = new Set<string>(defaultCats);
    expenses.forEach((e) => {
      if (e.category) set.add(e.category);
    });
    return Array.from(set);
  }, [expenses]);

  // Filtering
  const filtered = expenses.filter((row) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      row.id.toLowerCase().includes(q) ||
      (row.code && row.code.toLowerCase().includes(q)) ||
      row.submittedBy.toLowerCase().includes(q) ||
      (row.technician && row.technician.toLowerCase().includes(q)) ||
      (row.expenseForPersonName && row.expenseForPersonName.toLowerCase().includes(q)) ||
      (row.expenseForPersonPhone && row.expenseForPersonPhone.toLowerCase().includes(q)) ||
      (row.expenseForPersonPurpose && row.expenseForPersonPurpose.toLowerCase().includes(q)) ||
      (row.paidTo && row.paidTo.toLowerCase().includes(q)) ||
      (row.description && row.description.toLowerCase().includes(q));

    const matchesCategory = categoryFilter === "All" || row.category === categoryFilter;
    const matchesExpenseFor = expenseForFilter === "All" || row.expenseFor === expenseForFilter;

    return matchesSearch && matchesCategory && matchesExpenseFor;
  });

  const sortedFiltered = useMemo(() => {
    if (!sortOrder) return filtered;
    return [...filtered].sort((a, b) =>
      compareSortValues(a.date, b.date, sortOrder, "date"),
    );
  }, [filtered, sortOrder]);

  const totalItems = sortedFiltered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRows = sortedFiltered.slice(startIndex, endIndex);

  const handleSaveClaim = async (claimInput: ExpenseClaimInput, editId?: string) => {
    try {
      if (editId) {
        const updated = await expenseService.update(editId, claimInput);
        const targetExpenseId = updated.id || editId;
        if (isMediaUuid(targetExpenseId)) {
          if (claimInput.receiptMediaId) {
            await attachMediaIdsSafe(
              "expense_receipt",
              targetExpenseId,
              [claimInput.receiptMediaId],
              "expense receipt",
            );
          } else if (!claimInput.receiptUrl) {
            await attachMediaIdsSafe("expense_receipt", targetExpenseId, [], "expense receipt");
          }
        }
        setExpenses((prev) => prev.map((e) => (e.id === editId ? updated : e)));
        setSelectedExpense(updated);
        void expenseService
          .getOverview()
          .then((ov) => {
            if (ov) setOverview(ov);
          })
          .catch(() => {});
        toast.success(`Expense claim "${updated.code || editId}" updated successfully!`);
      } else {
        const created = await expenseService.create({
          ...claimInput,
          notes: "Recorded via expense request portal.",
        });
        if (claimInput.receiptMediaId && isMediaUuid(created.id)) {
          await attachMediaIdsSafe(
            "expense_receipt",
            created.id,
            [claimInput.receiptMediaId],
            "expense receipt",
          );
        }
        setExpenses((prev) => [created, ...prev]);
        void expenseService
          .getOverview()
          .then((ov) => {
            if (ov) setOverview(ov);
          })
          .catch(() => {});
        toast.success(`Expense claim "${created.code || created.id}" recorded successfully!`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save expense claim";
      toast.error(msg);
    }
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <AppShell
      title="Expenses & Claims"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchExpenses}
            disabled={loading}
            className="gap-1.5 text-xs cursor-pointer h-9"
            title="Refresh expense claims from server"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin text-primary")} />
            <span>Refresh</span>
          </Button>

          <Button
            size="sm"
            className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs h-9"
            onClick={() => {
              setEditingExpense(null);
              setIsNewOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Expense Claim
          </Button>
        </div>
      }
    >
      {/* Operational KPI Blocks */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Logged"
          value={`₹${stats.totalAmount.toLocaleString("en-IN")}`}
          hint={`${stats.totalCount} ${stats.totalCount === 1 ? "expense claim" : "expense claims"}`}
          icon={Wallet}
          tone="primary"
        />
        <StatCard
          label="Total Claims"
          value={String(stats.totalCount)}
          hint="All recorded vouchers"
          icon={Receipt}
          tone="info"
        />
        <StatCard
          label="Technician Expenses"
          value={`₹${stats.technicianAmount.toLocaleString("en-IN")}`}
          hint="Field agent claims & fuel"
          icon={HardHat}
          tone="success"
        />
        <StatCard
          label="Office Expenses"
          value={`₹${stats.officeAmount.toLocaleString("en-IN")}`}
          hint="Facility & operational costs"
          icon={Building}
          tone="warning"
        />
      </div>

      {/* Search & Expandable Filters */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, technician, vendor, category..."
              className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            <Button
              variant="outline"
              onClick={handleExportPDF}
              className="h-9 text-xs border-border/70 cursor-pointer flex items-center gap-1.5 px-3 bg-background shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Export</span>
            </Button>

            {/* View Mode Toggle */}
            <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  viewMode === "table"
                    ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  viewMode === "card"
                    ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={handleResetFilters}
          cols={2}
        >
          <FilterField label="Expense For">
            <Select value={expenseForFilter} onValueChange={setExpenseForFilter}>
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="Expense For" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Expenses</SelectItem>
                <SelectItem value="Office">Office</SelectItem>
                <SelectItem value="Technician">Technician</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Category">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories</SelectItem>
                {availableCategories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* Table View */}
      {viewMode === "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">SL.No.</th>
                  <th className="px-4 py-3 font-semibold">Claim ID</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Expense For</th>
                  <th className="px-4 py-3 font-semibold">Beneficiary / Vendor</th>
                  <th className="px-4 py-3 font-semibold">
                    <TableSortHeader
                      label="Date"
                      sortKey="date"
                      activeSortBy={sortOrder ? "date" : null}
                      activeSortOrder={sortOrder}
                      onSort={(_k, order) => {
                        setSortOrder(order);
                        setCurrentPage(1);
                      }}
                    />
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  <th className="px-4 py-3 text-right font-semibold no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs">Loading expense claims...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-muted-foreground text-xs italic">
                      No matching expense claims found.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((e, idx) => {
                    const serialNo = String((activePage - 1) * pageSize + idx + 1).padStart(2, "0");
                    const dateDisplay = e.date ? formatDisplayDate(e.date) : "—";
                    return (
                      <tr key={e.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                        <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">{e.code || e.id}</td>
                        <td className="px-4 py-4">
                          <span className="inline-block px-2 py-0.5 rounded bg-muted text-foreground font-semibold border text-[10px]">
                            {e.category}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs font-medium text-muted-foreground">{e.expenseFor || "Office"}</td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-foreground">
                            {e.expenseFor === "Technician" ? (
                              <span className="inline-flex items-center gap-1.5 text-foreground font-semibold">
                                <HardHat className="h-3.5 w-3.5 text-primary" />
                                {e.technician || "Technician"}
                              </span>
                            ) : e.expenseFor === "Operations" && e.expenseForPersonName ? (
                              <div>
                                <div className="font-semibold text-foreground">
                                  {e.expenseForPersonName}
                                </div>
                                {(e.expenseForPersonPurpose || e.expenseForPersonPhone) && (
                                  <div className="text-[11px] font-normal text-muted-foreground">
                                    {[e.expenseForPersonPurpose, e.expenseForPersonPhone]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </div>
                                )}
                              </div>
                            ) : (
                              e.paidTo || "Office Corporate"
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">{dateDisplay}</td>
                        <td className="px-4 py-4 text-right">
                          <div className="font-semibold text-foreground">
                            ₹{e.amount.toLocaleString("en-IN")}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right no-print">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedExpense(e);
                              setIsDetailOpen(true);
                            }}
                            className="h-8 text-xs font-semibold gap-1 cursor-pointer ml-auto hover:bg-primary hover:text-primary-foreground"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
            <div className="flex items-center gap-2">
              <span>Show</span>
              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  setPageSize(Number(val));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-7 w-[70px] bg-background border-border text-xs">
                  <SelectValue placeholder={String(pageSize)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span>entries</span>
            </div>

            <span>
              Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={activePage === 1}
                className="h-8 px-2 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === activePage ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(p)}
                  className={cn(
                    "h-8 w-8 p-0 cursor-pointer",
                    p === activePage && "bg-primary text-primary-foreground font-bold",
                  )}
                >
                  {p}
                </Button>
              ))}

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={activePage === totalPages}
                className="h-8 px-2 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Card View */}
      {viewMode === "card" && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              <div className="col-span-full p-12 text-center text-muted-foreground border rounded-xl bg-card">
                <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
                <p className="text-xs">Loading expense claims...</p>
              </div>
            ) : paginatedRows.length === 0 ? (
              <div className="col-span-full p-12 text-center text-muted-foreground border rounded-xl bg-card">
                <Wallet className="h-10 w-10 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm font-medium">No matching expense claims found.</p>
              </div>
            ) : (
              paginatedRows.map((e) => (
                <Card
                  key={e.id}
                  className="overflow-hidden border border-border/70 hover:border-primary/40 transition shadow-[var(--shadow-elegant)] hover:shadow-md cursor-pointer bg-card flex flex-col justify-between"
                  onClick={() => {
                    setSelectedExpense(e);
                    setIsDetailOpen(true);
                  }}
                >
                  <div>
                    <div className="bg-muted/40 p-4 border-b border-border/50 flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs font-bold text-primary">{e.code || e.id}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{formatDisplayDate(e.date)}</div>
                      </div>
                      <span className="inline-block px-2 py-0.5 rounded bg-muted text-foreground font-semibold border text-[10px]">
                        {e.category}
                      </span>
                    </div>

                    <div className="p-4 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-muted-foreground">Claim Amount</span>
                        <span className="text-lg font-black text-foreground">₹{e.amount.toLocaleString("en-IN")}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Expense For</span>
                          <span className="font-medium text-foreground">{e.expenseFor || "Office"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                            {e.expenseFor === "Technician"
                              ? "Technician"
                              : e.expenseFor === "Operations" && e.expenseForPersonName
                                ? "Expenses For"
                                : "Paid To"}
                          </span>
                          <span className="font-semibold text-foreground truncate block">
                            {e.expenseFor === "Technician"
                              ? e.technician || "—"
                              : e.expenseFor === "Operations" && e.expenseForPersonName
                                ? e.expenseForPersonName
                                : e.paidTo || "Corporate"}
                          </span>
                        </div>
                      </div>

                      {e.description && (
                        <div className="text-xs text-muted-foreground bg-muted/20 p-2 rounded border border-border/40 line-clamp-2">
                          {e.description}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 pt-0">
                    <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="truncate">{e.paymentMethod || "Cash"}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(evt) => {
                          evt.stopPropagation();
                          setSelectedExpense(e);
                          setIsDetailOpen(true);
                        }}
                        className="h-7 text-xs font-semibold gap-1 cursor-pointer"
                      >
                        <Eye className="h-3 w-3" /> View
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Pagination Footer for Card View */}
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    setPageSize(Number(val));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="h-7 w-[70px] bg-background border-border">
                    <SelectValue placeholder={String(pageSize)} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
                <span>entries</span>
              </div>

              <span>
                Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
              </span>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={activePage === 1}
                  className="h-8 px-2 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Button
                    key={p}
                    variant={p === activePage ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setCurrentPage(p)}
                    className={cn(
                      "h-8 w-8 p-0 cursor-pointer",
                      p === activePage && "bg-primary text-primary-foreground",
                    )}
                  >
                    {p}
                  </Button>
                ))}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={activePage === totalPages}
                  className="h-8 px-2 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Expense Detail dialog (Clean, no approval/rejection buttons) */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="sm:max-w-md border-border bg-card max-h-[88dvh] sm:max-h-[90dvh] overflow-y-auto">
          <DialogHeader className="flex flex-row items-center justify-between pr-6">
            <DialogTitle className="text-base font-bold flex items-center gap-1.5">
              <FileText className="h-4.5 w-4.5 text-primary" />
              Expense Claim Details
            </DialogTitle>
            {hasPermission("expenses:edit") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsDetailOpen(false);
                  setEditingExpense(selectedExpense);
                  setIsNewOpen(true);
                }}
                className="h-8 gap-1.5 text-xs font-semibold cursor-pointer border-border hover:bg-muted"
                title="Edit Expense Claim"
              >
                <Pencil className="h-3.5 w-3.5 text-primary" />
                <span>Edit</span>
              </Button>
            )}
          </DialogHeader>

          {selectedExpense && (
            <div className="space-y-4 py-1 text-foreground text-xs">
              {/* Top Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Claim Reference ID</span>
                  <span className="font-mono font-bold block text-foreground">{selectedExpense.code || selectedExpense.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Expense Date</span>
                  <span className="font-semibold text-foreground">{formatDisplayDate(selectedExpense.date)}</span>
                </div>
              </div>

              {/* Grid Info */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 border-b pb-3">
                  <div className="flex gap-2">
                    <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-muted-foreground block">Submitted / Paid By</span>
                      <span className="font-semibold text-foreground">{selectedExpense.submittedBy}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-muted-foreground block">Category</span>
                      <span className="font-semibold text-foreground">{selectedExpense.category}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-b pb-3">
                  <div className="flex gap-2">
                    <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-muted-foreground block">Expense For</span>
                      <span className="font-semibold text-foreground">
                        {selectedExpense.expenseFor === "Technician" ? (
                          <span>Technician: {selectedExpense.technician || "—"}</span>
                        ) : (
                          selectedExpense.expenseFor || "Office"
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Wallet className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-muted-foreground block">Payment Mode</span>
                      <span className="font-semibold text-foreground">{selectedExpense.paymentMethod || "Cash"}</span>
                    </div>
                  </div>
                </div>

                {selectedExpense.paidTo && (
                  <div className="border-b pb-3 animate-in fade-in">
                    <span className="font-bold text-muted-foreground block">Paid To (Vendor)</span>
                    <span className="font-semibold text-foreground">{selectedExpense.paidTo}</span>
                  </div>
                )}

                <div className="border-b pb-3">
                  <span className="font-bold text-muted-foreground block">Remark / Justification</span>
                  <p className="text-foreground leading-relaxed mt-1">{selectedExpense.description || "No description provided."}</p>
                </div>

                <div className="bg-primary/5 rounded-lg border border-primary/10 p-3 flex justify-between items-center text-xs">
                  <span className="font-bold text-muted-foreground">Total Claim Amount</span>
                  <span className="font-black text-sm text-primary">
                    ₹{selectedExpense.amount.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Receipt Preview */}
                {selectedExpense.receiptAttached && (
                  <div className="pt-3 border-t mt-3 animate-in fade-in">
                    <span className="font-bold text-muted-foreground block mb-2 text-xs">Bill Receipt Voucher</span>
                    <div className="rounded-xl border border-border/80 bg-muted/30 p-3 flex flex-col items-center justify-center relative overflow-hidden group min-h-[140px]">
                      {selectedExpense.receiptUrl ? (
                        <div className="w-full text-center relative group space-y-2">
                          {selectedExpense.receiptUrl.toLowerCase().endsWith(".pdf") ? (
                            <div className="flex flex-col items-center justify-center py-4 gap-2">
                              <FileText className="h-8 w-8 text-primary" />
                              <a
                                href={selectedExpense.receiptUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                Open PDF Receipt ({selectedExpense.receiptAttached})
                              </a>
                            </div>
                          ) : (
                            <>
                              <a href={selectedExpense.receiptUrl} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={selectedExpense.receiptUrl}
                                  alt="Uploaded Bill Receipt"
                                  className="max-h-56 w-full object-contain rounded-lg shadow-sm border bg-white p-1"
                                />
                              </a>
                              <span className="text-[10px] text-muted-foreground font-semibold block">{selectedExpense.receiptAttached}</span>
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="w-full flex flex-col items-center justify-center text-center text-muted-foreground">
                          <FileText className="h-8 w-8 text-primary/70 mb-2" />
                          <span className="text-xs font-semibold text-foreground">{selectedExpense.receiptAttached}</span>
                          <span className="text-[10px] text-muted-foreground mt-0.5">Attached voucher document</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="pt-3 border-t flex items-center justify-between gap-2">
                {hasPermission("expenses:edit") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsDetailOpen(false);
                      setEditingExpense(selectedExpense);
                      setIsNewOpen(true);
                    }}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Claim
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsDetailOpen(false)}
                  className="flex-1 text-xs font-semibold h-9 cursor-pointer"
                >
                  Close
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modular Expense Claim Drawer (Create & Edit Mode) */}
      <ExpenseClaimDrawer
        open={isNewOpen}
        onOpenChange={(open) => {
          setIsNewOpen(open);
          if (!open) setEditingExpense(null);
        }}
        onSubmitClaim={handleSaveClaim}
        defaultSubmittedBy={currentUserName}
        initialData={editingExpense}
      />
    </AppShell>
  );
}

