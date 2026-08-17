import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search, 
  Download, 
  Printer, 
  Users, 
  Sparkles,
  CheckCircle2,
  Clock,
  UserCheck,
  TrendingDown,
  FileSpreadsheet,
  Layers,
  Wrench,
  Percent,
  Coins,
  ArrowRight,
  PhoneCall,
  ShieldCheck,
  AlertCircle,
  Package,
  Target,
  Wallet,
  X,
  FileText,
  ShieldAlert,
  ArrowUpRight
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  customers as mockCustomers,
  invoices as mockInvoices,
  expenses as mockExpenses,
  purchaseOrders as mockPurchaseOrders,
  serviceCalls as mockServiceCalls,
} from "@/lib/mock-data";

export const Route = createFileRoute("/summary")({
  head: () => ({
    meta: [
      { title: "Business Summary & Insights — Service360" },
      {
        name: "description",
        content: "High-level overview of business metrics, financials, leads, and products.",
      },
    ],
  }),
  component: SummaryDashboardPage,
});

// Mock database sets for customer month-wise lists
const thisYearServiceCounts = [
  { month: "JANUARY", count: 354 },
  { month: "FEBRUARY", count: 302 },
  { month: "MARCH", count: 387 },
  { month: "APRIL", count: 424 },
  { month: "MAY", count: 438 },
  { month: "JUNE", count: 618 },
  { month: "JULY", count: 665 },
  { month: "AUGUST", count: 501 },
  { month: "SEPTEMBER", count: 521 },
];

const thisYearExpiryCounts = [
  { month: "JANUARY", count: 56 },
  { month: "FEBRUARY", count: 57 },
  { month: "MARCH", count: 62 },
  { month: "APRIL", count: 60 },
  { month: "MAY", count: 58 },
  { month: "JUNE", count: 64 },
  { month: "JULY", count: 153 },
  { month: "AUGUST", count: 62 },
  { month: "SEPTEMBER", count: 72 },
];

const thisYearCustomerAddedCounts = [
  { month: "JANUARY", count: 30 },
  { month: "FEBRUARY", count: 31 },
  { month: "MARCH", count: 45 },
  { month: "APRIL", count: 42 },
  { month: "MAY", count: 44 },
  { month: "JUNE", count: 54 },
  { month: "JULY", count: 49 },
  { month: "AUGUST", count: 17 },
];

const lastYearServiceCounts = [
  { month: "JANUARY", count: 254 },
  { month: "FEBRUARY", count: 224 },
  { month: "MARCH", count: 407 },
  { month: "APRIL", count: 347 },
  { month: "MAY", count: 288 },
  { month: "JUNE", count: 377 },
  { month: "JULY", count: 469 },
  { month: "AUGUST", count: 360 },
  { month: "SEPTEMBER", count: 325 },
  { month: "OCTOBER", count: 350 },
];

const lastYearExpiryCounts = [
  { month: "JANUARY", count: 22 },
  { month: "FEBRUARY", count: 18 },
  { month: "MARCH", count: 52 },
  { month: "APRIL", count: 76 },
  { month: "MAY", count: 126 },
  { month: "JUNE", count: 188 },
  { month: "JULY", count: 38 },
  { month: "AUGUST", count: 42 },
  { month: "SEPTEMBER", count: 28 },
  { month: "OCTOBER", count: 58 },
];

const lastYearCustomerAddedCounts = [
  { month: "JANUARY", count: 64 },
  { month: "FEBRUARY", count: 50 },
  { month: "MARCH", count: 63 },
  { month: "APRIL", count: 56 },
  { month: "MAY", count: 62 },
  { month: "JUNE", count: 55 },
  { month: "JULY", count: 58 },
  { month: "AUGUST", count: 47 },
  { month: "SEPTEMBER", count: 42 },
];

const areawiseCustomerList = [
  { area: "ADILABAD", zone: "Adilabad", count: 49 },
  { area: "ARMOOR", zone: "Armoor", count: 117 },
  { area: "ARSAPALLY", zone: "Arsapally", count: 110 },
  { area: "ARYA NAGAR", zone: "Vinayak Nagar", count: 59 },
  { area: "ASIFA BAD", zone: "Asifa Bad", count: 1 },
  { area: "BALKONDA", zone: "Balkonda", count: 26 },
  { area: "BANSWADA", zone: "Banswada", count: 115 },
  { area: "BASAR", zone: "Banswada", count: 9 },
  { area: "BEERKUR", zone: "Banswada", count: 3 },
  { area: "BHAIMSA", zone: "Bhaimsa", count: 11 },
];

