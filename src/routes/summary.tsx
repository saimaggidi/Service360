import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  TrendingUp, 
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
  Users2,
  Percent,
  Coins,
  ShieldAlert,
  ArrowRight
} from "lucide-react";
import { toast } from "sonner";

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

// Mock Database datasets for all sectors
const initialInvoices = [
  { id: "INV-9901", date: "2026-08-02", customer: "Nexus Retail Ltd", amount: 145000, branch: "Hyderabad", category: "HVAC", product: "Cooler XL" },
  { id: "INV-9902", date: "2026-08-02", customer: "Green Valley Apts", amount: 28500, branch: "Hyderabad", category: "Water Purifiers", product: "RO-Pure Pro" },
  { id: "INV-9903", date: "2026-08-01", customer: "Sunrise Hospital", amount: 480000, branch: "Chennai", category: "UPS", product: "UPS Heavy duty" },
  { id: "INV-9904", date: "2026-07-28", customer: "Blue Star Hotels", amount: 320000, branch: "Mumbai", category: "HVAC", product: "VRF Unit" },
  { id: "INV-9905", date: "2026-07-25", customer: "Metro Builders", amount: 125000, branch: "Bengaluru", category: "Solar", product: "Panel Mono 400W" },
  { id: "INV-9906", date: "2026-07-20", customer: "Airtel Offices", amount: 89000, branch: "Bengaluru", category: "CCTV", product: "IP Camera 4K" },
  { id: "INV-9907", date: "2026-07-15", customer: "Apex Commercial Corp", amount: 62000, branch: "Nizamabad", category: "Water Purifiers", product: "Kent Spares" },
  { id: "INV-9908", date: "2026-06-15", customer: "Kolkata Hub", amount: 550000, branch: "Hyderabad", category: "Solar", product: "Inverter 5kW" },
  { id: "INV-9909", date: "2026-05-10", customer: "GMR Aerospace", amount: 980000, branch: "Hyderabad", category: "HVAC", product: "Chiller Central" },
];

const initialPurchases = [
  { id: "PO-3301", date: "2026-08-02", supplier: "Kent Water Spares", amount: 45000, branch: "Hyderabad", category: "Water Purifiers", product: "RO-Pure Pro" },
  { id: "PO-3302", date: "2026-08-01", supplier: "ABB power grids", amount: 210000, branch: "Chennai", category: "UPS", product: "UPS Heavy duty" },
  { id: "PO-3303", date: "2026-07-27", supplier: "SolarPro Ind.", amount: 85000, branch: "Bengaluru", category: "Solar", product: "Panel Mono 400W" },
  { id: "PO-3304", date: "2026-07-14", supplier: "Dahua CCTV supplier", amount: 35000, branch: "Bengaluru", category: "CCTV", product: "IP Camera 4K" },
  { id: "PO-3305", date: "2026-06-25", supplier: "Samsung Central HVAC", amount: 150000, branch: "Mumbai", category: "HVAC", product: "VRF Unit" },
];

const initialExpenses = [
  { id: "EXP-101", date: "2026-08-02", category: "Transport & Logistics", amount: 8500, branch: "Hyderabad" },
  { id: "EXP-102", date: "2026-08-01", category: "Rent & Utilities", amount: 42000, branch: "Chennai" },
  { id: "EXP-103", date: "2026-07-28", category: "Office Stationery", amount: 3100, branch: "Mumbai" },
  { id: "EXP-104", date: "2026-07-15", category: "Transport & Logistics", amount: 12400, branch: "Bengaluru" },
  { id: "EXP-105", date: "2026-06-12", category: "Marketing & Ads", amount: 18000, branch: "Nizamabad" },
];

const initialCustomers = [
  { id: "CUS-1001", name: "Nexus Retail Ltd", city: "Hyderabad", date: "2026-08-01", type: "Corporate", category: "HVAC" },
  { id: "CUS-1002", name: "Green Valley Apts", city: "Hyderabad", date: "2026-08-01", type: "Housing", category: "Water Purifiers" },
  { id: "CUS-1003", name: "Sunrise Hospital", city: "Chennai", date: "2026-07-25", type: "Corporate", category: "UPS" },
  { id: "CUS-1004", name: "Blue Star Hotels", city: "Mumbai", date: "2026-07-20", type: "Corporate", category: "HVAC" },
  { id: "CUS-1005", name: "Metro Builders", city: "Bengaluru", date: "2026-07-10", type: "Housing", category: "Solar" },
  { id: "CUS-1006", name: "Airtel Offices", city: "Bengaluru", date: "2026-06-18", type: "Corporate", category: "CCTV" },
  { id: "CUS-1007", name: "Apex Commercial Corp", city: "Nizamabad", date: "2026-05-24", type: "Retail", category: "Water Purifiers" },
  { id: "CUS-1008", name: "GMR Aerospace", city: "Hyderabad", date: "2026-03-12", type: "Corporate", category: "HVAC" },
];

