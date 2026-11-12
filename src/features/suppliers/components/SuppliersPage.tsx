import { useRouter } from "@tanstack/react-router";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Phone,
  MapPin,
  Eye,
  List,
  LayoutGrid,
  Building2,
  Clock,
  FileText,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Loader2,
  RefreshCw,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { SupplierFormDrawer } from "./SupplierFormDrawer";
import { suppliersService } from "../services/suppliers.service";
import {
  type SupplierRecord,
  type SupplierType,
  SUPPLIER_TYPES,
} from "@/types/supplier.types";

export type { SupplierRecord };

function StatBlock({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "primary" | "success" | "warning" | "info";
}) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  };
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
          </div>
          <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", iconTones[tone])}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function SuppliersPage() {
  const router = useRouter();

  // Live supplier state from GET /api/masters/suppliers
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [supplierTypeFilter, setSupplierTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Add / Edit Supplier Drawer state
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [selectedSupplierForEdit, setSelectedSupplierForEdit] = useState<SupplierRecord | null>(null);

  const activeFilterCount =
    (supplierTypeFilter !== "all" ? 1 : 0) + (statusFilter !== "all" ? 1 : 0);

  // Fetch live suppliers from GET /api/masters/suppliers
  const fetchSuppliers = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const res = await suppliersService.list({
        page: currentPage,
        limit: pageSize,
        search: searchQuery.trim() || undefined,
        isActive: statusFilter === "all" ? undefined : statusFilter === "active",
      });

      setSuppliers(res.data);
      setTotalElements(res.totalElements);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load suppliers from server";
      toast.error(msg);
      console.error("[SuppliersPage] Error fetching suppliers:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, pageSize, searchQuery, statusFilter]);

  // Load suppliers on query/filter changes
  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  // Client-side supplier type filter if backend doesn't filter by type
  const filteredSuppliers = useMemo(() => {
    if (supplierTypeFilter === "all") return suppliers;
    return suppliers.filter(
      (s) => (s.supplierType || s.vendorType) === supplierTypeFilter
    );
  }, [suppliers, supplierTypeFilter]);

  // KPIs dynamically computed from live list
  const kpis = useMemo(() => {
    return {
      totalCount: totalElements || suppliers.length,
      activeCount: suppliers.filter((s) => s.isActive).length,
      defaultCount: suppliers.filter((s) => s.isDefault).length,
    };
  }, [suppliers, totalElements]);

  return (
    <AppShell
      title="Supplier Directory"
      subtitle="Manage vendor relationships, contacts, procurement accounts, and master supplier records."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchSuppliers(true)}
            disabled={refreshing || loading}
            className="gap-1.5 text-xs cursor-pointer h-9"
            title="Refresh supplier list from server"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", (refreshing || loading) && "animate-spin text-primary")} />
            <span>Refresh</span>
          </Button>

          <Button
            size="sm"
            className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs h-9"
            onClick={() => {
              setSelectedSupplierForEdit(null);
              setIsAddDrawerOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add New Supplier
          </Button>
        </div>
      }
    >
      {/* Stat Block Summaries */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBlock
          label="Registered Suppliers"
          value={String(kpis.totalCount)}
          hint="Vendors in master catalog"
          icon={Building2}
          tone="primary"
        />
        <StatBlock
          label="Active Suppliers"
          value={String(kpis.activeCount)}
          hint="Available for purchase orders"
          icon={Clock}
          tone="warning"
        />
        <StatBlock
          label="Default Vendors"
          value={String(kpis.defaultCount)}
          hint="Primary vendors for materials"
          icon={FileText}
          tone="info"
        />
      </div>

      {/* Search & Filter Controls */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search supplier name, contact person or phone..."
              className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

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
          onReset={() => {
            setSupplierTypeFilter("all");
            setStatusFilter("all");
            setCurrentPage(1);
          }}
          cols={2}
        >
          <FilterField label="Supplier Type">
            <Select
              value={supplierTypeFilter}
              onValueChange={(v) => {
                setSupplierTypeFilter(v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="All Supplier Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Supplier Types</SelectItem>
                {SUPPLIER_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Status">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as "all" | "active" | "inactive");
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* Loading Indicator */}
      {loading && (
        <div className="mt-8 flex flex-col items-center justify-center p-12 text-center text-muted-foreground border rounded-xl bg-card">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
          <p className="text-sm font-medium">Loading suppliers from live API...</p>
        </div>
      )}

      {/* CARD VIEW */}
      {!loading && viewMode === "card" && (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSuppliers.map((sup) => (
            <Card
              key={sup.id}
              className="overflow-hidden border border-border/70 hover:border-primary/40 transition shadow-[var(--shadow-elegant)] hover:shadow-md cursor-pointer bg-card flex flex-col justify-between"
              onClick={() => router.navigate({ to: `/suppliers/${sup.id}` })}
            >
              <div>
                <CardHeader className="bg-muted/40 p-4 border-b border-border/50">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border border-primary/20">
                        <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                          {sup.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-sm font-bold text-foreground">{sup.name}</CardTitle>
                        <CardDescription className="text-[10px] font-bold tracking-wider text-primary uppercase mt-0.5">
                          {sup.code || sup.id}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {sup.isDefault && (
                        <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30 font-semibold px-1.5 py-0.5">
                          Default
                        </Badge>
                      )}
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 border",
                          sup.isActive
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                            : "bg-muted text-muted-foreground border-border"
                        )}
                      >
                        {sup.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                        Contact Person
                      </span>
                      <span className="font-semibold text-foreground">
                        {sup.contactPerson || sup.contact || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                        Type
                      </span>
                      <span className="font-semibold text-foreground">
                        {sup.supplierType || sup.vendorType || "Distributor"}
                      </span>
                    </div>
                  </div>

                  {sup.address && (
                    <div className="text-xs text-muted-foreground bg-muted/20 p-2 rounded border border-border/40 flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <span className="truncate">{sup.address}</span>
                    </div>
                  )}

                  {sup.gstin && sup.gstin !== "—" && (
                    <div className="text-[11px] font-mono text-muted-foreground">
                      <span className="font-medium text-foreground">GSTIN: </span>
                      {sup.gstin}
                    </div>
                  )}
                </CardContent>
              </div>

              <div className="p-4 pt-0">
                <div className="pt-2 border-t border-border/50 space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      <span>{sup.phone ? `+91 ${sup.phone}` : "—"}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSupplierForEdit(sup);
                          setIsAddDrawerOpen(true);
                        }}
                        className="h-7 px-2 text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Edit vendor details"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.navigate({ to: `/suppliers/${sup.id}` })}
                        className="h-7 text-xs font-bold gap-1 cursor-pointer"
                      >
                        <Eye className="h-3 w-3" /> Profile
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}

          {filteredSuppliers.length === 0 && (
            <div className="col-span-full p-12 text-center text-muted-foreground border rounded-xl bg-card">
              <Building2 className="h-10 w-10 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm font-medium">No suppliers found matching your search.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedSupplierForEdit(null);
                  setIsAddDrawerOpen(true);
                }}
                className="mt-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add New Supplier
              </Button>
            </div>
          )}
        </div>
      )}

      {/* TABLE VIEW */}
      {!loading && viewMode === "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">SL.No.</th>
                  <th className="px-4 py-3 font-semibold">Supplier Name</th>
                  <th className="px-4 py-3 font-semibold">Contact Person</th>
                  <th className="px-4 py-3 font-semibold">Supplier Type</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">GSTIN</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSuppliers.map((sup, idx) => {
                  const serialNo = String((currentPage - 1) * pageSize + idx + 1).padStart(2, "0");
                  return (
                    <tr
                      key={sup.id}
                      className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => router.navigate({ to: `/suppliers/${sup.id}` })}
                    >
                      <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                              {sup.name.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-foreground text-xs flex items-center gap-1.5">
                              {sup.name}
                              {sup.isDefault && (
                                <Badge variant="outline" className="text-[9px] px-1 py-0 bg-primary/5 text-primary border-primary/20">
                                  Default
                                </Badge>
                              )}
                            </div>
                            <div className="text-[10px] text-muted-foreground font-mono uppercase mt-0.5">{sup.code || sup.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground text-xs font-medium">
                        {sup.contactPerson || sup.contact || "—"}
                      </td>
                      <td className="px-4 py-4 text-muted-foreground text-xs">
                        {sup.supplierType || sup.vendorType || "—"}
                      </td>
                      <td className="px-4 py-4 text-muted-foreground text-xs font-mono">
                        {sup.phone ? `+91 ${sup.phone}` : "—"}
                      </td>
                      <td className="px-4 py-4 text-muted-foreground text-xs font-mono">
                        {sup.gstin && sup.gstin !== "—" ? sup.gstin : "—"}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge
                          variant="secondary"
                          className={cn(
                            "font-bold text-[10px] py-0.5 border",
                            sup.isActive
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                              : "bg-muted text-muted-foreground border-border"
                          )}
                        >
                          {sup.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.navigate({ to: `/suppliers/${sup.id}` });
                          }}
                          className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground ml-auto"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {filteredSuppliers.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-muted-foreground text-xs italic">
                      No suppliers found matching your filters.
                    </td>
                  </tr>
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
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span>entries</span>
            </div>

            <span>
              Showing {totalElements === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalElements)} of {totalElements} entries
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || loading}
                className="h-8 px-2 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === currentPage ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(p)}
                  className={cn(
                    "h-8 w-8 p-0 cursor-pointer",
                    p === currentPage && "bg-primary text-primary-foreground font-bold"
                  )}
                >
                  {p}
                </Button>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || loading}
                className="h-8 px-2 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Modular Supplier Form Drawer */}
      <SupplierFormDrawer
        open={isAddDrawerOpen}
        onOpenChange={setIsAddDrawerOpen}
        initialData={selectedSupplierForEdit}
        onSuccess={() => {
          fetchSuppliers(true);
        }}
      />
    </AppShell>
  );
}