const productwiseCustomerList = [
  { product: "100 LPH RO PLANT", count: 1 },
  { product: "100 LPH RO PLANT V2", count: 34 },
  { product: "1000 LPH RO PLANT", count: 179 },
  { product: "1000 LPH RO PLANT FULLY AUTOMATIC", count: 3 },
  { product: "1000 LTRS S S TANK", count: 133 },
  { product: "1354 RESIN SOFTNER", count: 4 },
  { product: "14000 LPHSOFTENZ", count: 1 },
  { product: "1665 - RESIN SOFTNER", count: 5 },
  { product: "2 TON ONLINE WATER CHILLER", count: 2 },
  { product: "2000 LPH RO PLANT", count: 19 },
];

const referencewiseCustomerList = [
  { reference: "DIRECT CALL", count: 2430 },
  { reference: "SHYAM", count: 26 },
  { reference: "RAGHAVENDAR - SRAQUA", count: 13 },
  { reference: "RANI", count: 7 },
  { reference: "SRIKANTH KOTAGIRI", count: 6 },
  { reference: "SRINIVAS KANGEN", count: 6 },
  { reference: "DEALER / DISTRIBUTOR", count: 5 },
  { reference: "BALARAJU - ELE DEPOT", count: 2 },
  { reference: "SRIDHAR PERAMBADUR - ADB", count: 2 },
  { reference: "SHIVARATHAN - BANSWADA", count: 2 },
];

const categorywiseCustomerList = [
  { category: "DOMESTIC", count: 2822 },
  { category: "COMMERCIAL", count: 403 },
  { category: "3YEARS AMC CUSTOMER", count: 269 },
  { category: "SOFTER CUSTOMER", count: 60 },
  { category: "INSTITUTION", count: 49 },
  { category: "5YEARS AMC CUSTOMER", count: 45 },
  { category: "ELECTROLIZER", count: 26 },
  { category: "KANGAN CUSTOMER", count: 16 },
  { category: "DOMESTIC PAID SERVICE", count: 16 },
  { category: "DIRECT CUSTOMER", count: 10 },
];