const initialServices = [
  { id: "SRV-501", date: "2026-08-02", type: "AMC", category: "Water Purifiers", status: "Completed", technician: "Rahul Dev", branch: "Hyderabad" },
  { id: "SRV-502", date: "2026-08-02", type: "Warranty", category: "HVAC", status: "Pending", technician: "Ketan Mehta", branch: "Hyderabad" },
  { id: "SRV-503", date: "2026-08-01", type: "On-Call", category: "CCTV", status: "Completed", technician: "Suresh P.", branch: "Bengaluru" },
  { id: "SRV-504", date: "2026-07-28", type: "Warranty", category: "UPS", status: "Completed", technician: "Amit Sharma", branch: "Chennai" },
  { id: "SRV-505", date: "2026-07-26", type: "AMC", category: "Solar", status: "Pending", technician: "Vikram R.", branch: "Bengaluru" },
  { id: "SRV-506", date: "2026-07-15", type: "On-Call", category: "Water Purifiers", status: "Completed", technician: "Rahul Dev", branch: "Nizamabad" },
];

// Leads conversions records
const initialLeads = [
  { month: "2026-08", received: 48, converted: 18 },
  { month: "2026-07", received: 96, converted: 34 },
  { month: "2026-06", received: 88, converted: 28 },
  { month: "2026-05", received: 74, converted: 22 },
];

// Referrals logs
const initialReferrals = [
  { month: "2026-08", referrals: 12, converted: 6 },
  { month: "2026-07", referrals: 24, converted: 14 },
  { month: "2026-06", referrals: 18, converted: 9 },
  { month: "2026-05", referrals: 15, converted: 7 },
];

// Pending payment list
const initialPendingPayments = [
  { id: "PAY-P01", customer: "Apex Commercial Corp", product: "Kent Spares", amount: 14500, dueDate: "2026-08-10", status: "Pending" },
  { id: "PAY-P02", customer: "Blue Star Hotels", product: "VRF Unit", amount: 180000, dueDate: "2026-07-30", status: "Overdue" },
  { id: "PAY-P03", customer: "Airtel Offices", product: "IP Camera 4K", amount: 24000, dueDate: "2026-08-15", status: "Pending" },
  { id: "PAY-P04", customer: "Metro Builders", product: "Panel Mono 400W", amount: 45000, dueDate: "2026-07-25", status: "Overdue" },
];

const branchesList = ["Nizamabad", "Hyderabad", "Bengaluru", "Chennai", "Mumbai"];
const categoriesList = ["Water Purifiers", "HVAC", "Solar", "CCTV", "UPS"];
const productsList = ["RO-Pure Pro", "Cooler XL", "VRF Unit", "Panel Mono 400W", "IP Camera 4K", "UPS Heavy duty", "Kent Spares", "Inverter 5kW", "Chiller Central"];

