import { Link, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, StatCard } from "@/components/data-primitives";
import { useState, useEffect } from "react";
import { quotations } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  Send,
  CheckCircle,
  IndianRupee,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  ChevronDown,
  LayoutGrid,
  List,
  CalendarRange,
  Download,
  Filter,
  RotateCcw,
} from "lucide-react";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
import { cn } from "@/lib/utils";

const parseDate = (dStr: string) => {
  if (!dStr) return null;
  if (dStr.includes("-")) {
    return new Date(dStr);
  }
  if (dStr.includes("/")) {
    const parts = dStr.split("/");
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      return new Date(year, month, day);
    }
  }
  return new Date(dStr);
};

function tone(s: string) {
  return s === "Approved"
    ? "success"
    : s === "Rejected"
      ? "destructive"
      : s === "Draft"
        ? "muted"
        : "info";
}

export function QuotationsPage() {
  const router = useRouter();

  const [quotationRows, setQuotationRows] = useState<any[]>(() => {
    if (typeof window === "undefined") return quotations;
    const saved = localStorage.getItem("quotations_list");
    return saved ? JSON.parse(saved) : quotations;
  });

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, datePreset, startDate, endDate]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0);

  const filtered = quotationRows.filter((r) => {
    const matchesSearch =
      !q ||
      r.id.toLowerCase().includes(q.toLowerCase()) ||
      r.customer.toLowerCase().includes(q.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      r.status.toLowerCase() === statusFilter.toLowerCase();

    let matchesDate = true;
    if (datePreset !== "all") {
      const fDate = parseDate(r.date);
      if (fDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (datePreset === "today") {
          const compDate = new Date(fDate);
          compDate.setHours(0, 0, 0, 0);
          if (compDate.getTime() !== today.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "yesterday") {
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          const compDate = new Date(fDate);
          compDate.setHours(0, 0, 0, 0);
          if (compDate.getTime() !== yesterday.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "last_7") {
          const lastWeek = new Date(today);
          lastWeek.setDate(lastWeek.getDate() - 7);
          const compDate = new Date(fDate);
          compDate.setHours(0, 0, 0, 0);
          if (compDate.getTime() < lastWeek.getTime() || compDate.getTime() > today.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "custom") {
          if (startDate) {
            const sD = new Date(startDate);
            sD.setHours(0, 0, 0, 0);
            if (fDate.getTime() < sD.getTime()) {
              matchesDate = false;
            }
          }
          if (endDate) {
            const eD = new Date(endDate);
            eD.setHours(23, 59, 59, 999);
            if (fDate.getTime() > eD.getTime()) {
              matchesDate = false;
            }
          }
        }
      } else {
        matchesDate = false;
      }
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedQuotes = filtered.slice(startIndex, endIndex);

  const handleExportCSV = () => {
    const headers = ["SL.No", "Quote Number", "Customer Name", "Created Date", "Items Count", "Total Value (INR)", "Validity Period", "Status"];
    const csvRows = [
      headers.join(","),
      ...filtered.map((r, idx) => [
        `"${idx + 1}"`,
        `"${r.id}"`,
        `"${r.customer.replace(/"/g, '""')}"`,
        `"${r.date}"`,
        `"${r.items}"`,
        `"${r.amount}"`,
        `"${r.validity.replace(/"/g, '""')}"`,
        `"${r.status}"`
      ].join(","))
    ];

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `quotations_export_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Quotations exported successfully as CSV!");
  };

  return (
    <AppShell
      title="Quotations"
      subtitle="Create, send and track quotes"
      actions={
        <Button size="sm" asChild>
          <Link to="/quotations/new">
            <Plus className="h-4 w-4" />
            New Quotation
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Quotes"
          value={String(quotationRows.length)}
          hint="This month"
          icon={FileText}
          tone="primary"
        />
        <StatCard 
          label="Sent" 
          value={String(quotationRows.filter(r => r.status === "Sent").length)} 
          hint="Active pipeline" 
          icon={Send} 
          tone="info" 
        />
        <StatCard 
          label="Approved" 
          value={String(quotationRows.filter(r => r.status === "Approved").length)} 
          hint="Converted" 
          icon={CheckCircle} 
          tone="success" 
        />
        <StatCard
          label="Avg. Value"
          value={`₹${(quotationRows.reduce((acc, curr) => acc + curr.amount, 0) / (quotationRows.length || 1) / 1000).toFixed(1)} K`}
          hint="Estimate value"
          icon={IndianRupee}
          tone="warning"
        />
      </div>

      {/* Search + Preset Date & Status Filters + View mode toggler */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer, quote #..."
              className="h-10 rounded-full border-border/70 pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
            {/* Expandable Filter Toggle Button */}
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            {/* Export Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="h-10 bg-background flex items-center gap-1.5 cursor-pointer text-xs shrink-0 font-bold"
              title="Export filtered quotations to CSV"
            >
              <Download className="h-4 w-4 text-muted-foreground" />
              <span>Export</span>
            </Button>

            {/* Grid & Table View Switcher */}
            <div className="flex items-center gap-0.5 rounded-lg border bg-muted/45 p-0.5 shrink-0">
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8 cursor-pointer p-0"
                onClick={() => setViewMode("table")}
                title="Table View"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8 cursor-pointer p-0"
                onClick={() => setViewMode("grid")}
                title="Grid View"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={2}
          onReset={() => {
            setStatusFilter("all");
            setDatePreset("all");
            setStartDate("");
            setEndDate("");
          }}
          customDateRange={
            datePreset === "custom" && (
              <>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Start Date</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-semibold self-end pb-2">to</span>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">End Date</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
              </>
            )
          }
        >
          <FilterField label="Created Date">
            <Select
              value={datePreset}
              onValueChange={(val) => {
                setDatePreset(val);
                if (val !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Created Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Created Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last_7">Last 7 Days (Week)</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Quotation Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* List Container (Table or Grid) */}
      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">SL.No</th>
                  <th className="px-4 py-3">Quote #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Items</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Validity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedQuotes.map((r, idx) => (
                  <tr key={r.id} className="border-b last:border-0 align-middle hover:bg-muted/30">
                    <td className="px-4 py-4 text-muted-foreground">
                      {String(startIndex + idx + 1).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-4 font-mono font-bold text-primary">
                      <Link to="/quotations/$id" params={{ id: r.id }} className="hover:underline">
                        {r.id}
                      </Link>
                    </td>
                    <td className="px-4 py-4 font-semibold">{r.customer}</td>
                    <td className="px-4 py-4 text-muted-foreground">{r.date}</td>
                    <td className="px-4 py-4 text-right tabular-nums">{r.items}</td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums">
                      ₹{r.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">{r.validity}</td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={tone(r.status) as any}>{r.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/quotations/$id" params={{ id: r.id }} className="flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
                {paginatedQuotes.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-10 text-center text-muted-foreground">
                      No quotations found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 bg-muted/5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedQuotes.map((r) => (
                <Card key={r.id} className="border border-border/60 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between h-full bg-card">
                  <div className="p-4 space-y-3">
                    {/* Top bar info */}
                    <div className="flex items-start justify-between gap-2 border-b pb-2 border-slate-100 dark:border-slate-800">
                      <div>
                        <span className="text-[10px] font-mono text-muted-foreground">Quote ID: {r.id}</span>
                        <h4 className="font-bold text-sm text-foreground mt-0.5">{r.customer}</h4>
                      </div>
                      <StatusBadge tone={tone(r.status) as any}>{r.status}</StatusBadge>
                    </div>

                    {/* Quotation info */}
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Created Date</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">{r.date}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Validity Period</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">{r.validity}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Items Included</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">{r.items} items</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Total Value</span>
                        <span className="font-bold text-primary">₹{r.amount.toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer of Card */}
                  <div className="px-4 py-3 bg-muted/20 border-t flex justify-end">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto hover:bg-primary/10 hover:text-primary cursor-pointer" asChild>
                      <Link to="/quotations/$id" params={{ id: r.id }} className="flex items-center justify-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </Link>
                    </Button>
                  </div>
                </Card>
              ))}
              {paginatedQuotes.length === 0 && (
                <div className="col-span-full py-12 text-center text-muted-foreground italic">
                  No matching quotations found for current filters.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Pagination */}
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
              className="h-8 px-2 animate-none"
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
                  "h-8 w-8 p-0",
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
              className="h-8 px-2 animate-none"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
