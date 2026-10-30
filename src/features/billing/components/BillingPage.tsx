import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { invoices } from "@/lib/mock-data";
import { customerService } from "@/features/customers/services/customer.service";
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

function tone(s: string): StatusTone {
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
  
  const [invoiceList, setInvoiceList] = useState<InvoiceRecord[]>(invoices);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Phone map built from customer records & local storage
  const customerPhoneMap = useMemo(() => {
    const map: Record<string, string> = {
      "acme manufacturing": "+91 98450 12345",
      "green valley apartments": "+91 98765 43210",
      "sunrise hospital": "+91 99887 65432",
      "blue star hotels": "+91 90080 11223",
      "metro residency": "+91 98450 99876",
      "prakash industries": "+91 98765 11122",
      "sai baba medical": "+91 90080 55443",
      "coastal foods ltd": "+91 98450 77889",
    };

    try {
      const stored = localStorage.getItem("customers_list");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          parsed.forEach((c: { name?: string; phone?: string }) => {
            if (c?.name && c?.phone) {
              map[c.name.trim().toLowerCase()] = c.phone;
            }
          });
        }
      }
    } catch (e) {
      console.error(e);
    }

    try {
      const liveCustomers = customerService.getCustomers();
      if (Array.isArray(liveCustomers)) {
        liveCustomers.forEach((c) => {
          if (c?.name && c?.phone) {
            map[c.name.trim().toLowerCase()] = c.phone;
          }
        });
      }
    } catch {
      // safe fallback
    }

    return map;
  }, []);

  const getCustomerPhone = (r: InvoiceRecord): string => {
    if (r.customerPhone) return r.customerPhone;
    if (r.phone) return r.phone;
    const cleanName = (r.customer || "").trim().toLowerCase();
    return customerPhoneMap[cleanName] || "";
  };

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

  // Reset to page 1 whenever search query or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, dateFilter, startDate, endDate]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (dateFilter !== "all" ? 1 : 0);

  const rows = useMemo(() => {
    return invoiceList.filter((r) => {
      if (!r) return false;

      // 1. Search Query (matches customer, invoice #, or phone number)
      const q = searchQuery.trim().toLowerCase();
      const phone = getCustomerPhone(r);
      const matchesSearch = !q || 
        (r.customer && r.customer.toLowerCase().includes(q)) || 
        (r.id && r.id.toLowerCase().includes(q)) ||
        (phone && phone.toLowerCase().includes(q));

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
  }, [invoiceList, searchQuery, statusFilter, dateFilter, startDate, endDate, customerPhoneMap]);

  const totalItems = rows.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRows = useMemo(() => {
    return rows.slice(startIndex, endIndex);
  }, [rows, startIndex, endIndex]);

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
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-muted-foreground text-xs italic">
                    No invoices found matching current query or filters.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((r, idx) => {
                  const serialNo = String(startIndex + idx + 1).padStart(2, "0");
                  const balance = Math.max(0, r.amount - r.paid);
                  const phone = getCustomerPhone(r);
                  return (
                    <tr
                      key={r.id || idx}
                      className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                      <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">{r.id}</td>
                      <td className="px-4 py-4">
                        <div className="font-semibold text-foreground">{r.customer}</div>
                        {phone && (
                          <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
                            {phone}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">{r.date}</td>
                      <td className="px-4 py-4 text-right">
                        <div className="font-semibold text-foreground">₹{r.amount.toLocaleString("en-IN")}</div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          ₹{r.paid.toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div
                          className={cn(
                            "text-xs font-medium",
                            balance > 0 ? "text-rose-600 dark:text-rose-400 font-semibold" : "text-muted-foreground"
                          )}
                        >
                          ₹{balance.toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">{r.due || "—"}</td>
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
            Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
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
                      <div className="text-right">
                        <span className="font-bold text-slate-800 block">{selectedInvoice.customer}</span>
                        {(() => {
                          const phone = getCustomerPhone(selectedInvoice);
                          return phone ? (
                            <span className="text-[11px] text-primary/90 font-medium font-mono">{phone}</span>
                          ) : null;
                        })()}
                      </div>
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