function SummaryDashboardPage() {
  // Local storage state fallbacks
  const [invoices] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialInvoices;
    const saved = localStorage.getItem("invoices_list");
    return saved ? JSON.parse(saved) : initialInvoices;
  });

  const [purchases] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialPurchases;
    const saved = localStorage.getItem("purchase_orders_list");
    return saved ? JSON.parse(saved) : initialPurchases;
  });

  const [expenses] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialExpenses;
    const saved = localStorage.getItem("expenses_list");
    return saved ? JSON.parse(saved) : initialExpenses;
  });

  const [customers] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialCustomers;
    const saved = localStorage.getItem("customers_list");
    return saved ? JSON.parse(saved) : initialCustomers;
  });

  const [services] = useState<any[]>(() => initialServices);
  const [leads] = useState<any[]>(() => initialLeads);
  const [referrals] = useState<any[]>(() => initialReferrals);
  const [pendingPayments] = useState<any[]>(() => initialPendingPayments);

  // Filters parameters
  const [datePreset, setDatePreset] = useState("this-month");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [branchFilter, setBranchFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");

  const [activeTab, setActiveTab] = useState("overview");

  // Show detailed customer directory state
  const [showCustomersList, setShowCustomersList] = useState(false);

  // Date Range boundary calculations
  const dateRangeBounds = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let start = new Date(2000, 0, 1);
    let end = new Date(2030, 11, 31);

    if (datePreset === "today") {
      start = today;
      end = new Date(today);
      end.setHours(23, 59, 59, 999);
    } else if (datePreset === "this-week") {
      const day = today.getDay();
      const diff = today.getDate() - day + (day === 0 ? -6 : 1);
      start = new Date(today.setDate(diff));
      end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
    } else if (datePreset === "this-month") {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      end.setHours(23, 59, 59, 999);
    } else if (datePreset === "last-month") {
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      end = new Date(today.getFullYear(), today.getMonth(), 0);
      end.setHours(23, 59, 59, 999);
    } else if (datePreset === "this-year") {
      start = new Date(today.getFullYear(), 0, 1);
      end = new Date(today.getFullYear(), 11, 31);
      end.setHours(23, 59, 59, 999);
    } else if (datePreset === "custom") {
      if (startDate) start = new Date(startDate);
      if (endDate) {
        end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
      }
    }

    return { start, end };
  }, [datePreset, startDate, endDate]);

  const isDateWithinBounds = (dateStr: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d >= dateRangeBounds.start && d <= dateRangeBounds.end;
  };

  // Filter processes
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv: any) => {
      if (!isDateWithinBounds(inv.date)) return false;
      if (branchFilter !== "all" && inv.branch !== branchFilter) return false;
      if (categoryFilter !== "all" && inv.category !== categoryFilter) return false;
      if (productFilter !== "all" && inv.product !== productFilter) return false;
      return true;
    });
  }, [invoices, dateRangeBounds, branchFilter, categoryFilter, productFilter]);

  const filteredPurchases = useMemo(() => {
    return purchases.filter((po: any) => {
      if (!isDateWithinBounds(po.date)) return false;
      if (branchFilter !== "all" && po.branch !== branchFilter) return false;
      if (categoryFilter !== "all" && po.category !== categoryFilter) return false;
      if (productFilter !== "all" && po.product !== productFilter) return false;
      return true;
    });
  }, [purchases, dateRangeBounds, branchFilter, categoryFilter, productFilter]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp: any) => {
      if (!isDateWithinBounds(exp.date)) return false;
      if (branchFilter !== "all" && exp.branch !== branchFilter) return false;
      return true;
    });
  }, [expenses, dateRangeBounds, branchFilter]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((cus: any) => {
      const regDate = cus.date || "2026-07-01";
      if (!isDateWithinBounds(regDate)) return false;
      if (branchFilter !== "all" && cus.city !== branchFilter) return false;
      if (categoryFilter !== "all" && cus.category !== categoryFilter) return false;
      return true;
    });
  }, [customers, dateRangeBounds, branchFilter, categoryFilter]);

  const filteredServices = useMemo(() => {
    return services.filter((srv: any) => {
      if (!isDateWithinBounds(srv.date)) return false;
      if (branchFilter !== "all" && srv.branch !== branchFilter) return false;
      if (categoryFilter !== "all" && srv.category !== categoryFilter) return false;
      return true;
    });
  }, [services, dateRangeBounds, branchFilter, categoryFilter]);

  // KPI Calculations
  const totalRevenue = useMemo(() => filteredInvoices.reduce((sum: number, inv: any) => sum + inv.amount, 0), [filteredInvoices]);
  const totalPurchase = useMemo(() => filteredPurchases.reduce((sum: number, po: any) => sum + po.amount, 0), [filteredPurchases]);
  const totalSalesCount = filteredInvoices.length;
  const totalExpenses = useMemo(() => filteredExpenses.reduce((sum: number, exp: any) => sum + exp.amount, 0), [filteredExpenses]);
  const netProfit = totalRevenue - totalPurchase - totalExpenses;
  const totalCustomers = filteredCustomers.length;
  const totalProductsSold = useMemo(() => Math.max(0, filteredInvoices.length * 3), [filteredInvoices]);
  const totalServiceCalls = filteredServices.length;

  // TAB 1 calculations: sales daily, monthly, yearly ledger
  const dailyLedger = useMemo(() => {
    const daily: Record<string, { sales: number; purchases: number; expenses: number }> = {};
    
    filteredInvoices.forEach((inv: any) => {
      if (!daily[inv.date]) daily[inv.date] = { sales: 0, purchases: 0, expenses: 0 };
      daily[inv.date].sales += inv.amount;
    });

    filteredPurchases.forEach((po: any) => {
      if (!daily[po.date]) daily[po.date] = { sales: 0, purchases: 0, expenses: 0 };
      daily[po.date].purchases += po.amount;
    });

    filteredExpenses.forEach((exp: any) => {
      if (!daily[exp.date]) daily[exp.date] = { sales: 0, purchases: 0, expenses: 0 };
      daily[exp.date].expenses += exp.amount;
    });

    return Object.entries(daily)
      .map(([date, val]) => ({
        date,
        sales: val.sales,
        purchases: val.purchases,
        expenses: val.expenses,
        profit: val.sales - val.purchases - val.expenses
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredInvoices, filteredPurchases, filteredExpenses]);

  const monthlyLedger = useMemo(() => {
    const monthly: Record<string, { sales: number; purchases: number; expenses: number }> = {};

    filteredInvoices.forEach((inv: any) => {
      const month = inv.date.substring(0, 7);
      if (!monthly[month]) monthly[month] = { sales: 0, purchases: 0, expenses: 0 };
      monthly[month].sales += inv.amount;
    });

    filteredPurchases.forEach((po: any) => {
      const month = po.date.substring(0, 7);
      if (!monthly[month]) monthly[month] = { sales: 0, purchases: 0, expenses: 0 };
      monthly[month].purchases += po.amount;
    });

    filteredExpenses.forEach((exp: any) => {
      const month = exp.date.substring(0, 7);
      if (!monthly[month]) monthly[month] = { sales: 0, purchases: 0, expenses: 0 };
      monthly[month].expenses += exp.amount;
    });

    return Object.entries(monthly)
      .map(([month, val]) => ({
        month,
        sales: val.sales,
        purchases: val.purchases,
        expenses: val.expenses,
        profit: val.sales - val.purchases - val.expenses
      }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [filteredInvoices, filteredPurchases, filteredExpenses]);

  const yearlyLedger = useMemo(() => {
    const yearly: Record<string, { sales: number; purchases: number; expenses: number }> = {};

    filteredInvoices.forEach((inv: any) => {
      const year = inv.date.substring(0, 4);
      if (!yearly[year]) yearly[year] = { sales: 0, purchases: 0, expenses: 0 };
      yearly[year].sales += inv.amount;
    });

    filteredPurchases.forEach((po: any) => {
      const year = po.date.substring(0, 4);
      if (!yearly[year]) yearly[year] = { sales: 0, purchases: 0, expenses: 0 };
      yearly[year].purchases += po.amount;
    });

    filteredExpenses.forEach((exp: any) => {
      const year = exp.date.substring(0, 4);
      if (!yearly[year]) yearly[year] = { sales: 0, purchases: 0, expenses: 0 };
      yearly[year].expenses += exp.amount;
    });

    return Object.entries(yearly)
      .map(([year, val]) => ({
        year,
        sales: val.sales,
        purchases: val.purchases,
        expenses: val.expenses,
        profit: val.sales - val.purchases - val.expenses
      }))
      .sort((a, b) => b.year.localeCompare(a.year));
  }, [filteredInvoices, filteredPurchases, filteredExpenses]);

  // Tab 2 Customer product distribution Matrix calculations
  const productDistribution = useMemo(() => {
    return categoriesList.map(cat => {
      const total = customers.filter((c: any) => c.category === cat).length;
      const thisMonth = customers.filter((c: any) => c.category === cat && c.date.substring(0, 7) === "2026-08").length;
      
      const hyd = customers.filter((c: any) => c.category === cat && c.city === "Hyderabad").length;
      const blr = customers.filter((c: any) => c.category === cat && c.city === "Bengaluru").length;
      const chn = customers.filter((c: any) => c.category === cat && c.city === "Chennai").length;
      const nzm = customers.filter((c: any) => c.category === cat && c.city === "Nizamabad").length;
      const mum = customers.filter((c: any) => c.category === cat && c.city === "Mumbai").length;

      return {
        category: cat,
        total,
        thisMonth,
        hyd,
        blr,
        chn,
        nzm,
        mum
      };
    });
  }, [customers]);

  // Tab 3 Product performance details calculation
  const productSalesTable = useMemo(() => {
    return productsList.map(prod => {
      const matchingSales = filteredInvoices.filter((inv: any) => inv.product === prod);
      const units = matchingSales.length * 3;
      const revenue = matchingSales.reduce((sum: number, inv: any) => sum + inv.amount, 0);
      
      const matchingPurchases = filteredPurchases.filter((po: any) => po.product === prod);
      const cost = matchingPurchases.reduce((sum: number, po: any) => sum + po.amount, 0);

      // get category fallback
      const cat = matchingSales[0]?.category || "General";
      const price = units > 0 ? (revenue / units) : 0;

      return {
        name: prod,
        category: cat,
        units,
        price,
        revenue,
        cost,
        profit: revenue - cost
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [filteredInvoices, filteredPurchases]);

  // Tab 4 Service technicians logs allocations calculation
  const technicianPerformances = useMemo(() => {
    const techs: Record<string, { total: number; completed: number; pending: number; amc: number; warranty: number }> = {};
    
    filteredServices.forEach((srv: any) => {
      if (!techs[srv.technician]) {
        techs[srv.technician] = { total: 0, completed: 0, pending: 0, amc: 0, warranty: 0 };
      }
      techs[srv.technician].total++;
      if (srv.status === "Completed") techs[srv.technician].completed++;
      if (srv.status === "Pending") techs[srv.technician].pending++;
      if (srv.type === "AMC") techs[srv.technician].amc++;
      if (srv.type === "Warranty") techs[srv.technician].warranty++;
    });

    return Object.entries(techs).map(([name, data]) => ({
      name,
      ...data
    })).sort((a, b) => b.completed - a.completed);
  }, [filteredServices]);

  const serviceStatus = useMemo(() => {
    let completed = 0;
    let pending = 0;
    let amc = 0;
    let warranty = 0;

    filteredServices.forEach((srv: any) => {
      if (srv.status === "Completed") completed++;
      if (srv.status === "Pending") pending++;
      if (srv.type === "AMC") amc++;
      if (srv.type === "Warranty") warranty++;
    });

    return { completed, pending, amc, warranty };
  }, [filteredServices]);

  // Global Excel Export
  const handleExportCSV = () => {
    let csv = "nexus_ERP_summary_analytics_report.csv\n\n";
    
    // Overview
    csv += "BUSINESS OVERVIEW METRICS\n";
    csv += `Total Revenue,₹${totalRevenue}\n`;
    csv += `Total Purchases,₹${totalPurchase}\n`;
    csv += `Total Sales Invoices,${totalSalesCount}\n`;
    csv += `Total Expenses,₹${totalExpenses}\n`;
    csv += `Net Profit,₹${netProfit}\n`;
    csv += `Total Customers,${totalCustomers}\n\n`;

    // Monthly Ledger
    csv += "MONTHLY FINANCIAL LEDGER\n";
    csv += "Month,Sales,Purchases,Expenses,Profit\n";
    monthlyLedger.forEach(item => {
      csv += `${item.month},${item.sales},${item.purchases},${item.expenses},${item.profit}\n`;
    });
    csv += "\n";

    // Products table
    csv += "PRODUCT REVENUE AND SALES METRICS\n";
    csv += "Product SKU,Category,Units Sold,Avg Price,Revenue,Purchase Cost,Profit\n";
    productSalesTable.forEach(p => {
      csv += `"${p.name}","${p.category}",${p.units},${p.price.toFixed(0)},${p.revenue},${p.cost},${p.profit}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Nexus_ERP_Summary_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Summary reports exported as CSV!");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 print:gap-2">
        {/* Header Block */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border print:hidden">
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary animate-pulse" /> ERP Business Analytics
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Structured ledger metrics, lead conversion indices, product-specific pending payments, and customer distribution lists.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="h-9 cursor-pointer gap-1.5 shadow-xs">
              <Download className="h-4 w-4" /> Export Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="h-9 cursor-pointer gap-1.5 shadow-xs">
              <Printer className="h-4 w-4" /> Print
            </Button>
          </div>
        </div>

        {/* Global Toolbar Filters */}
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 bg-muted/20 border p-3 rounded-lg print:hidden">
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Time Preset</label>
            <Select value={datePreset} onValueChange={setDatePreset}>
              <SelectTrigger className="h-9 text-xs bg-background">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent className="text-xs">
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="this-week">This Week</SelectItem>
                <SelectItem value="this-month">This Month</SelectItem>
                <SelectItem value="last-month">Last Month</SelectItem>
                <SelectItem value="this-year">This Year</SelectItem>
                <SelectItem value="custom">Custom Date</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {datePreset === "custom" && (
            <>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Start Date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 text-xs border bg-background"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">End Date</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9 text-xs border bg-background"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Branch</label>
            <Select value={branchFilter} onValueChange={setBranchFilter}>
              <SelectTrigger className="h-9 text-xs bg-background">
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent className="text-xs">
                <SelectItem value="all">All Branches</SelectItem>
                {branchesList.map(b => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Category</label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 text-xs bg-background">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent className="text-xs">
                <SelectItem value="all">All Categories</SelectItem>
                {categoriesList.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Product</label>
            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger className="h-9 text-xs bg-background">
                <SelectValue placeholder="All Products" />
              </SelectTrigger>
              <SelectContent className="text-xs">
                <SelectItem value="all">All Products</SelectItem>
                {productsList.map(p => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Dashboard KPI cards */}
        <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-8">
          <Card className="border shadow-xs">
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Total Revenue</span>
              <h3 className="text-sm md:text-base font-black text-primary mt-1">₹{totalRevenue.toLocaleString()}</h3>
              <span className="text-[8px] text-emerald-600 font-bold flex items-center gap-0.5 mt-0.5">Billing flow</span>
            </CardContent>
          </Card>

          <Card className="border shadow-xs">
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Total Purchase</span>
              <h3 className="text-sm md:text-base font-black text-foreground mt-1">₹{totalPurchase.toLocaleString()}</h3>
              <span className="text-[8px] text-muted-foreground mt-0.5">Inventory stocks</span>
            </CardContent>
          </Card>

          <Card className="border shadow-xs">
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Total Sales</span>
              <h3 className="text-sm md:text-base font-black text-foreground mt-1">{totalSalesCount} Bills</h3>
              <span className="text-[8px] text-muted-foreground mt-0.5">Approved invoices</span>
            </CardContent>
          </Card>

          <Card className="border shadow-xs">
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Total Expenses</span>
              <h3 className="text-sm md:text-base font-black text-foreground mt-1">₹{totalExpenses.toLocaleString()}</h3>
              <span className="text-[8px] text-muted-foreground mt-0.5">Logistic & utility opex</span>
            </CardContent>
          </Card>

          <Card className={`border shadow-xs ${netProfit >= 0 ? "bg-emerald-50/5 border-emerald-500/10" : "bg-rose-50/5 border-rose-500/10"}`}>
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Net Profit</span>
              <h3 className={`text-sm md:text-base font-black mt-1 ${netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                ₹{netProfit.toLocaleString()}
              </h3>
              <span className="text-[8px] text-muted-foreground mt-0.5">Overall profit margin</span>
            </CardContent>
          </Card>

          <Card className="border shadow-xs">
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Total Customers</span>
              <h3 className="text-sm md:text-base font-black text-foreground mt-1">{totalCustomers} Profiles</h3>
              <span className="text-[8px] text-muted-foreground mt-0.5">Registered clients</span>
            </CardContent>
          </Card>

          <Card className="border shadow-xs">
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Products Sold</span>
              <h3 className="text-sm md:text-base font-black text-foreground mt-1">{totalProductsSold} Units</h3>
              <span className="text-[8px] text-muted-foreground mt-0.5">Units shipped</span>
            </CardContent>
          </Card>

          <Card className="border shadow-xs">
            <CardContent className="p-3 flex flex-col justify-between h-full">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Service Calls</span>
              <h3 className="text-sm md:text-base font-black text-foreground mt-1">{totalServiceCalls} Tasks</h3>
              <span className="text-[8px] text-muted-foreground mt-0.5">AMC & Warranty</span>
            </CardContent>
          </Card>
        </div>

        {/* Tabs navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="border bg-background p-1 h-auto flex flex-wrap gap-1 w-fit print:hidden">
            <TabsTrigger value="overview" className="text-xs py-1.5 px-3 flex items-center gap-1"><Coins className="h-3.5 w-3.5" /> Sales & Financials</TabsTrigger>
            <TabsTrigger value="customers" className="text-xs py-1.5 px-3 flex items-center gap-1"><Users2 className="h-3.5 w-3.5" /> Customers & Leads</TabsTrigger>
            <TabsTrigger value="products" className="text-xs py-1.5 px-3 flex items-center gap-1"><Layers className="h-3.5 w-3.5" /> Product Performance</TabsTrigger>
            <TabsTrigger value="services" className="text-xs py-1.5 px-3 flex items-center gap-1"><Wrench className="h-3.5 w-3.5" /> Service Operations</TabsTrigger>
          </TabsList>

          {/* TAB 1: Sales & Financial Ledgers */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Daily, Monthly, Yearly ledger groupings */}
              <div className="lg:col-span-2 space-y-6">
                {/* Monthly Ledger Table */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><FileSpreadsheet className="h-4.5 w-4.5 text-primary" /> Monthly Financial Ledger</CardTitle>
                    <CardDescription className="text-[10px]">Invoiced sales, purchased materials, expenses and profitability grouped month-wise</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[10px]">
                          <tr>
                            <th className="px-4 py-3">Month</th>
                            <th className="px-4 py-3 text-right">Invoiced Sales</th>
                            <th className="px-4 py-3 text-right">Purchases (COGS)</th>
                            <th className="px-4 py-3 text-right">Expenses (OPEX)</th>
                            <th className="px-4 py-3 text-right">Net Profit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y font-medium text-foreground">
                          {monthlyLedger.map((item, idx) => (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="px-4 py-2.5 font-bold font-mono">{item.month}</td>
                              <td className="px-4 py-2.5 text-right font-mono">₹{item.sales.toLocaleString()}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">₹{item.purchases.toLocaleString()}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">₹{item.expenses.toLocaleString()}</td>
                              <td className={`px-4 py-2.5 text-right font-mono font-bold ${item.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                                ₹{item.profit.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Daily Ledger Table */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><FileSpreadsheet className="h-4.5 w-4.5 text-primary" /> Daily Transaction Ledger</CardTitle>
                    <CardDescription className="text-[10px]">Day-by-day logs audit for invoices, opex logs, and supplier purchase orders</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto max-h-[250px] overflow-y-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[10px] sticky top-0 z-10">
                          <tr>
                            <th className="px-4 py-3 bg-muted/90">Date</th>
                            <th className="px-4 py-3 text-right bg-muted/90">Sales</th>
                            <th className="px-4 py-3 text-right bg-muted/90">Purchases</th>
                            <th className="px-4 py-3 text-right bg-muted/90">Expenses</th>
                            <th className="px-4 py-3 text-right bg-muted/90">Profit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y font-medium text-foreground">
                          {dailyLedger.map((item, idx) => (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground">{item.date}</td>
                              <td className="px-4 py-2.5 text-right font-mono">₹{item.sales.toLocaleString()}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">₹{item.purchases.toLocaleString()}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">₹{item.expenses.toLocaleString()}</td>
                              <td className={`px-4 py-2.5 text-right font-mono font-bold ${item.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                                ₹{item.profit.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Yearly Ledger Table */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><FileSpreadsheet className="h-4.5 w-4.5 text-primary" /> Yearly Consolidated Ledger</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[10px]">
                        <tr>
                          <th className="px-4 py-3">Year</th>
                          <th className="px-4 py-3 text-right">Consolidated Sales</th>
                          <th className="px-4 py-3 text-right">Consolidated Purchases</th>
                          <th className="px-4 py-3 text-right">Consolidated Expenses</th>
                          <th className="px-4 py-3 text-right">Net Consolidated Profit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y font-medium text-foreground">
                        {yearlyLedger.map((item, idx) => (
                          <tr key={idx} className="hover:bg-muted/10">
                            <td className="px-4 py-2.5 font-bold font-mono">{item.year}</td>
                            <td className="px-4 py-2.5 text-right font-mono">₹{item.sales.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">₹{item.purchases.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">₹{item.expenses.toLocaleString()}</td>
                            <td className={`px-4 py-2.5 text-right font-mono font-bold ${item.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                              ₹{item.profit.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              </div>

              {/* Pending payments lists */}
              <div className="space-y-6">
                <Card className="border border-rose-500/10 bg-rose-500/5 shadow-sm">
                  <CardHeader className="pb-3 border-b border-rose-500/10">
                    <CardTitle className="text-sm font-black text-rose-800 flex items-center gap-1.5"><ShieldAlert className="h-4.5 w-4.5 text-rose-600 animate-pulse" /> Pending & Overdue Invoices</CardTitle>
                    <CardDescription className="text-[10px] text-rose-700">Accounts receivable billing pending values by product</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-rose-500/10 uppercase font-bold text-rose-900 border-b border-rose-500/10 text-[9px]">
                          <tr>
                            <th className="px-3 py-2">Customer & SKU</th>
                            <th className="px-3 py-2 text-right">Amount</th>
                            <th className="px-3 py-2 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rose-500/10 text-[11px] text-rose-900 font-medium">
                          {pendingPayments.map((pay, idx) => (
                            <tr key={idx} className="hover:bg-rose-500/10">
                              <td className="px-3 py-2">
                                <span className="font-bold block text-foreground">{pay.customer}</span>
                                <span className="text-[9px] text-muted-foreground block">{pay.product} · Due: {pay.dueDate}</span>
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-rose-700">₹{pay.amount.toLocaleString()}</td>
                              <td className="px-3 py-2 text-center">
                                <span className={`px-1 rounded text-[9px] font-black ${pay.status === "Overdue" ? "bg-rose-200 text-rose-900 animate-pulse" : "bg-amber-100 text-amber-900"}`}>
                                  {pay.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Customers, Referrals, Leads */}
          <TabsContent value="customers" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Product wise Customer distribution matrix & directory lists */}
              <div className="lg:col-span-2 space-y-6">
                {/* Product wise customer counts distribution matrix */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><Layers className="h-4.5 w-4.5 text-primary" /> Product Category & Branch Matrix</CardTitle>
                    <CardDescription className="text-[10px]">Registered active customer directories mapped across category and branch coordinates</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[10px]">
                          <tr>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3 text-center">Total Profiles</th>
                            <th className="px-4 py-3 text-center">New (Aug)</th>
                            <th className="px-4 py-3 text-center">Hyd</th>
                            <th className="px-4 py-3 text-center">Blr</th>
                            <th className="px-4 py-3 text-center">Chn</th>
                            <th className="px-4 py-3 text-center">Nzm</th>
                            <th className="px-4 py-3 text-center">Mum</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-xs font-semibold text-foreground">
                          {productDistribution.map((row, idx) => (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="px-4 py-2.5 font-bold text-foreground">{row.category}</td>
                              <td className="px-4 py-2.5 text-center font-mono font-bold text-primary bg-primary/5">{row.total}</td>
                              <td className="px-4 py-2.5 text-center font-mono font-bold text-emerald-600">{row.thisMonth}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{row.hyd}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{row.blr}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{row.chn}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{row.nzm}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{row.mum}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* View Customers list toggle block */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Summary Customer Directory</span>
                    <Button 
                      variant="link" 
                      onClick={() => setShowCustomersList(!showCustomersList)}
                      className="text-xs font-bold text-primary flex items-center gap-1"
                    >
                      {showCustomersList ? "Collapse Customer Directory" : "View Customer Directory"} <ArrowRight className="h-3 w-3" />
                    </Button>
                  </div>

                  {showCustomersList && (
                    <Card className="border shadow-sm animate-in fade-in duration-200">
                      <CardContent className="p-0">
                        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                          <table className="w-full text-xs text-left border-collapse">
                            <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[9px] sticky top-0 z-10">
                              <tr>
                                <th className="px-4 py-2.5 bg-muted/90">ID</th>
                                <th className="px-4 py-2.5 bg-muted/90">Customer Name</th>
                                <th className="px-4 py-2.5 bg-muted/90">Branch</th>
                                <th className="px-4 py-2.5 bg-muted/90">Type</th>
                                <th className="px-4 py-2.5 bg-muted/90">Registration Date</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y text-xs font-medium text-foreground">
                              {filteredCustomers.map((cus, idx) => (
                                <tr key={idx} className="hover:bg-muted/10">
                                  <td className="px-4 py-2 font-mono text-muted-foreground">{cus.id}</td>
                                  <td className="px-4 py-2 font-bold text-primary">{cus.name}</td>
                                  <td className="px-4 py-2 font-bold">{cus.city}</td>
                                  <td className="px-4 py-2 truncate max-w-[120px]">{cus.type}</td>
                                  <td className="px-4 py-2 font-mono text-muted-foreground">{cus.date}</td>
                                </tr>
                              ))}
                              {filteredCustomers.length === 0 && (
                                <tr>
                                  <td colSpan={5} className="text-center py-6 text-muted-foreground">No customer records in this date filter.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>

              {/* Leads Conversion Index & Referrals Summary */}
              <div className="space-y-6">
                {/* Leads Conversions */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><Percent className="h-4.5 w-4.5 text-primary" /> Leads Conversion Index</CardTitle>
                    <CardDescription className="text-[10px]">Monthly count of leads received vs conversions rate percentage</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[9px]">
                        <tr>
                          <th className="px-3 py-2.5">Month</th>
                          <th className="px-3 py-2.5 text-center">Received</th>
                          <th className="px-3 py-2.5 text-center">Converted</th>
                          <th className="px-3 py-2.5 text-right">Conv. Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-[11px] font-medium">
                        {leads.map((item, idx) => {
                          const rate = item.received > 0 ? (item.converted / item.received) * 100 : 0;
                          return (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="px-3 py-2 font-bold font-mono">{item.month}</td>
                              <td className="px-3 py-2 text-center font-mono text-muted-foreground">{item.received} leads</td>
                              <td className="px-3 py-2 text-center font-mono font-bold text-foreground">{item.converted} converted</td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-emerald-600">{rate.toFixed(1)}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>

                {/* Referral Customers */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><UserCheck className="h-4.5 w-4.5 text-primary" /> Referral Customers Index</CardTitle>
                    <CardDescription className="text-[10px]">Customer referral loops tracking conversions month-wise & yearly</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[9px]">
                        <tr>
                          <th className="px-3 py-2.5">Month/Year</th>
                          <th className="px-3 py-2.5 text-center">Referrals</th>
                          <th className="px-3 py-2.5 text-center">Converted</th>
                          <th className="px-3 py-2.5 text-right">Success Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-[11px] font-medium">
                        {referrals.map((item, idx) => {
                          const rate = item.referrals > 0 ? (item.converted / item.referrals) * 100 : 0;
                          return (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="px-3 py-2 font-bold font-mono">{item.month}</td>
                              <td className="px-3 py-2 text-center font-mono text-muted-foreground">{item.referrals} codes</td>
                              <td className="px-3 py-2 text-center font-mono font-bold text-foreground">{item.converted} signed</td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-primary">{rate.toFixed(1)}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 3: Product Performance table */}
          <TabsContent value="products" className="space-y-6">
            <Card className="border shadow-sm">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-black flex items-center gap-1.5"><Layers className="h-4.5 w-4.5 text-primary" /> Product Performance & Sales Breakdown</CardTitle>
                <CardDescription className="text-[10px]">Revenues, units sold, unit selling price, and estimated gross profitability margins</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[10px]">
                      <tr>
                        <th className="px-6 py-4">Product SKU</th>
                        <th className="px-6 py-4">Category</th>
                        <th className="px-6 py-4 text-center">Units Sold</th>
                        <th className="px-6 py-4 text-right">Avg Unit Price</th>
                        <th className="px-6 py-4 text-right">Total Revenue</th>
                        <th className="px-6 py-4 text-right">Material Purchases Cost</th>
                        <th className="px-6 py-4 text-right">Gross Profit Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-sm font-semibold text-foreground">
                      {productSalesTable.map((prod, idx) => (
                        <tr key={idx} className="hover:bg-muted/10">
                          <td className="px-6 py-3.5 font-bold text-foreground">{prod.name}</td>
                          <td className="px-6 py-3.5 text-muted-foreground">{prod.category}</td>
                          <td className="px-6 py-3.5 text-center font-mono font-bold text-primary">{prod.units} units</td>
                          <td className="px-6 py-3.5 text-right font-mono">₹{prod.price.toLocaleString()}</td>
                          <td className="px-6 py-3.5 text-right font-mono font-bold text-foreground">₹{prod.revenue.toLocaleString()}</td>
                          <td className="px-6 py-3.5 text-right font-mono text-muted-foreground">₹{prod.cost.toLocaleString()}</td>
                          <td className={`px-6 py-3.5 text-right font-mono font-bold ${prod.profit >= 0 ? "text-emerald-600 bg-emerald-500/5" : "text-rose-600 bg-rose-500/5"}`}>
                            ₹{prod.profit.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: Service Operations table */}
          <TabsContent value="services" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><Wrench className="h-4.5 w-4.5 text-primary" /> Technicians Performance Matrix</CardTitle>
                    <CardDescription className="text-[10px]">Operations workload allocations, completed vs pending SLAs, and contract classifications</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[10px]">
                          <tr>
                            <th className="px-4 py-3">Technician</th>
                            <th className="px-4 py-3 text-center">Assigned Jobs</th>
                            <th className="px-4 py-3 text-center">Completed</th>
                            <th className="px-4 py-3 text-center">Pending</th>
                            <th className="px-4 py-3 text-center">AMC Jobs</th>
                            <th className="px-4 py-3 text-center">Warranty</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-xs font-semibold text-foreground">
                          {technicianPerformances.map((tech, idx) => (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="px-4 py-2.5 font-bold text-foreground">{tech.name}</td>
                              <td className="px-4 py-2.5 text-center font-mono font-bold bg-muted/40">{tech.total} jobs</td>
                              <td className="px-4 py-2.5 text-center font-mono font-bold text-emerald-600 bg-emerald-500/5">{tech.completed}</td>
                              <td className="px-4 py-2.5 text-center font-mono font-bold text-amber-600 bg-amber-500/5">{tech.pending}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{tech.amc}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-muted-foreground">{tech.warranty}</td>
                            </tr>
                          ))}
                          {technicianPerformances.length === 0 && (
                            <tr>
                              <td colSpan={6} className="text-center py-6 text-muted-foreground">No operations calls tracked for selected date presets.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Service tickets state counts */}
              <div>
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-black flex items-center gap-1.5"><Clock className="h-4.5 w-4.5 text-primary" /> Service Operations Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4 text-xs font-semibold">
                    <div className="flex justify-between items-center border-b pb-2">
                      <span className="text-muted-foreground">AMC Premium Services</span>
                      <span className="font-bold text-foreground text-sm">{serviceStatus.amc} tickets</span>
                    </div>
                    <div className="flex justify-between items-center border-b pb-2">
                      <span className="text-muted-foreground">Warranty Verification Services</span>
                      <span className="font-bold text-foreground text-sm">{serviceStatus.warranty} tickets</span>
                    </div>
                    <div className="flex justify-between items-center border-b pb-2">
                      <span className="text-muted-foreground text-emerald-700">Completed SLA jobs</span>
                      <span className="font-bold text-emerald-600 text-sm">{serviceStatus.completed}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground text-amber-700">Pending Field dispatches</span>
                      <span className="font-bold text-amber-600 text-sm">{serviceStatus.pending}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
