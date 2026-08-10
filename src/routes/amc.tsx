import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  StatCard,
  StatusBadge,
  AddDrawer,
  Field,
  DataTable,
  type StatusTone,
} from "@/components/data-primitives";
import { amcPlans, customers } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ShieldCheck,
  IndianRupee,
  AlertTriangle,
  CalendarClock,
  Plus,
  Search,
  Download,
  Eye,
  Building,
  Phone,
  User,
  Calendar,
  FileText,
  BadgeCheck,
  Package,
} from "lucide-react";

export const Route = createFileRoute("/amc")({
  head: () => ({
    meta: [
      { title: "AMC Management — Service360" },
      {
        name: "description",
        content: "Annual maintenance contracts with renewal tracking and visit scheduling.",
      },
      { property: "og:title", content: "AMC — Service360" },
      { property: "og:description", content: "ServeWell-inspired contract management." },
    ],
  }),
  component: AmcPage,
});

function tone(s: string): any {
  return s === "Active" ? "success" : s === "Expiring" ? "warning" : "destructive";
}

function AmcPage() {
  const router = useRouter();
  const [amcList, setAmcList] = useState<any[]>(() => {
    if (typeof window === "undefined") return amcPlans;
    const saved = localStorage.getItem("amc_plans_list");
    return saved ? JSON.parse(saved) : amcPlans;
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [amcCustomer, setAmcCustomer] = useState("");
  const [amcProduct, setAmcProduct] = useState("");
  const [amcValue, setAmcValue] = useState("");
  const [amcPlan, setAmcPlan] = useState("g");
  const [amcStart, setAmcStart] = useState("");
  const [amcEnd, setAmcEnd] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("Annual advance");

  // Custom table states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [viewAMC, setViewAMC] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const getDaysLeft = (expiryStr: string) => {
    if (!expiryStr || expiryStr === "—") return 0;
    const expDate = new Date(expiryStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffTime = expDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const cust = sessionStorage.getItem("amc_prefill_customer");
      const prod = sessionStorage.getItem("amc_prefill_product");
      const val = sessionStorage.getItem("amc_prefill_value");
      if (cust) {
        setAmcCustomer(cust);
        setAmcProduct(prod || "");
        setAmcValue(val || "15000");
        
        const start = new Date().toISOString().split("T")[0];
        const endD = new Date();
        endD.setFullYear(endD.getFullYear() + 1);
        const end = endD.toISOString().split("T")[0];
        setAmcStart(start);
        setAmcEnd(end);

        setIsDrawerOpen(true);
        
        sessionStorage.removeItem("amc_prefill_customer");
        sessionStorage.removeItem("amc_prefill_product");
        sessionStorage.removeItem("amc_prefill_value");
      }
    }
  }, []);

  const handleSaveAmc = () => {
    if (!amcCustomer.trim()) {
      toast.error("Please enter a customer name");
      return;
    }
    const newAmc = {
      id: `AMC-${Math.floor(3000 + Math.random() * 1000)}`,
      customer: amcCustomer,
      plan: amcPlan === "s" ? "Silver" : amcPlan === "g" ? "Gold" : "Platinum",
      product: amcProduct || "General Asset Coverage",
      visits: amcPlan === "s" ? "4/year" : amcPlan === "g" ? "12/year" : "24/year",
      value: Number(amcValue) || 15000,
      start: amcStart || new Date().toISOString().split("T")[0],
      expiry: amcEnd || new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split("T")[0],
      status: "Active",
      nextVisit: new Date(new Date().setDate(new Date().getDate() + 90)).toISOString().split("T")[0],
    };
    const updated = [newAmc, ...amcList];
    setAmcList(updated);
    localStorage.setItem("amc_plans_list", JSON.stringify(updated));

    toast.success(`AMC Agreement created successfully for ${amcCustomer}!`);
    setIsDrawerOpen(false);
    setAmcCustomer("");
    setAmcProduct("");
    setAmcValue("");
    setAmcPlan("g");
    setAmcStart("");
    setAmcEnd("");
  };

  // Extend mock AMC data
  const extendedAMCs = amcList.map(a => {
    const found = customers.find(
      c => c.name.toLowerCase() === a.customer.toLowerCase() || c.contact.toLowerCase() === a.customer.toLowerCase()
    );
    const phoneMap: Record<string, string> = {
      "Acme Manufacturing": "+91 98450 12345",
      "Green Valley Apts": "+91 98765 43210",
      "Metro Residency": "+91 98450 99876",
      "Sunrise Hospital": "+91 99887 65432",
      "Blue Star Hotels": "+91 90080 11223",
      "Prakash Industries": "+91 98765 11122",
    };
    const addressMap: Record<string, string> = {
      "Acme Manufacturing": "Plot #14, Electronic City, Bengaluru",
      "Green Valley Apts": "Flat 304, Block C, Green Valley, Hyderabad",
      "Metro Residency": "Flat 102, Metro Residency, Pune",
      "Sunrise Hospital": "Road No 2, Banjara Hills, Hyderabad",
      "Blue Star Hotels": "Plot 5, Shivaji Nagar, Mumbai",
      "Prakash Industries": "GIDC Industrial Estate, Ahmedabad",
    };
    return {
      ...a,
      phone: found?.phone || phoneMap[a.customer] || "+91 90000 12345",
      address: found?.city ? `${found.city}, India` : (addressMap[a.customer] || "Madhapur, Hyderabad, India"),
      days: getDaysLeft(a.expiry),
    };
  });

  // Calculate top cards count dynamically
  const activeCount = extendedAMCs.filter(a => a.status === "Active").length;
  const expiringCount = extendedAMCs.filter(a => {
    if (a.status === "Expired") return false;
    return a.days > 0 && a.days <= 30;
  }).length;
  const expiredCount = extendedAMCs.filter(a => a.status === "Expired").length;
  const totalRegisteredCount = extendedAMCs.length;

  // Filters logic
  const filteredRows = extendedAMCs.filter(row => {
    const matchesSearch =
      !searchTerm ||
      row.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.phone.includes(searchTerm) ||
      row.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      row.status.toLowerCase() === statusFilter.toLowerCase();

    let matchesPeriod = true;
    if (periodFilter !== "all" && row.expiry) {
      const expDate = new Date(row.expiry);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (periodFilter === "today") {
        const expDateStr = expDate.toISOString().split("T")[0];
        const todayStr = today.toISOString().split("T")[0];
        matchesPeriod = expDateStr === todayStr;
      } else if (periodFilter === "week") {
        const startOfWeek = new Date();
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date();
        endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
        matchesPeriod = expDate >= startOfWeek && expDate <= endOfWeek;
      } else if (periodFilter === "past_month") {
        const pastMonth = new Date();
        pastMonth.setDate(today.getDate() - 30);
        matchesPeriod = expDate >= pastMonth && expDate <= today;
      } else if (periodFilter === "next_month") {
        const nextMonth = new Date();
        nextMonth.setDate(today.getDate() + 30);
        matchesPeriod = expDate >= today && expDate <= nextMonth;
      } else if (periodFilter === "custom" && customStart && customEnd) {
        const start = new Date(customStart);
        const end = new Date(customEnd);
        end.setHours(23, 59, 59, 999);
        matchesPeriod = expDate >= start && expDate <= end;
      }
    }

    return matchesSearch && matchesStatus && matchesPeriod;
  });

  // Pagination bounds
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredRows.length);
  const paginatedRows = filteredRows.slice(startIndex, endIndex);
  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;

  const handleExportPDF = () => {
    window.print();
  };

  const handleOpenCustomerProfile = (custName: string) => {
    const found = customers.find(c => c.name.toLowerCase() === custName.toLowerCase() || c.contact.toLowerCase() === custName.toLowerCase());
    if (found) {
      setViewAMC(null);
      router.navigate({ to: "/customers/$id", params: { id: found.id } });
    } else {
      toast.error(`Customer profile not found for: ${custName}`);
    }
  };

  const handleRenewAMC = (row: any) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", row.customer);
      sessionStorage.setItem("amc_prefill_product", row.product);
      sessionStorage.setItem("amc_prefill_value", String(row.value));
      sessionStorage.setItem("amc_prefill_plan", row.plan ? row.plan.replace(" Contract", "") : "Gold");
    }
    setViewAMC(null);
    router.navigate({ to: "/amc/new" });
  };

  const handleWhatsAppReminder = (row: any) => {
    const message = `Hello ${row.customer},\n\nThis is a friendly reminder from Synergy Sales & Service that your Annual Maintenance Contract (AMC) plan (${row.plan}) covering ${row.product} is expiring on ${row.expiry}.\n\nWe highly recommend renewing your contract to ensure continued routine maintenance visits.\n\nPlease let us know if you would like to proceed with the renewal.\n\nThank you!`;
    const sanitizedPhone = row.phone.replace(/[^0-9]/g, "");
    const finalPhone = sanitizedPhone.length === 10 ? `91${sanitizedPhone}` : sanitizedPhone;
    const url = `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  return (
    <AppShell
      title="Annual Maintenance Contracts"
      subtitle="Manage recurring customer care services and SLAs."
      actions={
        <Button size="sm" onClick={() => router.navigate({ to: "/amc/new" })} className="cursor-pointer no-print">
          <Plus className="h-4 w-4" />
          New AMC
        </Button>
      }
    >
      {/* Dynamic Print Stylesheet injected inline */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          main, .no-print, header, nav, footer, sidebar, .app-header {
            display: none !important;
          }
          .print-area {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .print-area table {
            width: 100% !important;
            border-collapse: collapse !important;
          }
          .print-area th, .print-area td {
            border: 1px solid #e2e8f0 !important;
            padding: 8px !important;
            font-size: 10px !important;
          }
          .print-area * {
            color: black !important;
          }
        }
      `}</style>

      {/* Overview stats (Hidden in Print) */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 no-print">
        <StatCard label="Active AMCs" value={String(activeCount)} icon={ShieldCheck} tone="success" />
        <StatCard
          label="Expiring (30d)"
          value={String(expiringCount)}
          hint="Reach out for renewal"
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Expired"
          value={String(expiredCount)}
          hint="Upsell opportunity"
          icon={CalendarClock}
          tone="destructive"
        />
        <StatCard label="Total Registered AMCs" value={String(totalRegisteredCount)} icon={Package} tone="primary" />
      </div>

      <Tabs defaultValue="plans" className="mt-4 no-print">
        <TabsList className="w-full sm:w-auto justify-start sm:justify-center overflow-x-auto sm:overflow-x-visible flex-nowrap sm:flex-wrap scrollbar-none bg-transparent sm:bg-muted border-b sm:border-0 border-border/60 h-auto sm:h-9 p-0 sm:p-1 shrink-0 gap-1.5 sm:gap-0">
          <TabsTrigger value="plans" className="shrink-0">All Plans</TabsTrigger>
          <TabsTrigger value="renewals" className="shrink-0">Renewals</TabsTrigger>
          <TabsTrigger value="visits" className="shrink-0">Upcoming Visits</TabsTrigger>
          <TabsTrigger value="analytics" className="shrink-0">Renewal Analytics</TabsTrigger>
        </TabsList>
        <TabsContent value="plans" className="mt-3 space-y-3">
          
          {/* Filters and Search Selection Container */}
          <div className="bg-card border rounded-xl p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              
              {/* Search Field */}
              <div className="relative flex-1 min-w-[280px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by ID, customer, product or phone…"
                  className="pl-9 h-10 bg-background"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              {/* Status Dropdown */}
              <div className="w-full sm:w-48">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Expiring">Expiring</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>

              {/* Period Expiry Dropdown */}
              <div className="w-full sm:w-48">
                <select
                  value={periodFilter}
                  onChange={(e) => {
                    setPeriodFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
                >
                  <option value="all">All Expiry Times</option>
                  <option value="today">Expires: Today</option>
                  <option value="week">Expires: This Week</option>
                  <option value="past_month">Expires: Past Month</option>
                  <option value="next_month">Expires: Next Month</option>
                  <option value="custom">Expires: Custom Date</option>
                </select>
              </div>

              {/* Export Button */}
              <Button
                variant="outline"
                onClick={handleExportPDF}
                className="h-10 gap-1.5 font-bold text-xs border-slate-200 hover:bg-slate-50 cursor-pointer w-full sm:w-auto shrink-0 shadow-sm"
              >
                <Download className="h-4 w-4 text-primary" />
                Export to PDF
              </Button>

            </div>

            {/* Custom date range selection */}
            {periodFilter === "custom" && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-dashed animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">From</span>
                  <Input
                    type="date"
                    className="h-9 text-xs w-36 bg-background"
                    value={customStart}
                    onChange={(e) => {
                      setCustomStart(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">To</span>
                  <Input
                    type="date"
                    className="h-9 text-xs w-36 bg-background"
                    value={customEnd}
                    onChange={(e) => {
                      setCustomEnd(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Results Tally indicator */}
          <div className="flex items-center justify-between mt-6 mb-3 bg-primary/5 border border-primary/10 rounded-lg py-2 px-4 shadow-sm">
            <span className="text-xs font-bold text-slate-700">
              Filtered AMC Agreements
            </span>
            <Badge className="bg-primary hover:bg-primary text-primary-foreground font-black text-xs px-2.5 py-0.5 shadow-sm">
              {filteredRows.length} {filteredRows.length === 1 ? "Agreement" : "Agreements"} Found
            </Badge>
          </div>

          {/* Paginated Table grid */}
          <div className="border border-border/80 rounded-xl overflow-hidden shadow-sm bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse md:min-w-full min-w-[900px]">
                <thead>
                  <tr className="bg-muted/40 border-b border-border font-bold text-muted-foreground">
                    <th className="p-4 w-12 text-center">S.No</th>
                    <th className="p-4">AMC ID</th>
                    <th className="p-4">Customer Details</th>
                    <th className="p-4">Billing Address</th>
                    <th className="p-4">Product covered</th>
                    <th className="p-4">Plan</th>
                    <th className="p-4">Start Date</th>
                    <th className="p-4">Expiry Date</th>
                    <th className="p-4 text-right">Days Left</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 w-20 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedRows.length > 0 ? (
                    paginatedRows.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-muted/15 transition-colors">
                        <td className="p-4 text-center text-slate-400 font-medium">{startIndex + idx + 1}</td>
                        <td className="p-4 font-mono font-bold text-slate-700">{row.id}</td>
                        <td className="p-4">
                          <div className="font-bold text-foreground">{row.customer}</div>
                          <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1 mt-0.5">
                            <Phone className="h-3 w-3 shrink-0" />
                            {row.phone}
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground font-medium max-w-[200px] truncate">{row.address}</td>
                        <td className="p-4 font-semibold text-slate-800">{row.product}</td>
                        <td className="p-4">
                          <StatusBadge
                            tone={
                              row.plan.includes("Platinum")
                                ? "primary"
                                : row.plan.includes("Gold")
                                  ? "warning"
                                  : "muted"
                            }
                          >
                            {row.plan}
                          </StatusBadge>
                        </td>
                        <td className="p-4 text-slate-500 font-medium">{row.start}</td>
                        <td className="p-4 text-slate-500 font-medium">{row.expiry}</td>
                        <td className="p-4 text-right font-bold">
                          <span className={
                            row.days < 30
                              ? "text-destructive"
                              : row.days < 90
                                ? "text-warning-foreground"
                                : "text-slate-600"
                          }>
                            {row.days > 0 ? `${row.days}d` : `${Math.abs(row.days)}d ago`}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <StatusBadge tone={tone(row.status)}>{row.status}</StatusBadge>
                        </td>
                        <td className="p-4 text-center">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => setViewAMC(row)}
                            className="h-7 text-[10px] font-extrabold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs gap-1"
                          >
                            <Eye className="h-3.5 w-3.5 text-primary" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-muted-foreground text-xs italic">
                        No AMC agreements match your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls Footer */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="h-7 w-[70px] bg-background border rounded px-1.5 focus:outline-none"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <span>entries</span>
              </div>

              <span>
                Showing {filteredRows.length === 0 ? 0 : startIndex + 1} to {endIndex} of {filteredRows.length} entries
              </span>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-8 px-2 cursor-pointer"
                >
                  Prev
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Button
                    key={p}
                    variant={p === currentPage ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setCurrentPage(p)}
                    className={`h-8 w-8 p-0 cursor-pointer ${p === currentPage ? "bg-primary text-primary-foreground font-bold" : ""}`}
                  >
                    {p}
                  </Button>
                ))}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-8 px-2 cursor-pointer"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="renewals" className="mt-3">
          <DataTable
            rows={extendedAMCs.filter((a) => a.status !== "Active")}
            columns={[
              { key: "id", header: "AMC #", cell: (r) => <span className="font-mono">{r.id}</span> },
              { key: "customer", header: "Customer", cell: (r) => r.customer },
              { key: "plan", header: "Current Plan", cell: (r) => r.plan },
              { key: "expiry", header: "Expires", cell: (r) => r.expiry },
              {
                key: "value",
                header: "Renewal Value",
                align: "right",
                cell: (r) => `₹${(r.value / 100000).toFixed(2)}L`,
              },
              {
                key: "action",
                header: "Action",
                cell: (r) => (
                  <Button size="sm" variant="outline" onClick={() => handleRenewAMC(r)}>
                    Send Renewal Quote
                  </Button>
                ),
              },
            ]}
          />
        </TabsContent>
        <TabsContent value="visits" className="mt-3">
          <DataTable
            rows={extendedAMCs.filter((a) => a.nextVisit !== "—")}
            columns={[
              {
                key: "nextVisit",
                header: "Scheduled Date",
                cell: (r) => <span className="font-medium">{r.nextVisit}</span>,
              },
              { key: "customer", header: "Customer", cell: (r) => r.customer },
              { key: "product", header: "Assets", cell: (r) => r.product },
              {
                key: "action",
                header: "",
                align: "right",
                cell: () => <Button size="sm">Assign Technician</Button>,
              },
            ]}
          />
        </TabsContent>
        <TabsContent value="analytics" className="mt-3">
          <div className="grid gap-3 md:grid-cols-3">
            <StatCard label="Renewal Rate" value="87.4%" icon={ShieldCheck} tone="success" />
            <StatCard
              label="Avg Contract Value"
              value="₹96,400"
              icon={IndianRupee}
              tone="primary"
            />
            <StatCard label="Churn Rate" value="4.2%" icon={AlertTriangle} tone="warning" />
          </div>
        </TabsContent>
      </Tabs>

      {/* Printable Report View (Visible only during print) */}
      <div className="hidden print-area p-8 space-y-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-black tracking-tight">SYNERGY SALES & SERVICE</h1>
          <p className="text-sm font-semibold text-slate-500 mt-1">ANNUAL MAINTENANCE CONTRACTS REPORT</p>
          <div className="text-xs text-slate-400 mt-2 flex justify-between">
            <span>Generated Date: {new Date().toLocaleDateString()}</span>
            <span>Total Records: {filteredRows.length}</span>
          </div>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border border-slate-200 font-bold text-slate-700">
              <th className="p-2 border border-slate-200 w-12 text-center">S.No</th>
              <th className="p-2 border border-slate-200">Customer</th>
              <th className="p-2 border border-slate-200">Phone</th>
              <th className="p-2 border border-slate-200">Address</th>
              <th className="p-2 border border-slate-200">Product covered</th>
              <th className="p-2 border border-slate-200">Plan</th>
              <th className="p-2 border border-slate-200">Start Date</th>
              <th className="p-2 border border-slate-200">Expiry Date</th>
              <th className="p-2 border border-slate-200">Days Left</th>
              <th className="p-2 border border-slate-200 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.map((row, idx) => (
              <tr key={row.id}>
                <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                <td className="p-2 border border-slate-200 font-bold">{row.customer}</td>
                <td className="p-2 border border-slate-200">{row.phone}</td>
                <td className="p-2 border border-slate-200">{row.address}</td>
                <td className="p-2 border border-slate-200">{row.product}</td>
                <td className="p-2 border border-slate-200">{row.plan}</td>
                <td className="p-2 border border-slate-200">{row.start}</td>
                <td className="p-2 border border-slate-200">{row.expiry}</td>
                <td className="p-2 border border-slate-200 text-right">
                  {row.days > 0 ? `${row.days}d` : `${Math.abs(row.days)}d ago`}
                </td>
                <td className="p-2 border border-slate-200 text-center font-bold">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* AMC View Details Dialog Modal */}
      {viewAMC && (
        <Dialog open={!!viewAMC} onOpenChange={() => setViewAMC(null)}>
          <DialogContent className="w-[92%] sm:max-w-[450px] max-h-[90vh] sm:max-h-none overflow-y-auto sm:overflow-y-visible rounded-lg">
            <DialogHeader>
              <DialogTitle className="font-black text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                AMC Plan Details
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2 text-slate-800">
              
              {/* Id Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase block">AMC Reference</span>
                  <span className="text-sm font-mono font-extrabold text-foreground">{viewAMC.id}</span>
                </div>
                <StatusBadge tone={tone(viewAMC.status)}>{viewAMC.status}</StatusBadge>
              </div>

              {/* Info Grid */}
              <div className="space-y-3.5 text-xs">
                
                <div className="flex gap-2">
                  <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Customer Name</span>
                    <span className="font-semibold text-slate-900">{viewAMC.customer}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Contact Phone</span>
                    <span className="font-semibold text-slate-900">{viewAMC.phone}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Billing Address</span>
                    <span className="font-semibold text-slate-900">{viewAMC.address}</span>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Package className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-500 block">Plan Level</span>
                      <span className="font-semibold text-slate-900">{viewAMC.plan}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Coverage Assets</span>
                      <span className="font-semibold text-slate-900">{viewAMC.product}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-500 block">Contract Start</span>
                      <span className="font-semibold text-slate-900">{viewAMC.start}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Contract Expiry</span>
                      <span className="font-semibold text-slate-900">{viewAMC.expiry}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-primary/5 rounded-lg border border-primary/10 p-3 mt-2 flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">Days Remaining</span>
                  <span className={`font-black text-sm ${viewAMC.days < 30 ? "text-destructive" : "text-primary"}`}>
                    {viewAMC.days > 0 ? `${viewAMC.days} Days` : `${Math.abs(viewAMC.days)} Days Ago (Expired)`}
                  </span>
                </div>

                {/* WhatsApp Reminder Section */}
                {viewAMC.status === "Expired" && (
                  <div className="bg-green-50/50 border border-green-200/60 rounded-lg p-3 mt-2 flex flex-col gap-2 no-print">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-green-800 flex items-center gap-1">
                        <svg className="h-4 w-4 fill-green-600 shrink-0" viewBox="0 0 24 24">
                          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                        </svg>
                        WhatsApp Reminder
                      </span>
                      <span className="text-[10px] text-green-700 font-extrabold bg-green-100/50 px-1.5 py-0.5 rounded uppercase">
                        Direct API
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal">
                      Pre-fills customer name, product covered, and expiry date. Opens WhatsApp chat instantly.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleWhatsAppReminder(viewAMC)}
                      className="h-8 border-green-300 bg-white text-green-800 hover:bg-green-50 font-black text-xs gap-1.5 mt-1 cursor-pointer w-full shadow-xs"
                    >
                      <svg className="h-3.5 w-3.5 fill-green-600" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                      </svg>
                      Send Reminder Message
                    </Button>
                  </div>
                )}

              </div>

              {/* Action Redirect Buttons */}
              <div className="flex gap-2 pt-4 border-t mt-4">
                <Button
                  onClick={() => handleOpenCustomerProfile(viewAMC.customer)}
                  className="flex-1 text-xs font-bold bg-slate-700 hover:bg-slate-800 text-white h-9 cursor-pointer shadow-xs gap-1.5"
                >
                  <User className="h-3.5 w-3.5" />
                  Customer Profile
                </Button>
                <Button
                  onClick={() => handleRenewAMC(viewAMC)}
                  className="flex-1 text-xs font-bold bg-primary hover:bg-primary/95 text-primary-foreground h-9 cursor-pointer shadow-xs gap-1.5"
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Renew AMC
                </Button>
              </div>

            </div>
          </DialogContent>
        </Dialog>
      )}

    </AppShell>
  );
}