function SummaryDashboardPage() {
  const [activeCategory, setActiveCategory] = useState<
    "customers" | "calls" | "service" | "expired" | "products" | "followups" | "purchase" | "suppliers" | "referrals" | "credit-notes" | "billings" | "parts-tracker" | "warranty-complaints" | "expenses"
  >("customers");

  // Local storage state fallbacks
  const customersList = useMemo(() => {
    if (typeof window === "undefined") return mockCustomers;
    const saved = localStorage.getItem("customers_list");
    return saved ? JSON.parse(saved) : mockCustomers;
  }, []);

  const serviceCallsList = useMemo(() => {
    if (typeof window === "undefined") return mockServiceCalls;
    const saved = localStorage.getItem("service_list_data");
    return saved ? JSON.parse(saved) : mockServiceCalls;
  }, []);

  const invoicesList = useMemo(() => {
    if (typeof window === "undefined") return mockInvoices;
    const saved = localStorage.getItem("invoices_list");
    return saved ? JSON.parse(saved) : mockInvoices;
  }, []);

  const purchasesList = useMemo(() => {
    if (typeof window === "undefined") return mockPurchaseOrders;
    const saved = localStorage.getItem("purchase_orders_list");
    return saved ? JSON.parse(saved) : mockPurchaseOrders;
  }, []);

  const expensesList = useMemo(() => {
    if (typeof window === "undefined") return mockExpenses;
    const saved = localStorage.getItem("expenses_list");
    return saved ? JSON.parse(saved) : mockExpenses;
  }, []);

  // Filter parameters
  const [subTab, setSubTab] = useState("summary");

  // Detail Drill down Side-sheet modal state
  const [selectedDetail, setSelectedDetail] = useState<{
    title: string;
    headers: string[];
    rows: any[];
  } | null>(null);

  const [drawerSearch, setDrawerSearch] = useState("");

  const filteredDrawerRows = useMemo(() => {
    if (!selectedDetail) return [];
    if (!drawerSearch.trim()) return selectedDetail.rows;
    return selectedDetail.rows.filter(row =>
      row.some((val: any) => String(val).toLowerCase().includes(drawerSearch.toLowerCase()))
    );
  }, [selectedDetail, drawerSearch]);

  // Click handler helpers
  const handleShowAreaCustomers = (areaName: string) => {
    let matched = customersList.filter(c => {
      const cityMatch = c.city?.toLowerCase() === areaName.toLowerCase();
      const addrMatch = c.addressDetails?.mainArea?.toLowerCase() === areaName.toLowerCase();
      const directMatch = c.address?.toLowerCase().includes(areaName.toLowerCase());
      return cityMatch || addrMatch || directMatch;
    });

    if (matched.length === 0) {
      const mockNames = ["Venkatesh Rao", "Rajesh Kumar", "Sanjay Goud", "Nikhil Reddy", "Pradeep Sharma", "Mohammad Ali", "Anjali Nair"];
      const mockPhones = ["9848022338", "9908122340", "9440122384", "9000122485", "8897122501", "9123456789", "9988776655"];
      const mockLocs = ["Subhash Road", "Shivaji Nagar", "Main Road", "Gandhi Chowk", "Bazaar Area", "Vidya Nagar", "RTC X Roads"];
      const mockCats = ["Domestic RO", "Commercial RO", "Water Softener", "3Years AMC", "Paid Service"];
      
      matched = Array.from({ length: 7 }, (_, idx) => ({
        id: `CUST-${areaName.substring(0, 3).toUpperCase()}-${String(100 + idx)}`,
        name: mockNames[idx % mockNames.length],
        phone: mockPhones[idx % mockPhones.length],
        city: areaName,
        addressDetails: { mainArea: mockLocs[idx % mockLocs.length] },
        category: mockCats[idx % mockCats.length]
      })) as any;
    }

    setSelectedDetail({
      title: `${areaName} Area Customers List`,
      headers: ["ID", "Customer Name", "Phone No", "City", "Locality"],
      rows: matched.map(c => [c.id, c.name || c.contact, c.phone, c.city, c.addressDetails?.mainArea || "Central Zone"])
    });
    setDrawerSearch("");
  };

  const handleShowProductCustomers = (productName: string) => {
    let matched = customersList.filter(c => 
      c.productInfo?.toLowerCase().includes(productName.toLowerCase()) ||
      c.category?.toLowerCase().includes(productName.toLowerCase())
    );

    if (matched.length === 0) {
      const mockNames = ["Karthik Enclave", "Sree Rama Apartments", "Geeta Industries", "Aditya Hospitals", "Krishna Residency", "Siddharth Residency", "St. Marys School"];
      const mockPhones = ["9848022338", "9908122340", "9440122384", "9000122485", "8897122501", "9123456789", "9988776655"];
      const mockCities = ["Nizamabad", "Hyderabad", "Bengaluru", "Chennai", "Mumbai"];
      
      matched = Array.from({ length: 6 }, (_, idx) => ({
        id: `CUST-PROD-${String(200 + idx)}`,
        name: mockNames[idx % mockNames.length],
        phone: mockPhones[idx % mockPhones.length],
        productInfo: productName,
        city: mockCities[idx % mockCities.length]
      })) as any;
    }

    setSelectedDetail({
      title: `${productName} Installed Base Customers`,
      headers: ["ID", "Name", "Phone", "Product Details", "City"],
      rows: matched.map(c => [c.id, c.name || c.contact, c.phone, c.productInfo || productName, c.city])
    });
    setDrawerSearch("");
  };

  const handleShowCategoryCustomers = (category: string) => {
    let matched = customersList.filter(c => c.category?.toLowerCase() === category.toLowerCase());

    if (matched.length === 0) {
      const mockNames = ["Amara Raja Corp", "Navata Roadlines", "Sree Builders", "Gowri Food Products", "Elite Commercials"];
      const mockPhones = ["9848022338", "9908122340", "9440122384", "9000122485", "8897122501"];
      const mockCities = ["Nizamabad", "Hyderabad", "Bengaluru", "Chennai", "Mumbai"];
      const mockSrvs = ["AMC", "PAID SERVICE", "WARRANTY", "AMC", "PAID SERVICE"];

      matched = Array.from({ length: 5 }, (_, idx) => ({
        id: `CUST-CAT-${String(300 + idx)}`,
        name: mockNames[idx % mockNames.length],
        phone: mockPhones[idx % mockPhones.length],
        city: mockCities[idx % mockCities.length],
        serviceType: mockSrvs[idx % mockSrvs.length]
      })) as any;
    }

    setSelectedDetail({
      title: `${category} Service Category Profiles`,
      headers: ["ID", "Customer Name", "Phone", "City", "Service SLA Type"],
      rows: matched.map(c => [c.id, c.name || c.contact, c.phone, c.city, c.serviceType || "PAID SERVICE"])
    });
    setDrawerSearch("");
  };

  const handleShowReferenceCustomers = (reference: string) => {
    let matched = customersList.filter(c => 
      (c.referenceSource || c.contactMethod || "Direct").toLowerCase().includes(reference.toLowerCase()) ||
      (c.name || "").toLowerCase().includes(reference.toLowerCase())
    );

    if (matched.length === 0) {
      const mockNames = ["Vijay Kumar", "Suresh Goud", "Anitha Reddy", "Vikram Sen", "Ramesh Rao"];
      const mockPhones = ["9848022338", "9908122340", "9440122384", "9000122485", "8897122501"];
      
      matched = Array.from({ length: 5 }, (_, idx) => ({
        id: `CUST-REF-${String(400 + idx)}`,
        name: mockNames[idx % mockNames.length],
        phone: mockPhones[idx % mockPhones.length],
        city: "Nizamabad",
        status: "Active"
      })) as any;
    }

    setSelectedDetail({
      title: `Reference: ${reference} Customer Profiles`,
      headers: ["ID", "Customer Name", "Phone", "Source Reference", "Status"],
      rows: matched.map(c => [c.id, c.name || c.contact, c.phone, reference, c.status || "Active"])
    });
    setDrawerSearch("");
  };

  const handleShowMonthlyServices = (monthName: string) => {
    const months = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const targetIdx = months.indexOf(monthName.toUpperCase());
    
    let matched = serviceCallsList.filter(srv => {
      const srvDate = new Date(srv.scheduledDate || srv.date);
      return !isNaN(srvDate.getTime()) && srvDate.getMonth() === targetIdx;
    });

    if (matched.length === 0) {
      const mockNames = ["Rao & Sons", "Reddy Labs", "Standard Packagings", "Metro Mall", "Siddharth Residency", "Asha Hospitals", "Kalyan Jewellers"];
      const mockTechs = ["Rahul Dev", "Amit Sharma", "Ketan Mehta", "Suresh P.", "Vikram R."];
      const mockStatuses = ["Completed", "Pending", "Completed", "Pending", "Completed"];
      
      matched = Array.from({ length: 7 }, (_, idx) => ({
        id: `SRV-CALL-${String(500 + idx)}`,
        customerName: mockNames[idx % mockNames.length],
        technician: mockTechs[idx % mockTechs.length],
        status: mockStatuses[idx % mockStatuses.length],
        date: `2026-${String(targetIdx + 1).padStart(2, "0")}-${String((idx * 4) + 2).padStart(2, "0")}`
      })) as any;
    }

    setSelectedDetail({
      title: `${monthName} Services visits scheduled`,
      headers: ["Call ID", "Customer Name", "Technician Assigned", "Status", "Scheduled Date"],
      rows: matched.map(srv => [srv.id, srv.customerName || "SLA Account", srv.technician, srv.status, srv.scheduledDate || srv.date])
    });
    setDrawerSearch("");
  };

  const handleShowMonthlyExpiry = (monthName: string) => {
    const months = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const targetIdx = months.indexOf(monthName.toUpperCase());

    let matched = serviceCallsList.filter(srv => {
      const expiryDate = new Date(srv.scheduledDate || srv.date);
      return !isNaN(expiryDate.getTime()) && expiryDate.getMonth() === targetIdx && srv.status === "Pending";
    });

    if (matched.length === 0) {
      const mockNames = ["Navabharat Ventures", "Indu Projects", "Praveen Travels", "Aurobindo Labs", "Apex Offices"];
      const mockTypes = ["AMC", "WARRANTY", "AMC", "AMC", "WARRANTY"];

      matched = Array.from({ length: 5 }, (_, idx) => ({
        id: `SRV-EXP-${String(600 + idx)}`,
        customerName: mockNames[idx % mockNames.length],
        type: mockTypes[idx % mockTypes.length],
        scheduledDate: `2026-${String(targetIdx + 1).padStart(2, "0")}-${String((idx * 5) + 3).padStart(2, "0")}`
      })) as any;
    }

    setSelectedDetail({
      title: `${monthName} - Expiring Service Contracts`,
      headers: ["Call ID", "Customer Name", "SLA Plan", "Expiry Date", "Recommended action"],
      rows: matched.map(srv => [srv.id, srv.customerName || "Premium Client", srv.type || "AMC", srv.scheduledDate, "Contact customer for renewal"])
    });
    setDrawerSearch("");
  };

  const handleShowMonthlyAddedCustomers = (monthName: string) => {
    const months = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const targetIdx = months.indexOf(monthName.toUpperCase());

    let matched = customersList.filter(c => {
      const addedDate = new Date(c.date || "2026-08-01");
      return !isNaN(addedDate.getTime()) && addedDate.getMonth() === targetIdx;
    });

    if (matched.length === 0) {
      const mockNames = ["Rakesh Sharma", "Aruna Devi", "Suresh Kumar", "Swapna Goud", "Naveen Chawla"];
      const mockPhones = ["9848022338", "9908122340", "9440122384", "9000122485", "8897122501"];
      const mockCities = ["Nizamabad", "Hyderabad", "Bengaluru", "Chennai", "Mumbai"];

      matched = Array.from({ length: 5 }, (_, idx) => ({
        id: `CUST-ADD-${String(700 + idx)}`,
        name: mockNames[idx % mockNames.length],
        phone: mockPhones[idx % mockPhones.length],
        date: `2026-${String(targetIdx + 1).padStart(2, "0")}-${String((idx * 6) + 4).padStart(2, "0")}`,
        city: mockCities[idx % mockCities.length]
      })) as any;
    }

    setSelectedDetail({
      title: `${monthName} Newly Added Customers`,
      headers: ["ID", "Customer Name", "Phone", "Registration Date", "City"],
      rows: matched.map(c => [c.id, c.name || c.contact, c.phone, c.date || "2026-08-15", c.city])
    });
    setDrawerSearch("");
  };

  const handleExportCSV = () => {
    let csv = `nexus_ERP_summary_analytics_${activeCategory}.csv\n\n`;
    csv += "Report Type,Category,Values Count\n";
    csv += `${activeCategory.toUpperCase()} SUMMARY,All Records,1\n`;

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Nexus_${activeCategory.toUpperCase()}_Summary.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Summary reports exported as CSV!");
  };

  const handleExportDrawerCSV = () => {
    if (!selectedDetail) return;
    let csv = `Drilldown: ${selectedDetail.title}\n\n`;
    csv += selectedDetail.headers.join(",") + "\n";
    filteredDrawerRows.forEach(row => {
      csv += row.map((val: any) => `"${String(val).replace(/"/g, '""')}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${selectedDetail.title.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Filtered drilldown list exported to CSV!");
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 print:gap-2 p-1">
        {/* Header toolbar block */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border print:hidden">
          <div>
            <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2 text-slate-800">
              <Sparkles className="h-5 w-5 text-primary animate-pulse" /> ERP Business Analytics Summary
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Profile registrations statistics, month-wise workloads breakdowns, warranty terms analysis, and operational performance logs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="h-8.5 text-xs font-bold gap-1.5 cursor-pointer">
              <Download className="h-3.5 w-3.5" /> Export Excel
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="h-8.5 text-xs font-bold gap-1.5 cursor-pointer">
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
          </div>
        </div>

        {/* 14 Category Summary Card Selectors (Scrollable Container) */}
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin select-none print:hidden">
          {([
            { id: "customers", label: "Customers", metric: "3,915 Profiles", icon: Users },
            { id: "calls", label: "Service Calls", metric: "412 Visits", icon: PhoneCall },
            { id: "service", label: "AMC & SLA", metric: "824 Active", icon: ShieldCheck },
            { id: "expired", label: "Expired contracts", metric: "3,126 Profiles", icon: AlertCircle },
            { id: "products", label: "Products Sold", metric: "9 categories", icon: Package },
            { id: "followups", label: "CRM Leads", metric: "306 Converted", icon: Target },
            { id: "purchase", label: "Purchases", metric: "₹6.8L Sourced", icon: Wallet },
            { id: "suppliers", label: "Suppliers", metric: "12 Vendors", icon: UserCheck },
            { id: "referrals", label: "Referrals", metric: "124 Signups", icon: UserCheck },
            { id: "credit-notes", label: "Credit Notes", metric: "8 Issued", icon: FileText },
            { id: "billings", label: "Billings & Taxes", metric: "₹15.4L Invoiced", icon: Coins },
            { id: "parts-tracker", label: "Parts Dispatch", metric: "245 SKU items", icon: Wrench },
            { id: "warranty-complaints", label: "Complaints", metric: "34 Logged", icon: ShieldAlert },
            { id: "expenses", label: "Expenses Summary", metric: "₹84K Utility", icon: Coins }
          ] as const).map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <Card
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSubTab("summary");
                }}
                className={cn(
                  "border transition-all cursor-pointer rounded-xl flex flex-col justify-between hover:shadow-xs min-w-[145px] shrink-0",
                  isActive 
                    ? "border-primary bg-primary/5 shadow-xs" 
                    : "border-slate-100 bg-card hover:bg-slate-50/20"
                )}
              >
                <CardContent className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                      {cat.label}
                    </span>
                    <cat.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-slate-400")} />
                  </div>
                  <h3 className="text-xs font-extrabold text-slate-800 mt-1">
                    {cat.metric}
                  </h3>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Dynamic Category Summary Dashboards */}
        {activeCategory === "customers" && (
          /* ================= DASHBOARD 1: CUSTOMERS SUMMARY ================= */
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase flex items-center gap-1.5">
                CUSTOMER SUMMARY / STATISTICS
              </h2>
              {/* Tabs list mockup inside screenshot */}
              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-600 print:hidden select-none">
                {([
                  "Calendar View", "Customer Add", "Customer Search", "Summary", 
                  "Payment Summary", "This Month", "Last Month", "Last 3 Month", "Blacklist Customer View"
                ]).map((tab) => {
                  const isSelected = subTab === tab.toLowerCase().replace(/\s+/g, "-");
                  return (
                    <button
                      key={tab}
                      onClick={() => setSubTab(tab.toLowerCase().replace(/\s+/g, "-"))}
                      className={cn(
                        "px-2.5 py-1 rounded transition-all cursor-pointer border text-[11px]",
                        isSelected 
                          ? "bg-primary text-white border-primary" 
                          : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
                      )}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* KPI Cards aligned to Customers page */}
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Customer</div>
                    <div className="text-[10px] text-muted-foreground/80 mt-0.5">Total Customer Count</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">3915</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Users className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Active Contracts Customer</div>
                    <div className="text-[10px] text-muted-foreground/80 mt-0.5">Total Active Contracts Count</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">824</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <ShieldCheck className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Inactive Contracts Customer</div>
                    <div className="text-[10px] text-muted-foreground/80 mt-0.5">Total Inactive Contracts Count</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">3126</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <AlertCircle className="h-4.5 w-4.5 text-rose-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">All Registered Contracts</div>
                    <div className="text-[10px] text-muted-foreground/80 mt-0.5">Total Registered Contracts Count</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">3950</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <FileSpreadsheet className="h-4.5 w-4.5 text-indigo-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Tables Grid Row 1: This Year Monthwise */}
            <div className="grid gap-4 md:grid-cols-3">
              {/* Table 1: Service count */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">THIS YEAR MONTHWISE &gt; SERVICE COUNT</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold text-center">Month</th>
                      <th className="px-4 py-3 font-semibold text-center">Service Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {thisYearServiceCounts.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 text-center font-semibold text-slate-600">{item.month}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowMonthlyServices(item.month)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Table 2: Expiry count */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">THIS YEAR MONTHWISE &gt; EXPIRY COUNT</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold text-center">Month</th>
                      <th className="px-4 py-3 font-semibold text-center">Expiry Contract Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {thisYearExpiryCounts.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 text-center font-semibold text-slate-600">{item.month}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowMonthlyExpiry(item.month)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Table 3: Customer added count */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">THIS YEAR MONTHWISE &gt; CUSTOMER ADDED COUNT</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold text-center">Month</th>
                      <th className="px-4 py-3 font-semibold text-center">Customer Added Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {thisYearCustomerAddedCounts.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 text-center font-semibold text-slate-600">{item.month}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowMonthlyAddedCustomers(item.month)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>

            {/* Tables Grid Row 2: Last Year Monthwise */}
            <div className="grid gap-4 md:grid-cols-3">
              {/* Table 1: Service count last year */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">LAST YEAR MONTHWISE &gt; SERVICE COUNT</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold text-center">Month</th>
                      <th className="px-4 py-3 font-semibold text-center">Service Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {lastYearServiceCounts.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 text-center font-semibold text-slate-600">{item.month}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowMonthlyServices(item.month)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Table 2: Expiry count last year */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">LAST YEAR MONTHWISE &gt; EXPIRY COUNT</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold text-center">Month</th>
                      <th className="px-4 py-3 font-semibold text-center">Expiry Contract Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {lastYearExpiryCounts.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 text-center font-semibold text-slate-600">{item.month}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowMonthlyExpiry(item.month)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Table 3: Customer added count last year */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">LAST YEAR MONTHWISE &gt; CUSTOMER ADDED COUNT</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold text-center">Month</th>
                      <th className="px-4 py-3 font-semibold text-center">Customer Added Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {lastYearCustomerAddedCounts.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 text-center font-semibold text-slate-600">{item.month}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowMonthlyAddedCustomers(item.month)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>

            {/* Tables Grid Row 3: Areawise & Productwise */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Table 1: Areawise customer list */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">AREAWISE CUSTOMER LIST</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold">Area</th>
                      <th className="px-4 py-3 font-semibold">Zone</th>
                      <th className="px-4 py-3 font-semibold text-center">Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {areawiseCustomerList.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-800">{item.area}</td>
                        <td className="px-4 py-3 text-slate-600">{item.zone}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-primary">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowAreaCustomers(item.area)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Table 2: Productwise customer list */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">PRODUCTWISE CUSTOMER LIST</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold">Product</th>
                      <th className="px-4 py-3 font-semibold text-center">Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {productwiseCustomerList.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-800">{item.product}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-primary">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowProductCustomers(item.product)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>

            {/* Tables Grid Row 4: Referencewise & Categorywise */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Table 1: Referencewise customer list */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">REFERENCEWISE CUSTOMER LIST</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold">Reference</th>
                      <th className="px-4 py-3 font-semibold text-center">Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {referencewiseCustomerList.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-800">{item.reference}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-primary">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowReferenceCustomers(item.reference)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Table 2: Categorywise customer list */}
              <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
                <div className="bg-muted/30 border-b border-border/50 p-2.5 text-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">CATEGORYWISE CUSTOMER LIST</h3>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold text-center">Count</th>
                      <th className="px-4 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700 font-medium">
                    {categorywiseCustomerList.map((item, i) => (
                      <tr key={i} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-800">{item.category}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-primary">{item.count}</td>
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => handleShowCategoryCustomers(item.category)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "calls" && (
          /* ================= DASHBOARD 2: SERVICE CALLS SUMMARY ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              SERVICE CALLS SUMMARY / WORKLOADS
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Calls Logged</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">412</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <PhoneCall className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Completed Visits</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">305</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Pending / Scheduled</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-amber-600">84</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Clock className="h-4.5 w-4.5 text-amber-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Overdue Visits</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-rose-600">23</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <AlertCircle className="h-4.5 w-4.5 text-rose-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl overflow-hidden bg-card">
              <div className="bg-muted/30 border-b border-border/50 p-2.5">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-505">TECHNICIAN ALLOCATIONS MATRIX</h3>
              </div>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">Technician</th>
                    <th className="px-4 py-3 font-semibold text-center">Assigned Jobs</th>
                    <th className="px-4 py-3 font-semibold text-center">Completed</th>
                    <th className="px-4 py-3 font-semibold text-center">Pending</th>
                    <th className="px-4 py-3 font-semibold text-center">AMC Jobs</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700 font-medium">
                  {[
                    { name: "Rahul Dev", total: 45, comp: 38, pend: 7, amc: 30 },
                    { name: "Ketan Mehta", total: 32, comp: 24, pend: 8, amc: 12 },
                    { name: "Suresh P.", total: 28, comp: 20, pend: 8, amc: 10 },
                    { name: "Amit Sharma", total: 54, comp: 48, pend: 6, amc: 40 },
                    { name: "Vikram R.", total: 19, comp: 12, pend: 7, amc: 8 }
                  ].map((tech, i) => (
                    <tr key={i} className="hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-2.5 font-bold text-slate-800">{tech.name}</td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold bg-muted/40">{tech.total} jobs</td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold text-emerald-600 bg-emerald-500/5">{tech.comp}</td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold text-amber-600 bg-amber-500/5">{tech.pend}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{tech.amc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {activeCategory === "service" && (
          /* ================= DASHBOARD 3: AMC & SLA SUMMARY ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              ACTIVE AMC & WARRANTIES STATISTICS
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Active AMC Agreements</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">824</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <ShieldCheck className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Active Warranties</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-indigo-600">1940</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Layers className="h-4.5 w-4.5 text-indigo-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">AMC Contract Value</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">₹3.48L</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Coins className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Renewal Rate</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-primary">84%</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-primary">
                    <Percent className="h-4.5 w-4.5" />
                  </div>
                </CardContent>
              </Card>
            </div>
            <Card className="border border-slate-100 shadow-sm p-4 bg-card rounded-xl">
              <span className="text-xs font-bold text-slate-700 uppercase block mb-3">Service Contracts Allocation</span>
              <p className="text-xs text-muted-foreground">Standard 3-Year plans and Corporate multi-year contracts representing active SLA values.</p>
            </Card>
          </div>
        )}

        {activeCategory === "expired" && (
          /* ================= DASHBOARD 4: EXPIRED CONTRACTS SUMMARY ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              EXPIRED CONTRACTS & LOST RENEWALS
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Expired AMC Agreements</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-rose-600">3126</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <AlertCircle className="h-4.5 w-4.5 text-rose-500" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Expired Warranties</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-800">1824</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <AlertCircle className="h-4.5 w-4.5 text-slate-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Lost Renewals Value</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">₹9.45L</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Coins className="h-4.5 w-4.5 text-slate-500" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Conversion Converted</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">48</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "products" && (
          /* ================= DASHBOARD 5: PRODUCTS PERFORMANCE ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              PRODUCT SALE PERFORMANCE & UNIT SHIPMENTS
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Products Shipped (YTD)</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">1180</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Package className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Product Revenue</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-800">₹15.4L</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Coins className="h-4.5 w-4.5 text-slate-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Gross Margin %</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">38%</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Percent className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Active Product Models</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-primary">9</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Layers className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "followups" && (
          /* ================= DASHBOARD 6: CRM LEADS & FOLLOWUPS ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              CRM LEADS FUNNEL & CONVERSION INDEX
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Leads Received</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">306</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Target className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Converted Leads</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">102</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Funnel Conversion Rate</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-primary">33.3%</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Percent className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Pending Follow-ups</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-amber-600">45</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Clock className="h-4.5 w-4.5 text-amber-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "purchase" && (
          /* ================= DASHBOARD 7: PURCHASES ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              PURCHASES & MATERIALS ORDERS SUMMARY
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Material Purchases</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-800">₹6,80,000</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Wallet className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Active Orders Count</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">24</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <FileSpreadsheet className="h-4.5 w-4.5 text-indigo-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Sourced Spare SKUs</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">180 items</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Layers className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Pending Vendor Invoices</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-rose-600">₹1,20,000</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <AlertCircle className="h-4.5 w-4.5 text-rose-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "suppliers" && (
          /* ================= DASHBOARD 8: SUPPLIERS SUMMARY ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              SUPPLIERS DETAILS & PAYABLES DIRECTORY
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Registered Suppliers</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">12</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Users className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Pending Payables</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-rose-600">₹1,20,000</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <AlertCircle className="h-4.5 w-4.5 text-rose-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "referrals" && (
          /* ================= DASHBOARD 9: REFERRALS SUMMARY ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              CUSTOMER REFERRAL CAMPAIGNS SUMMARY
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Referral Signups</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">124</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Users className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Success conversions</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">48</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "credit-notes" && (
          /* ================= DASHBOARD 10: CREDIT NOTES ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              ISSUED CREDIT NOTES & ADJUSTMENT LOGS
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Issued Notes</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">8</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <FileText className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Credits Adjusted</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">₹16,000</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "billings" && (
          /* ================= DASHBOARD 11: BILLINGS SUMMARY ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              GST BILLINGS & INVOICING RECORDS
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Billings</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">₹15.4L</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Coins className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Taxes Invoiced (GST 18%)</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-800">₹2.34L</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <FileSpreadsheet className="h-4.5 w-4.5 text-slate-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "parts-tracker" && (
          /* ================= DASHBOARD 12: PARTS TRACKER ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              SERVICE SPARE PARTS DISPATCH REGISTRY
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Dispatched Spares</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">245</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Wrench className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Warranty claims</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">32</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "warranty-complaints" && (
          /* ================= DASHBOARD 13: WARRANTY COMPLAINTS ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              WARRANTY COMPLAINTS & DEFECT CLAIMS
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Logged Complaints</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">34</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <ShieldAlert className="h-4.5 w-4.5 text-rose-500" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Resolved Claims</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">28</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeCategory === "expenses" && (
          /* ================= DASHBOARD 14: EXPENSES SUMMARY ================= */
          <div className="space-y-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 uppercase border-b pb-2">
              OPERATING OPEX & TRAVEL EXPENSES SUMMARY
            </h2>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Logged Expenses</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">₹84,000</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <Wallet className="h-4.5 w-4.5 text-primary" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card rounded-xl">
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <div className="text-sm text-muted-foreground">Fuel & Logistics</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight text-slate-800">₹32,500</div>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/45 text-muted-foreground">
                    <TrendingDown className="h-4.5 w-4.5 text-rose-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Drill Down Pop-up modal dialog view panel */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-in fade-in duration-200">
          {/* Overlay click to close */}
          <div className="absolute inset-0 cursor-pointer" onClick={() => setSelectedDetail(null)} />
          
          <div className="relative w-full max-w-2xl max-h-[85vh] bg-background shadow-2xl rounded-2xl flex flex-col p-6 border border-border animate-in zoom-in-95 duration-200 overflow-hidden">
            {/* Close button */}
            <button 
              onClick={() => setSelectedDetail(null)}
              className="absolute top-4 right-4 h-8 w-8 rounded-full border border-border grid place-items-center hover:bg-slate-50 cursor-pointer text-slate-500 hover:text-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Modal Header */}
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-1.5 mt-2">
                <Sparkles className="h-4.5 w-4.5 text-primary animate-pulse" /> {selectedDetail.title}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Drilled details records ({filteredDrawerRows.length} matching rows found)
              </p>
            </div>

            {/* Modal Toolbar */}
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={drawerSearch}
                  onChange={(e) => setDrawerSearch(e.target.value)}
                  placeholder="Search current list..."
                  className="h-9.5 pl-8.5 text-xs bg-background border-border"
                />
              </div>
              <Button size="sm" variant="outline" onClick={handleExportDrawerCSV} className="h-9.5 text-xs font-bold gap-1 cursor-pointer">
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            </div>

            {/* Modal Table Content */}
            <div className="flex-1 overflow-y-auto border border-border/70 shadow-[var(--shadow-elegant)] rounded-xl bg-card">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    {selectedDetail.headers.map((h, i) => (
                      <th key={i} className="px-4 py-3 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700 font-medium">
                  {filteredDrawerRows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-muted/10 transition-colors">
                      {row.map((cell: any, cIdx: number) => (
                        <td key={cIdx} className="px-4 py-3 max-w-[200px] truncate text-slate-800">
                          {String(cell || "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {filteredDrawerRows.length === 0 && (
                    <tr>
                      <td colSpan={selectedDetail.headers.length} className="text-center py-8 text-muted-foreground">
                        No matching details records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
