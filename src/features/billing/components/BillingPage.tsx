import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { salesService } from "@/features/sales/services/sales.service";
import type { SalesOrderListDto } from "@/types/sales.types";
import { formatDisplayDate } from "@/lib/date-utils";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
import { cn } from "@/lib/utils";

import {
  Receipt,
  IndianRupee,
  AlertCircle,
  CheckCircle,
  Plus,
  Eye,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export interface InvoiceRecord {
  id: string;
  customer: string;
  customerPhone?: string;
  phone?: string;
  date: string;
  amount: number;
  paid: number;
  status: string;
  due?: string;
}

const TONE_MAP: Record<string, StatusTone> = {
  Completed: "success",
  Paid: "success",
  Draft: "info",
  Partial: "warning",
  Overdue: "destructive",
  Cancelled: "destructive",
};
const tone = (s: string): StatusTone => TONE_MAP[s] ?? "muted";

export function BillingPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<SalesOrderListDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<SalesOrderListDto | null>(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Fetch live sales orders from GET /api/sales-orders
  useEffect(() => {
    let isCancelled = false;
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const fromSec = dateFilter === "custom" && startDate ? Math.floor(new Date(startDate).getTime() / 1000) : undefined;
        const toSec = dateFilter === "custom" && endDate ? Math.floor(new Date(endDate).getTime() / 1000) : undefined;

        const res = await salesService.getOrders({
          page: currentPage,
          limit: pageSize,
          search: searchQuery.trim() || undefined,
          status: statusFilter === "all" ? undefined : statusFilter,
          orderDateFrom: fromSec,
          orderDateTo: toSec,
        });

        if (!isCancelled) {
          setOrders(res.data || []);
          setTotalPages(Math.max(1, res.totalPages || 1));
          setTotalElements(res.totalElements || 0);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("Failed to load sales orders:", msg);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    fetchOrders();
    return () => {
      isCancelled = true;
    };
  }, [currentPage, pageSize, searchQuery, statusFilter, dateFilter, startDate, endDate]);

  // Reset to page 1 whenever search query or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, dateFilter, startDate, endDate]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (dateFilter !== "all" ? 1 : 0);

  // Stats computed from current result
  const totalInvoiced = useMemo(() => orders.reduce((s, r) => s + (r.grandTotal || 0), 0), [orders]);
  const totalCollected = useMemo(() => orders.reduce((s, r) => s + (r.amountPaid || 0), 0), [orders]);
  const totalOutstanding = useMemo(() => orders.reduce((s, r) => s + (r.balanceDue || 0), 0), [orders]);

  return (
    <AppShell
      title="Billing & Invoices"
      subtitle="GST-compliant invoicing across all branches"
      actions={
        <Button size="sm" onClick={() => router.navigate({ to: "/billing/new" })} className="cursor-pointer">
          <Plus className="h-4 w-4" />
          New Invoice
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Invoiced"
          value={`₹${totalInvoiced.toLocaleString("en-IN")}`}
          hint={`${totalElements} sales orders`}
          icon={Receipt}
          tone="primary"
        />
        <StatCard
          label="Collected"
          value={`₹${totalCollected.toLocaleString("en-IN")}`}
          hint="From live payments"
          icon={CheckCircle}
          tone="success"
        />
        <StatCard
          label="Outstanding"
          value={`₹${totalOutstanding.toLocaleString("en-IN")}`}
          hint="Balance due"
          icon={IndianRupee}
          tone="warning"
        />
        <StatCard
          label="Completed Orders"
          value={String(orders.filter((o) => o.status === "Completed").length)}
          hint="Fulfilled orders"
          icon={AlertCircle}
          tone="info"
        />
      </div>

      {/* Dynamic Date and Status Filters */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, invoice # or phone…"
              className="h-10 rounded-full border-border/70 pl-9 bg-background"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Expandable Filter Toggle Button */}
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={2}
          onReset={() => {
            setStatusFilter("all");
            setDateFilter("all");
            setStartDate("");
            setEndDate("");
          }}
          customDateRange={
            dateFilter === "custom" && (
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
          <FilterField label="Invoice Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Date Period">
            <Select
              value={dateFilter}
              onValueChange={(val) => {
                setDateFilter(val);
                if (val !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Date Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="before_yesterday">Before Yesterday</SelectItem>
                <SelectItem value="this_week">This Week</SelectItem>
                <SelectItem value="custom">Custom Date</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* Invoices Table & Pagination matching Leads and All Customer List Table */}
      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-semibold">SL.No.</th>
                <th className="px-4 py-3 font-semibold">Invoice #</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 text-right font-semibold">Amount</th>
                <th className="px-4 py-3 text-right font-semibold">Paid</th>
                <th className="px-4 py-3 text-right font-semibold">Balance</th>
                <th className="px-4 py-3 font-semibold">Due Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
                    <span className="text-xs">Loading live sales orders from backend...</span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-muted-foreground text-xs italic">
                    No sales orders found matching current query or filters.
                  </td>
                </tr>
              ) : (
                orders.map((r, idx) => {
                  const serialNo = String((currentPage - 1) * pageSize + idx + 1).padStart(2, "0");
                  const dateDisplay = r.orderDate ? formatDisplayDate(r.orderDate * 1000) : "—";
                  return (
                    <tr
                      key={r.id || idx}
                      className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                      <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">{r.code || r.id}</td>
                      <td className="px-4 py-4">
                        <div className="font-semibold text-foreground">{r.customerName}</div>
                        {r.customerPhone && (
                          <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
                            {r.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">{dateDisplay}</td>
                      <td className="px-4 py-4 text-right">
                        <div className="font-semibold text-foreground">₹{r.grandTotal.toLocaleString("en-IN")}</div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          ₹{r.amountPaid.toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div
                          className={cn(
                            "text-xs font-medium",
                            r.balanceDue > 0 ? "text-rose-600 dark:text-rose-400 font-semibold" : "text-muted-foreground"
                          )}
                        >
                          ₹{r.balanceDue.toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                        {r.balanceDue > 0 ? `Due: ₹${r.balanceDue.toLocaleString("en-IN")}` : "Settled"}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedInvoice(r)}
                          className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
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
            Showing {totalElements === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalElements)} of {totalElements} entries
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="h-8 px-2 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
              let pageNum = idx + 1;
              if (totalPages > 5 && currentPage > 3) {
                pageNum = Math.min(currentPage - 2 + idx, totalPages - 4 + idx);
              }
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                  className="h-8 w-8 p-0 cursor-pointer text-xs"
                >
                  {pageNum}
                </Button>
              );
            })}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="h-8 px-2 cursor-pointer"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Invoice View Dialog */}
      <Dialog open={!!selectedInvoice} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border">
          {selectedInvoice && (
            <div className="flex flex-col">
              <div className="p-4 border-b shrink-0 flex justify-between items-center bg-muted/20">
                <div>
                  <DialogTitle className="text-sm font-bold text-foreground">
                    Tax Invoice Statement
                  </DialogTitle>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    System Invoice Ref: {selectedInvoice.code || selectedInvoice.id}
                  </span>
                </div>
                <Badge className={cn(
                  "border-0 text-[10px]",
                  selectedInvoice.status === "Completed" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                )}>
                  {selectedInvoice.status}
                </Badge>
              </div>

              <div className="p-6 space-y-6 text-xs bg-muted/5 font-sans">
                {/* Styled Invoice Card */}
                <div className="border rounded-lg bg-white p-4 space-y-4 shadow-xs relative overflow-hidden">
                  {selectedInvoice.status === "Completed" && selectedInvoice.balanceDue <= 0 && (
                    <div className="absolute right-3 top-3 border border-emerald-500/20 text-emerald-500/20 rounded font-black text-[9px] p-1 transform rotate-12 tracking-widest text-center">
                      FULLY PAID
                    </div>
                  )}
                  {selectedInvoice.balanceDue > 0 && (
                    <div className="absolute right-3 top-3 border border-rose-500/20 text-rose-500/20 rounded font-black text-[9px] p-1 transform rotate-12 tracking-widest text-center">
                      BALANCE DUE
                    </div>
                  )}

                  <div className="text-center border-b pb-3">
                    <h4 className="font-bold text-slate-800 tracking-wider">SERVICE360 GST TAX INVOICE</h4>
                    <p className="text-[9px] text-slate-400">GSTIN: 29ABCDE1234F1Z5</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">CUSTOMER:</span>
                      <div className="text-right">
                        <span className="font-bold text-slate-800 block">{selectedInvoice.customerName}</span>
                        {selectedInvoice.customerPhone && (
                          <span className="text-[11px] text-primary/90 font-medium font-mono">{selectedInvoice.customerPhone}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">INVOICE DATE:</span>
                      <span className="font-semibold text-slate-700">
                        {selectedInvoice.orderDate ? formatDisplayDate(selectedInvoice.orderDate * 1000) : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">STATUS:</span>
                      <span className="font-semibold text-slate-700">{selectedInvoice.status}</span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">GROSS AMOUNT (INC. GST):</span>
                      <span className="font-mono font-bold text-slate-800">₹{selectedInvoice.grandTotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">TOTAL AMOUNT PAID:</span>
                      <span className="font-mono font-semibold text-emerald-600">₹{selectedInvoice.amountPaid.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-400">OUTSTANDING BALANCE:</span>
                      <span className="font-mono font-bold text-rose-600 text-sm">₹{selectedInvoice.balanceDue.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                <p className="text-center text-[10px] text-muted-foreground leading-relaxed italic">
                  "Thank you for your business. This is an electronic tax document. All payments are subject to settlement validations and GST audit filing rules."
                </p>
              </div>

              <div className="p-3 border-t shrink-0 flex justify-end gap-2 bg-muted/10">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedInvoice(null)}
                  className="text-xs font-bold cursor-pointer"
                >
                  Close
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    toast.success(`Invoice receipt for ${selectedInvoice.code || selectedInvoice.id} downloaded successfully!`);
                  }}
                  className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold cursor-pointer gap-1"
                >
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
