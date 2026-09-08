import { createFileRoute, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { DataTable, StatCard, StatusBadge } from "@/components/data-primitives";
import { invoices } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
import { cn } from "@/lib/utils";

import { Receipt, IndianRupee, AlertCircle, CheckCircle, Plus, Eye, Download, Search, Filter, RotateCcw } from "lucide-react";

function tone(s: string): any {
  return s === "Paid"
    ? "success"
    : s === "Partial"
      ? "warning"
      : s === "Overdue"
        ? "destructive"
        : "info";
}

export function BillingPage() {
  const router = useRouter();
  
  const [invoiceList, setInvoiceList] = useState<any[]>(invoices);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    // Shift mock dates post-mount to align with 2026-08-08 (Today) to show working Today/Yesterday filters
    const base = [...invoices];
    if (base[0]) base[0] = { ...base[0], date: "2026-08-08" }; // Today
    if (base[1]) base[1] = { ...base[1], date: "2026-08-07" }; // Yesterday
    if (base[2]) base[2] = { ...base[2], date: "2026-08-06" }; // Before Yesterday
    if (base[3]) base[3] = { ...base[3], date: "2026-08-05" }; // This Week
    if (base[4]) base[4] = { ...base[4], date: "2026-07-25" }; // Older

    try {
      const saved = localStorage.getItem("billing_invoices_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setInvoiceList([...parsed, ...base]);
          return;
        }
      }
    } catch (e) {
      console.error(e);
    }
    setInvoiceList(base);
  }, []);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (dateFilter !== "all" ? 1 : 0);

  const rows = useMemo(() => {
    return invoiceList.filter((r) => {
      if (!r) return false;

      // 1. Search Query
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch = !q || 
        (r.customer && r.customer.toLowerCase().includes(q)) || 
        (r.id && r.id.toLowerCase().includes(q));

      // 2. Status Filter
      let matchesStatus = true;
      if (statusFilter === "Paid") {
        matchesStatus = r.status === "Paid";
      } else if (statusFilter === "Unpaid") {
        matchesStatus = r.status === "Unpaid";
      } else if (statusFilter === "due") {
        matchesStatus = r.status === "Partial" || r.status === "Overdue" || r.status === "Unpaid";
      }

      // 3. Date Filter
      let matchesDate = true;
      if (dateFilter === "today") {
        matchesDate = r.date === "2026-08-08";
      } else if (dateFilter === "yesterday") {
        matchesDate = r.date === "2026-08-07";
      } else if (dateFilter === "before_yesterday") {
        matchesDate = r.date === "2026-08-06";
      } else if (dateFilter === "this_week") {
        matchesDate = r.date >= "2026-08-01" && r.date <= "2026-08-08";
      } else if (dateFilter === "custom") {
        if (startDate && endDate) {
          matchesDate = r.date >= startDate && r.date <= endDate;
        } else if (startDate) {
          matchesDate = r.date >= startDate;
        } else if (endDate) {
          matchesDate = r.date <= endDate;
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [invoiceList, searchQuery, statusFilter, dateFilter, startDate, endDate]);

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
        <StatCard label="Total Invoiced" value="₹2.86 Cr" hint="This month" icon={Receipt} tone="primary" />
        <StatCard label="Collected" value="₹1.94 Cr" hint="68% collection" icon={CheckCircle} tone="success" />
        <StatCard label="Outstanding" value="₹92.4 L" hint="42 invoices" icon={IndianRupee} tone="warning" />
        <StatCard label="Overdue" value="₹18.2 L" hint="8 invoices > 30d" icon={AlertCircle} tone="destructive" />
      </div>

      {/* Dynamic Date and Status Filters */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer or invoice #…"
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
                <SelectItem value="Paid">Paid</SelectItem>
                <SelectItem value="Unpaid">Unpaid</SelectItem>
                <SelectItem value="due">Due / Outstanding</SelectItem>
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

      <div className="mt-3">
        <DataTable
          hideCheckbox={true}
          showSlNo={true}
          rows={rows}
          columns={[
            {
              key: "id",
              header: "Invoice #",
              cell: (r) => <span className="font-mono text-primary font-medium">{r.id}</span>,
            },
            { key: "customer", header: "Customer", cell: (r) => r.customer },
            { key: "date", header: "Date", cell: (r) => r.date },
            {
              key: "amount",
              header: "Amount",
              align: "right",
              cell: (r) => (
                <span className="font-semibold">₹{r.amount.toLocaleString("en-IN")}</span>
              ),
            },
            {
              key: "paid",
              header: "Paid",
              align: "right",
              cell: (r) => `₹${r.paid.toLocaleString("en-IN")}`,
            },
            {
              key: "balance",
              header: "Balance",
              align: "right",
              cell: (r) => (
                <span className="text-destructive font-medium">
                  ₹{(r.amount - r.paid).toLocaleString("en-IN")}
                </span>
              ),
            },
            { key: "due", header: "Due", cell: (r) => r.due },
            {
              key: "status",
              header: "Status",
              cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>,
            },
            {
              key: "action",
              header: "Action",
              align: "right",
              cell: (r) => (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedInvoice(r)}
                  className="h-7 text-xs font-bold cursor-pointer hover:bg-primary hover:text-white gap-1"
                >
                  <Eye className="h-3 w-3" /> View
                </Button>
              )
            }
          ]}
        />
      </div>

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
                    System Invoice Ref: {selectedInvoice.id}
                  </span>
                </div>
                <Badge className={cn(
                  "border-0 text-[10px]",
                  selectedInvoice.status === "Paid" ? "bg-emerald-100 text-emerald-800" :
                  selectedInvoice.status === "Partial" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"
                )}>
                  {selectedInvoice.status}
                </Badge>
              </div>

              <div className="p-6 space-y-6 text-xs bg-muted/5 font-sans">
                {/* Styled Invoice Card */}
                <div className="border rounded-lg bg-white p-4 space-y-4 shadow-xs relative overflow-hidden">
                  {selectedInvoice.status === "Paid" && (
                    <div className="absolute right-3 top-3 border border-emerald-500/20 text-emerald-500/20 rounded font-black text-[9px] p-1 transform rotate-12 tracking-widest text-center">
                      FULLY PAID
                    </div>
                  )}
                  {selectedInvoice.status !== "Paid" && (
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
                      <span className="font-bold text-slate-800">{selectedInvoice.customer}</span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">INVOICE DATE:</span>
                      <span className="font-semibold text-slate-700">{selectedInvoice.date}</span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">PAYMENT DUE DATE:</span>
                      <span className="font-semibold text-slate-700">{selectedInvoice.due || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">GROSS AMOUNT (INC. GST):</span>
                      <span className="font-mono font-bold text-slate-800">₹{selectedInvoice.amount.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5">
                      <span className="text-slate-400">TOTAL AMOUNT PAID:</span>
                      <span className="font-mono font-semibold text-emerald-600">₹{selectedInvoice.paid.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-400">OUTSTANDING BALANCE:</span>
                      <span className="font-mono font-bold text-rose-600 text-sm">₹{(selectedInvoice.amount - selectedInvoice.paid).toLocaleString("en-IN")}</span>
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
                    toast.success(`Invoice receipt for ${selectedInvoice.id} downloaded successfully!`);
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
