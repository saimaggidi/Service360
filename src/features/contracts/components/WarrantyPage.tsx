import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { warranties, customers } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BadgeCheck,
  AlertTriangle,
  ShieldOff,
  Package,
  Plus,
  Search,
  Download,
  Eye,
  Building,
  Phone,
  User,
  Calendar,
  X,
  FileText,
} from "lucide-react";
import { FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";

function tone(s: string): any {
  return s === "Active" ? "success" : s === "Expiring" ? "warning" : "destructive";
}

export function WarrantyPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [viewWarranty, setViewWarranty] = useState<any>(null);
  const [warrantyTab, setWarrantyTab] = useState<"all" | "expired">("all");

  const activeFilterCount = (statusFilter !== "all" ? 1 : 0) + (periodFilter !== "all" ? 1 : 0);

  const handleOpenCustomerProfile = (custName: string) => {
    const found = customers.find(c => c.name.toLowerCase() === custName.toLowerCase() || c.contact.toLowerCase() === custName.toLowerCase());
    if (found) {
      setViewWarranty(null); // close details modal
      router.navigate({ to: "/customers/$id", params: { id: found.id } });
    } else {
      toast.error(`Customer profile not found for: ${custName}`);
    }
  };

  const handleConvertToAMC = (row: any) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", row.customer);
      sessionStorage.setItem("amc_prefill_product", row.product);
      sessionStorage.setItem("amc_prefill_value", "8000");
      sessionStorage.setItem("amc_prefill_plan", "Gold");
    }
    setViewWarranty(null); // close details modal
    router.navigate({ to: "/amc/new" });
  };

  const handleWhatsAppReminder = (row: any) => {
    const message = `Hello ${row.customer},\n\nThis is a friendly reminder from Synergy Sales & Service that the warranty for your product (${row.product}) registered under ID ${row.id} is expiring on ${row.expiry}.\n\nWe recommend renewing your coverage or converting to an Annual Maintenance Contract (AMC) to ensure uninterrupted service support.\n\nPlease let us know if you would like to proceed.\n\nThank you!`;
    const sanitizedPhone = row.phone.replace(/[^0-9]/g, "");
    const finalPhone = sanitizedPhone.length === 10 ? `91${sanitizedPhone}` : sanitizedPhone;
    const url = `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  // Extend warranty records with phone and address details
  const extendedWarranties = warranties.map(w => {
    const found = customers.find(
      c => c.name.toLowerCase() === w.customer.toLowerCase() || c.contact.toLowerCase() === w.customer.toLowerCase()
    );
    const phoneMap: Record<string, string> = {
      "Acme Manufacturing": "+91 98450 12345",
      "Green Valley Apts": "+91 98765 43210",
      "Metro Residency": "+91 98450 99876",
      "Sunrise Hospital": "+91 99887 65432",
      "Blue Star Hotels": "+91 90080 11223",
    };
    const addressMap: Record<string, string> = {
      "Acme Manufacturing": "Plot #14, Electronic City, Bengaluru",
      "Green Valley Apts": "Flat 304, Block C, Green Valley, Hyderabad",
      "Metro Residency": "Flat 102, Metro Residency, Pune",
      "Sunrise Hospital": "Road No 2, Banjara Hills, Hyderabad",
      "Blue Star Hotels": "Plot 5, Shivaji Nagar, Mumbai",
    };
    return {
      ...w,
      phone: found?.phone || phoneMap[w.customer] || "+91 90000 12345",
      address: found?.city ? `${found.city}, India` : (addressMap[w.customer] || "Madhapur, Hyderabad, India"),
    };
  });

  // Calculate counts based on current search term
  const tabCounts = useMemo(() => {
    const searchBase = extendedWarranties.filter(row => {
      return !searchTerm ||
        row.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.phone.includes(searchTerm) ||
        row.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.id.toLowerCase().includes(searchTerm.toLowerCase());
    });
    return {
      all: searchBase.length,
      expired: searchBase.filter(row => row.status === "Expired").length,
    };
  }, [extendedWarranties, searchTerm]);

  // Filter lists
  const filteredRows = extendedWarranties.filter(row => {
    // Tab Filter
    if (warrantyTab === "expired" && row.status !== "Expired") {
      return false;
    }

    const matchesSearch =
      !searchTerm ||
      row.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.phone.includes(searchTerm) ||
      row.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      row.status.toLowerCase() === statusFilter.toLowerCase();

    // Period filter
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

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <AppShell
      title="Warranty Management"
      subtitle="Track active agreements, claims status, and renewal periods."
      actions={
        <Button size="sm" className="no-print">
          <Plus className="h-4 w-4" />
          Register Product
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
        <StatCard label="Active Warranties" value="1,842" icon={BadgeCheck} tone="success" />
        <StatCard
          label="Expiring (30d)"
          value="63"
          hint="Reach out for AMC"
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Expired"
          value="284"
          hint="Upsell opportunity"
          icon={ShieldOff}
          tone="destructive"
        />
        <StatCard label="Registered Products" value="2,126" icon={Package} tone="primary" />
      </div>

      {/* Warranty Category Tabs */}
      <div className="mt-6 no-print">
        <Tabs value={warrantyTab} onValueChange={(v) => setWarrantyTab(v as any)}>
          <TabsList className="grid w-full grid-cols-2 md:w-[360px] bg-muted/60 p-1">
            <TabsTrigger value="all" className="font-semibold text-xs py-2 cursor-pointer">
              All Agreements ({tabCounts.all})
            </TabsTrigger>
            <TabsTrigger value="expired" className="font-semibold text-xs py-2 cursor-pointer">
              Expired ({tabCounts.expired})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Filter and Search Section (Hidden in Print) */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 no-print">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by serial, customer, product or phone…"
              className="h-10 rounded-full border-border pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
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
              className="h-9 gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4 text-primary" />
              Export to PDF
            </Button>
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={() => {
            setStatusFilter("all");
            setPeriodFilter("all");
            setCustomStart("");
            setCustomEnd("");
          }}
          cols={periodFilter === "custom" ? 3 : 2}
        >
          <FilterField label="Status">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Expiring">Expiring</option>
              <option value="Expired">Expired</option>
            </select>
          </FilterField>

          <FilterField label="Expiry Period">
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Expiry Times</option>
              <option value="today">Expires: Today</option>
              <option value="week">Expires: This Week</option>
              <option value="past_month">Expires: Past Month</option>
              <option value="next_month">Expires: Next Month</option>
              <option value="custom">Expires: Custom Date</option>
            </select>
          </FilterField>

          {periodFilter === "custom" && (
            <FilterField label="Custom Date Range">
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  className="h-9 text-xs bg-background"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  className="h-9 text-xs bg-background"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                />
              </div>
            </FilterField>
          )}
        </FilterExpandablePanel>
      </div>

      {/* Result Count Banner (Hidden in Print) */}
      <div className="flex items-center justify-between mt-6 mb-3 no-print bg-primary/5 border border-primary/10 rounded-lg py-2 px-4 shadow-sm">
        <span className="text-xs font-bold text-slate-700">
          Filtered Warranty List
        </span>
        <Badge className="bg-primary hover:bg-primary text-primary-foreground font-black text-xs px-2.5 py-0.5 shadow-sm">
          {filteredRows.length} {filteredRows.length === 1 ? "Record" : "Records"} Found
        </Badge>
      </div>

      {/* Custom Data Grid Table (Hidden in Print) */}
      <div className="border border-border/70 rounded-xl overflow-hidden shadow-[var(--shadow-elegant)] bg-card no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-muted/40 border-b border-border font-bold text-muted-foreground">
                <th className="p-4 w-12 text-center">S.No</th>
                <th className="p-4">Warranty ID</th>
                <th className="p-4">Customer Details</th>
                <th className="p-4">Billing Address</th>
                <th className="p-4">Product Name</th>
                <th className="p-4">Purchase Date</th>
                <th className="p-4">Expiry Date</th>
                <th className="p-4 text-right">Days Left</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 w-20 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredRows.length > 0 ? (
                filteredRows.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-muted/15 transition-colors">
                    <td className="p-4 text-center text-slate-400 font-medium">{idx + 1}</td>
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
                    <td className="p-4 text-slate-500 font-medium">{row.purchase}</td>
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
                        size="sm"
                        onClick={() => setViewWarranty(row)}
                        className="h-7 text-[10px] font-extrabold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs gap-1"
                      >
                        <Eye className="h-3 w-3 text-primary" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-muted-foreground text-xs italic">
                    No warranty records match your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Report View (Visible only during print) */}
      <div className="hidden print-area p-8 space-y-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-black tracking-tight">SYNERGY SALES & SERVICE</h1>
          <p className="text-sm font-semibold text-slate-500 mt-1">PRODUCT WARRANTY LIFECYCLE REPORT</p>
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
              <th className="p-2 border border-slate-200">Product</th>
              <th className="p-2 border border-slate-200">Purchase Date</th>
              <th className="p-2 border border-slate-200">Expiry Date</th>
              <th className="p-2 border border-slate-200 text-right">Days Left</th>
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
                <td className="p-2 border border-slate-200">{row.purchase}</td>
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

      {/* View Details Dialog modal */}
      {viewWarranty && (
        <Dialog open={!!viewWarranty} onOpenChange={() => setViewWarranty(null)}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="font-black text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Warranty Details
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2 text-slate-800">
              
              {/* Id Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase block">Warranty Reference</span>
                  <span className="text-sm font-mono font-extrabold text-foreground">{viewWarranty.id}</span>
                </div>
                <StatusBadge tone={tone(viewWarranty.status)}>{viewWarranty.status}</StatusBadge>
              </div>

              {/* Info Grid */}
              <div className="space-y-3.5 text-xs">
                
                <div className="flex gap-2">
                  <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Customer Name</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.customer}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Contact Phone</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.phone}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Billing Address</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.address}</span>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Package className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Product Register</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.product}</span>
                    {viewWarranty.serial && (
                      <span className="text-[10px] text-muted-foreground font-mono block mt-0.5">Serial #: {viewWarranty.serial}</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-500 block">Purchase Date</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.purchase}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Expiry Date</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.expiry}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-primary/5 rounded-lg border border-primary/10 p-3 mt-2 flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">Days Remaining</span>
                  <span className={`font-black text-sm ${viewWarranty.days < 30 ? "text-destructive" : "text-primary"}`}>
                    {viewWarranty.days > 0 ? `${viewWarranty.days} Days` : `${Math.abs(viewWarranty.days)} Days Ago (Expired)`}
                  </span>
                </div>

                {/* WhatsApp Reminder Section */}
                {viewWarranty.status === "Expired" && (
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
                      Pre-fills customer name, product, and expiry date. Opens WhatsApp chat instantly.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleWhatsAppReminder(viewWarranty)}
                      className="h-8 border-green-300 bg-white text-green-800 hover:bg-green-50 font-black text-xs gap-1.5 mt-1 cursor-pointer w-full shadow-xs"
                    >
                      <svg className="h-3.5 w-3.5 fill-green-600" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                      </svg>
                      Send Reminder Message
                    </Button>
                  </div>
                )}

                {/* Redirect Buttons */}
                <div className="flex gap-2 pt-4 border-t mt-4">
                  <Button
                    onClick={() => handleOpenCustomerProfile(viewWarranty.customer)}
                    className="flex-1 text-xs font-bold bg-slate-700 hover:bg-slate-800 text-white h-9 cursor-pointer shadow-xs gap-1.5"
                  >
                    <User className="h-3.5 w-3.5" />
                    Customer Profile
                  </Button>
                  <Button
                    onClick={() => handleConvertToAMC(viewWarranty)}
                    className="flex-1 text-xs font-bold bg-primary hover:bg-primary/95 text-primary-foreground h-9 cursor-pointer shadow-xs gap-1.5"
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Convert to AMC
                  </Button>
                </div>

              </div>

            </div>
          </DialogContent>
        </Dialog>
      )}

    </AppShell>
  );
}
