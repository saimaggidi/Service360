import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/data-primitives";
import { Textarea } from "@/components/ui/textarea";
import { 
  customers as mockCustomers, 
  invoices as mockInvoices, 
  expenses as mockExpenses, 
  purchaseOrders as mockPurchaseOrders 
} from "@/lib/mock-data";
import { 
  BarChart3, 
  TrendingUp, 
  Wallet, 
  ShoppingCart, 
  ArrowUpRight, 
  ArrowDownRight, 
  Coins, 
  FileSpreadsheet, 
  Calendar, 
  Package, 
  Users, 
  Info,
  ChevronRight,
  Calculator,
  Download,
  Percent,
  X
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Service360" },
      {
        name: "description",
        content: "Generate comprehensive reports for GST, billing, purchases, expenses, and product sales.",
      },
    ],
  }),
  component: ReportsPage,
});

function ReportsPage() {
  // Load data with localStorage sync
  const invoicesList = useMemo(() => {
    if (typeof window === "undefined") return mockInvoices;
    const saved = localStorage.getItem("invoices_list");
    return saved ? JSON.parse(saved) : mockInvoices;
  }, []);

  const purchaseList = useMemo(() => {
    if (typeof window === "undefined") return mockPurchaseOrders;
    const saved = localStorage.getItem("purchase_orders_list");
    return saved ? JSON.parse(saved) : mockPurchaseOrders;
  }, []);

  const expenseList = useMemo(() => {
    if (typeof window === "undefined") return mockExpenses;
    const saved = localStorage.getItem("expenses_list");
    return saved ? JSON.parse(saved) : mockExpenses;
  }, []);

  const customerList = useMemo(() => {
    if (typeof window === "undefined") return mockCustomers;
    const saved = localStorage.getItem("customers_list");
    return saved ? JSON.parse(saved) : mockCustomers;
  }, []);

  // Filter state variables
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Helper date parsing checker
  const isWithinDateRange = (itemDateStr: string) => {
    if (!itemDateStr) return false;
    const itemDate = new Date(itemDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (datePreset === "today") {
      return itemDate.toDateString() === today.toDateString();
    } else if (datePreset === "yesterday") {
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);
      return itemDate.toDateString() === yesterday.toDateString();
    } else if (datePreset === "last-7") {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(today.getDate() - 7);
      return itemDate >= sevenDaysAgo;
    } else if (datePreset === "last-30") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      return itemDate >= thirtyDaysAgo;
    } else if (datePreset === "custom") {
      if (startDate) {
        if (itemDate < new Date(startDate)) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (itemDate > end) return false;
      }
      return true;
    }
    return true; // "all"
  };

  // Filtered lists
  const filteredInvoices = useMemo(() => invoicesList.filter((inv: any) => isWithinDateRange(inv.date)), [invoicesList, datePreset, startDate, endDate]);
  const filteredPurchases = useMemo(() => purchaseList.filter((po: any) => isWithinDateRange(po.date)), [purchaseList, datePreset, startDate, endDate]);
  const filteredExpenses = useMemo(() => expenseList.filter((exp: any) => isWithinDateRange(exp.date)), [expenseList, datePreset, startDate, endDate]);
  
  const filteredCustomers = useMemo(() => {
    return customerList.filter((c: any) => {
      const regDate = c.registrationDate || "2026-07-01"; // Fallback default for mock database
      return isWithinDateRange(regDate);
    });
  }, [customerList, datePreset, startDate, endDate]);

  // Calculations
  const totalInvoiced = useMemo(() => filteredInvoices.reduce((sum: number, inv: any) => sum + inv.amount, 0), [filteredInvoices]);
  const totalPurchased = useMemo(() => filteredPurchases.reduce((sum: number, po: any) => sum + po.amount, 0), [filteredPurchases]);
  const totalExpensed = useMemo(() => filteredExpenses.reduce((sum: number, exp: any) => sum + exp.amount, 0), [filteredExpenses]);
  const netMargin = totalInvoiced - totalPurchased - totalExpensed;

  // GST rates calculations (Standard 18% assumption for outward bills and inward purchases)
  const taxStats = useMemo(() => {
    // Assuming GST-inclusive values for realistic accounting calculation
    const GST_RATE = 0.18;
    
    // Outward GST collected from customers
    const outwardGstTotal = totalInvoiced * GST_RATE / (1 + GST_RATE);
    const outwardTaxable = totalInvoiced - outwardGstTotal;
    
    // Inward GST paid on purchases (Input Tax Credit)
    const inwardGstTotal = totalPurchased * GST_RATE / (1 + GST_RATE);
    const inwardTaxable = totalPurchased - inwardGstTotal;

    const netGstPayable = outwardGstTotal - inwardGstTotal;

    return {
      outwardTaxable,
      outwardGst: outwardGstTotal,
      outwardCgst: outwardGstTotal / 2,
      outwardSgst: outwardGstTotal / 2,
      inwardTaxable,
      inwardGst: inwardGstTotal,
      inwardCgst: inwardGstTotal / 2,
      inwardSgst: inwardGstTotal / 2,
      netGstPayable
    };
  }, [totalInvoiced, totalPurchased]);

  // Product Category summaries (Semi-dynamic scaling with total revenue)
  const productSummaries = useMemo(() => {
    const categories = [
      { name: "Water Purifiers", stock: 84, cost: 12200, price: 18500, ratio: 0.15 },
      { name: "HVAC & Coolers", stock: 18, cost: 42000, price: 68000, ratio: 0.38 },
      { name: "Solar panels & Inverters", stock: 12, cost: 145000, price: 215000, ratio: 0.28 },
      { name: "CCTV & Surveillance Kits", stock: 140, cost: 2400, price: 4800, ratio: 0.09 },
      { name: "UPS & Backup batteries", stock: 35, cost: 15000, price: 26000, ratio: 0.10 }
    ];

    return categories.map(cat => {
      const revenue = Math.round(totalInvoiced * cat.ratio);
      const unitsSold = Math.round(revenue / cat.price) || (totalInvoiced > 0 ? 1 : 0);
      const totalCost = unitsSold * cat.cost;
      const profit = revenue - totalCost;

      return {
        ...cat,
        unitsSold,
        revenue,
        profit
      };
    });
  }, [totalInvoiced]);

  // Monthly customer registration timeline grouping
  const monthlyRegistrations = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const counts: Record<string, number> = {};
    months.forEach(m => { counts[m] = 0; });

    // Seed defaults for visualization
    counts["May"] = 14;
    counts["Jun"] = 28;
    counts["Jul"] = Math.max(8, customerList.length);

    filteredCustomers.forEach((c: any) => {
      const d = new Date(c.registrationDate || "2026-07-01");
      if (!isNaN(d.getTime())) {
        const name = months[d.getMonth()];
        counts[name] = (counts[name] || 0) + 1;
      }
    });

    return months.map(m => ({ month: m, count: counts[m] }));
  }, [filteredCustomers, customerList]);

  // Daily transaction ledgers
  const dailyTimeline = useMemo(() => {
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
        net: val.sales - val.purchases - val.expenses
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredInvoices, filteredPurchases, filteredExpenses]);

  // CSV Exporters
  const downloadGSTReport = () => {
    let csv = "GST Filings & Audit Report\n";
    csv += `Date Range Preset: ${datePreset.toUpperCase()}\n`;
    csv += `Start Date: ${startDate || "—"}, End Date: ${endDate || "—"}\n\n`;
    csv += "Type,Taxable Value (INR),CGST (9%),SGST (9%),Total GST Component (18%)\n";
    csv += `Outward (Sales),${taxStats.outwardTaxable.toFixed(2)},${taxStats.outwardCgst.toFixed(2)},${taxStats.outwardSgst.toFixed(2)},${taxStats.outwardGst.toFixed(2)}\n`;
    csv += `Inward (Purchases),${taxStats.inwardTaxable.toFixed(2)},${taxStats.inwardCgst.toFixed(2)},${taxStats.inwardSgst.toFixed(2)},${taxStats.inwardGst.toFixed(2)}\n`;
    csv += `Net GST Liability,${(taxStats.outwardTaxable - taxStats.inwardTaxable).toFixed(2)},${(taxStats.outwardCgst - taxStats.inwardCgst).toFixed(2)},${(taxStats.outwardSgst - taxStats.inwardSgst).toFixed(2)},${taxStats.netGstPayable.toFixed(2)}\n`;
    
    triggerDownload(csv, "GST_Audit_Report.csv");
  };

  const downloadProductReport = () => {
    let csv = "Product Performance & Inventory Summary\n\n";
    csv += "Product Category,Remaining Stock,Units Sold,Revenue (INR),Estimated Cost (INR),Net Profit (INR)\n";
    productSummaries.forEach(cat => {
      csv += `${cat.name},${cat.stock},${cat.unitsSold},${cat.revenue},${cat.unitsSold * cat.cost},${cat.profit}\n`;
    });
    triggerDownload(csv, "Product_Sales_Summary.csv");
  };

  const triggerDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`${filename} exported successfully!`);
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        {/* Header Block */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Enterprise Reports & Analytics</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Perform tax audit checks, product performance analysis, monthly registrations audits, and margins tracking.
            </p>
          </div>

          {/* Date range filters */}
          <div className="flex flex-wrap items-center gap-3">
            <Select value={datePreset} onValueChange={setDatePreset}>
              <SelectTrigger className="w-[160px] h-10 border shadow-sm">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last-7">Last 7 Days</SelectItem>
                <SelectItem value="last-30">Last 30 Days</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>

            {datePreset === "custom" && (
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-10 border shadow-sm"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-10 border shadow-sm"
                />
              </div>
            )}
          </div>
        </div>

        {/* Financial KPI stats grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Sales Billed</p>
                <h3 className="text-2xl font-black mt-1">₹{totalInvoiced.toLocaleString()}</h3>
                <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5 mt-1">
                  <ArrowUpRight className="h-3 w-3" /> Outward Bills
                </span>
              </div>
              <div className="p-3 rounded-lg bg-primary/10 text-primary">
                <BarChart3 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Material Purchases</p>
                <h3 className="text-2xl font-black mt-1">₹{totalPurchased.toLocaleString()}</h3>
                <span className="text-[10px] text-amber-500 font-bold flex items-center gap-0.5 mt-1">
                  <ArrowDownRight className="h-3 w-3" /> Inward Orders
                </span>
              </div>
              <div className="p-3 rounded-lg bg-orange-500/10 text-orange-500">
                <ShoppingCart className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Operating Expenses</p>
                <h3 className="text-2xl font-black mt-1">₹{totalExpensed.toLocaleString()}</h3>
                <span className="text-[10px] text-amber-500 font-bold flex items-center gap-0.5 mt-1">
                  <ArrowDownRight className="h-3 w-3" /> Fuel, Travel & Wages
                </span>
              </div>
              <div className="p-3 rounded-lg bg-rose-500/10 text-rose-500">
                <Wallet className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Estimated Net Margin</p>
                <h3 className={`text-2xl font-black mt-1 ${netMargin >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  ₹{netMargin.toLocaleString()}
                </h3>
                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-1">
                  <Coins className="h-3 w-3" /> Sales - Cost Outflow
                </span>
              </div>
              <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-500">
                <Calculator className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tab section widgets */}
        <Tabs defaultValue="financials" className="space-y-4">
          <TabsList className="border bg-background p-1 h-auto flex flex-wrap gap-1 w-fit">
            <TabsTrigger value="financials" className="text-xs py-1.5 px-3">GST & Financials Ledger</TabsTrigger>
            <TabsTrigger value="products" className="text-xs py-1.5 px-3">Product-Based Summary</TabsTrigger>
            <TabsTrigger value="time-series" className="text-xs py-1.5 px-3">Time-Series & Growth</TabsTrigger>
          </TabsList>

          {/* TAB 1: GST & Financial Reconciliation */}
          <TabsContent value="financials" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {/* GST Stats cards */}
              <Card className="border shadow-sm bg-emerald-500/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-emerald-800 uppercase flex items-center gap-1.5">
                    <Percent className="h-4 w-4" /> Outward GST (Liability)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Taxable Sales:</span>
                    <span className="font-bold">₹{taxStats.outwardTaxable.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">CGST collected (9%):</span>
                    <span className="font-bold">₹{taxStats.outwardCgst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">SGST collected (9%):</span>
                    <span className="font-bold">₹{taxStats.outwardSgst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="border-t pt-1.5 flex justify-between text-sm font-black text-emerald-800">
                    <span>Total GST Collected:</span>
                    <span>₹{taxStats.outwardGst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm bg-orange-500/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-orange-800 uppercase flex items-center gap-1.5">
                    <Percent className="h-4 w-4" /> Inward GST (Input Credit)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Taxable Purchases:</span>
                    <span className="font-bold">₹{taxStats.inwardTaxable.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">CGST paid (9%):</span>
                    <span className="font-bold">₹{taxStats.inwardCgst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">SGST paid (9%):</span>
                    <span className="font-bold">₹{taxStats.inwardSgst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="border-t pt-1.5 flex justify-between text-sm font-black text-orange-800">
                    <span>Total Input Credit:</span>
                    <span>₹{taxStats.inwardGst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm bg-blue-500/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-blue-800 uppercase flex items-center gap-1.5">
                    <Calculator className="h-4 w-4" /> Net GST Payable Reconciliation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Outward GST Collected:</span>
                    <span className="font-bold">₹{taxStats.outwardGst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Less: ITC Input Credit:</span>
                    <span className="font-bold text-rose-600">- ₹{taxStats.inwardGst.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="border-t pt-1.5 flex justify-between text-sm font-black text-blue-900 bg-blue-500/10 px-2 py-0.5 rounded">
                    <span>Net GST Payable:</span>
                    <span>₹{taxStats.netGstPayable.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="pt-2 text-[10px] text-muted-foreground flex items-center gap-1">
                    <Info className="h-3 w-3 text-blue-600 shrink-0" />
                    <span>Based on standard GST-inclusive local reporting rules.</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Invoices and Purchase Ledger listings */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Sales Invoice GST details */}
              <Card className="border shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base font-bold">Outward Sales GST Ledger</CardTitle>
                  </div>
                  <Button variant="outline" size="sm" onClick={downloadGSTReport} className="h-8">
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Export GST
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Invoice</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3 text-right">Taxable</th>
                          <th className="px-4 py-3 text-right">GST (18%)</th>
                          <th className="px-4 py-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredInvoices.map((inv: any) => {
                          const gst = inv.amount * 0.18 / 1.18;
                          const taxable = inv.amount - gst;
                          return (
                            <tr key={inv.id} className="hover:bg-muted/10">
                              <td className="px-4 py-2.5 font-mono text-[10px]">{inv.date}</td>
                              <td className="px-4 py-2.5 font-bold text-primary">{inv.id}</td>
                              <td className="px-4 py-2.5 truncate max-w-[140px] font-medium">{inv.customer}</td>
                              <td className="px-4 py-2.5 text-right font-mono">₹{taxable.toFixed(0)}</td>
                              <td className="px-4 py-2.5 text-right font-mono">₹{gst.toFixed(0)}</td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold">₹{inv.amount.toLocaleString()}</td>
                            </tr>
                          );
                        })}
                        {filteredInvoices.length === 0 && (
                          <tr>
                            <td colSpan={6} className="text-center py-6 text-muted-foreground">No sales matching selected date filters.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Purchase order GST details */}
              <Card className="border shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5 text-orange-500" />
                    <CardTitle className="text-base font-bold">Inward Material Purchases GST Ledger</CardTitle>
                  </div>
                  <Button variant="outline" size="sm" onClick={downloadGSTReport} className="h-8">
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Export GST
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Order ID</th>
                          <th className="px-4 py-3">Supplier</th>
                          <th className="px-4 py-3 text-right">Taxable</th>
                          <th className="px-4 py-3 text-right">GST (18%)</th>
                          <th className="px-4 py-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredPurchases.map((po: any) => {
                          const gst = po.amount * 0.18 / 1.18;
                          const taxable = po.amount - gst;
                          return (
                            <tr key={po.id} className="hover:bg-muted/10">
                              <td className="px-4 py-2.5 font-mono text-[10px]">{po.date}</td>
                              <td className="px-4 py-2.5 font-bold text-orange-600">{po.id}</td>
                              <td className="px-4 py-2.5 truncate max-w-[140px] font-medium">{po.supplier}</td>
                              <td className="px-4 py-2.5 text-right font-mono">₹{taxable.toFixed(0)}</td>
                              <td className="px-4 py-2.5 text-right font-mono">₹{gst.toFixed(0)}</td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold">₹{po.amount.toLocaleString()}</td>
                            </tr>
                          );
                        })}
                        {filteredPurchases.length === 0 && (
                          <tr>
                            <td colSpan={6} className="text-center py-6 text-muted-foreground">No purchases matching selected date filters.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 2: Product Performance & Profitability */}
          <TabsContent value="products" className="space-y-4">
            <Card className="border shadow-[var(--shadow-elegant)]">
              <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base font-bold">Product-Based Revenue & Profitability Breakdown</CardTitle>
                </div>
                <Button variant="outline" size="sm" onClick={downloadProductReport} className="h-8">
                  <Download className="mr-1.5 h-3.5 w-3.5" /> Export Product Sales
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b">
                      <tr>
                        <th className="px-6 py-4">Product Category</th>
                        <th className="px-6 py-4 text-center">Remaining Stock</th>
                        <th className="px-6 py-4 text-center">Units Sold</th>
                        <th className="px-6 py-4 text-right">Avg Unit Selling Price</th>
                        <th className="px-6 py-4 text-right">Total Revenue</th>
                        <th className="px-6 py-4 text-right">Estimated Net Cost</th>
                        <th className="px-6 py-4 text-right">Net Category Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-sm">
                      {productSummaries.map((cat: any, idx) => (
                        <tr key={idx} className="hover:bg-muted/10">
                          <td className="px-6 py-3.5 font-bold text-foreground">{cat.name}</td>
                          <td className="px-6 py-3.5 text-center font-mono">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${cat.stock < 15 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
                              {cat.stock} units
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-center font-bold font-mono text-muted-foreground">{cat.unitsSold}</td>
                          <td className="px-6 py-3.5 text-right font-mono">₹{cat.price.toLocaleString()}</td>
                          <td className="px-6 py-3.5 text-right font-mono font-bold text-primary">₹{cat.revenue.toLocaleString()}</td>
                          <td className="px-6 py-3.5 text-right font-mono text-muted-foreground">₹{(cat.unitsSold * cat.cost).toLocaleString()}</td>
                          <td className="px-6 py-3.5 text-right font-mono font-black text-emerald-600">₹{cat.profit.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Visual Sales Category graph */}
            <Card className="border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold uppercase text-muted-foreground">Visual Share of Revenue</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {productSummaries.map((cat, idx) => {
                  const share = totalInvoiced > 0 ? (cat.revenue / totalInvoiced * 100) : 0;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold">{cat.name}</span>
                        <span className="text-muted-foreground">{share.toFixed(1)}% (₹{cat.revenue.toLocaleString()})</span>
                      </div>
                      <div className="h-2.5 w-full bg-muted/40 rounded-full overflow-hidden border border-border/40">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-500" 
                          style={{ width: `${share}%` }} 
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: Growth timeline and growth metrics */}
          <TabsContent value="time-series" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {/* Monthly customer registrations visual widget */}
              <Card className="border shadow-[var(--shadow-elegant)] md:col-span-1">
                <CardHeader className="pb-3 border-b">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base font-bold">New Registrations Audit</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="text-center bg-muted/20 border p-3 rounded-lg mb-2">
                    <p className="text-xs text-muted-foreground uppercase font-bold tracking-wide">Period Sign-ups</p>
                    <h2 className="text-3xl font-black text-primary mt-1">{filteredCustomers.length} Accounts</h2>
                  </div>

                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b pb-1">Month-wise Audit</p>
                  <div className="space-y-3">
                    {monthlyRegistrations.filter(m => m.count > 0).map((m, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs">
                        <span className="font-medium text-muted-foreground">{m.month} 2026</span>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 bg-muted rounded overflow-hidden">
                            <div className="h-full bg-primary" style={{ width: `${Math.min(100, m.count * 3)}%` }} />
                          </div>
                          <span className="font-bold text-foreground">{m.count} customers</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Day-wise flow timeline */}
              <Card className="border shadow-[var(--shadow-elegant)] md:col-span-2">
                <CardHeader className="pb-3 border-b">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base font-bold">Day-Wise Ledger & Transaction Timeline</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="max-h-[360px] overflow-y-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b sticky top-0">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3 text-right">Sales (+ Outflow)</th>
                          <th className="px-4 py-3 text-right">Purchases (- Inflow)</th>
                          <th className="px-4 py-3 text-right">Expenses (- Wages)</th>
                          <th className="px-4 py-3 text-right">Net Daily Cash</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {dailyTimeline.map((row, idx) => (
                          <tr key={idx} className="hover:bg-muted/10">
                            <td className="px-4 py-2.5 font-mono font-bold text-muted-foreground">{row.date}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-emerald-600 font-bold">+ ₹{row.sales.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-rose-600">- ₹{row.purchases.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-rose-500">- ₹{row.expenses.toLocaleString()}</td>
                            <td className={`px-4 py-2.5 text-right font-mono font-black ${row.net >= 0 ? "text-emerald-700 bg-emerald-50/20" : "text-rose-700 bg-rose-50/20"}`}>
                              ₹{row.net.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                        {dailyTimeline.length === 0 && (
                          <tr>
                            <td colSpan={5} className="text-center py-6 text-muted-foreground">No financial activity recorded in this period.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
