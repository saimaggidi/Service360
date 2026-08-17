import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  customers as mockCustomers,
  invoices as mockInvoices,
  expenses as mockExpenses,
  purchaseOrders as mockPurchaseOrders,
  serviceCalls as mockServiceCalls,
} from "@/lib/mock-data";
import { leadRows } from "./leads";
import { 
  Search, 
  Download, 
  Eye, 
  ArrowLeft, 
  Filter, 
  RotateCcw, 
  TrendingUp, 
  Coins, 
  Wallet, 
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { StatusBadge } from "@/components/data-primitives";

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

export interface ReportItem {
  id: number;
  title: string;
  subtitle: string;
}

export interface ReportCategory {
  categoryName: string;
  reports: ReportItem[];
}

const reportsSchema: ReportCategory[] = [
  {
    categoryName: "Main Transactions Reports",
    reports: [
      { id: 1, title: "1. Calls Report", subtitle: "(get Calls Information)" },
      { id: 2, title: "2. Sale Report", subtitle: "(get Customer Contract Sale Information)" },
      { id: 3, title: "3. Expense Report", subtitle: "(get Expense Information)" },
      { id: 4, title: "4. Time Sheet Report", subtitle: "(Get Daywise Start & End Time List)" },
    ],
  },
  {
    categoryName: "Payment Reports",
    reports: [
      { id: 5, title: "5. Customer Payment Report Gst Bills", subtitle: "(gst Bills)" },
      { id: 6, title: "6. Customer Billing Product Report", subtitle: "(customer Billing Product Report)" },
      { id: 7, title: "7. Customer Payment Report Non Gst Bills", subtitle: "(non Gst Bills)" },
      { id: 8, title: "8. Customer Payment Report", subtitle: "(gst & Non Gst Payments Combine)" },
      { id: 9, title: "9. Customer Payment Installment Report", subtitle: "(get Payment Installment Report)" },
    ],
  },
  {
    categoryName: "Amc Reports",
    reports: [
      { id: 10, title: "10. Customer Contract Expiry Report", subtitle: "(get Customer List Whose Contract Getting Expire)" },
      { id: 11, title: "11. Customer Service Due Report", subtitle: "(get Customer List Whose Amc Service Is Due)" },
      { id: 12, title: "12. Live Active Contract Customer Report", subtitle: "(get Live Active Contract Customer Details List)" },
      { id: 13, title: "13. Dead Expire Contract Customer Report", subtitle: "(get Dead Expire Contract Customer Details List)" },
    ],
  },
  {
    categoryName: "Miscellaneous Reports",
    reports: [
      { id: 14, title: "14. Customer Data Export", subtitle: "(get Customer Details in Excel format)" },
      { id: 15, title: "15. Material Inward Outward Report", subtitle: "(material Inward Outward Report)" },
    ],
  },
  {
    categoryName: "Spares Inventory Reports",
    reports: [
      { id: 16, title: "16. Issue Report", subtitle: "(issue_report)" },
      { id: 17, title: "17. Call Spares Report", subtitle: "(get Details Of Spares Used In Individual Calls)" },
      { id: 18, title: "18. Purchase Report", subtitle: "(purchase_report)" },
      { id: 19, title: "19. Spare Consume Summary Report", subtitle: "(get Spares List Along With Consume Count)" },
      { id: 20, title: "20. Purchase Product Report", subtitle: "(purchase_product_report)" },
      { id: 21, title: "21. Technician Spare Summary Report", subtitle: "(get Single Technician Spares Consume List Along With Consume Count)" },
      { id: 22, title: "22. Technician Spare Issue Consume Report", subtitle: "(get Single Technician Spares Issue & Consume Count Summary List)" },
      { id: 23, title: "23. Issue Product Report", subtitle: "(get List Of Spares Details Issued To Technicians)" },
      { id: 24, title: "24. Issue Delete Reason", subtitle: "(issue_delete_reason)" },
      { id: 25, title: "25. Issue Product Summary Report", subtitle: "(issue Product Summary Report)" },
    ],
  },
  {
    categoryName: "Lead Management Reports",
    reports: [
      { id: 26, title: "26. Enquiry Followup Report", subtitle: "(enquiry_followup_report)" },
      { id: 27, title: "27. Enquiry Report", subtitle: "(get Enquiry/lead Information)" },
    ],
  },
];

export function ReportsPage() {
  const router = useRouter();
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);

  // Filters
  const [searchVal, setSearchVal] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [techFilter, setTechFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [supplierFilter, setSupplierFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [customerTypeFilter, setCustomerTypeFilter] = useState("All");
  const [actionTypeFilter, setActionTypeFilter] = useState("All");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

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

  const serviceList = useMemo(() => {
    if (typeof window === "undefined") return mockServiceCalls;
    const saved = localStorage.getItem("service_list_data");
    return saved ? JSON.parse(saved) : mockServiceCalls;
  }, []);

  const leadsList = useMemo(() => leadRows, []);

  // Detailed Report Matrix Base Data
  const rawReportDetails = useMemo(() => {
    if (selectedReportId === null) return null;

    let title = "";
    let description = "";
    let headers: string[] = [];
    let rows: any[][] = [];

    switch (selectedReportId) {
      case 1:
        title = "Calls Report";
        description = "Provides complete service call logs, assigned technicians, scheduling dates, and visit statuses.";
        headers = ["Call ID", "Customer Name", "Scheduled Date", "Technician", "Priority", "Status"];
        rows = serviceList.map((s: any) => [
          s.id,
          s.customer || s.customerName || "General Client",
          s.scheduledDate || s.scheduled || "—",
          s.technician || s.tech || "—",
          s.priority || "Medium",
          s.status || "Pending"
        ]);
        break;
      case 2:
        title = "Sale Report";
        description = "Analyzes outward billing invoices, product sales, contracts values, and payment status.";
        headers = ["Invoice ID", "Customer Name", "Billing Date", "Product Billed", "Amount Paid", "Status"];
        rows = invoicesList.map((inv: any) => [
          inv.id,
          inv.customerName,
          inv.date,
          inv.productName || "Purifier Maintenance",
          `₹${inv.amount.toLocaleString("en-IN")}`,
          inv.status
        ]);
        break;
      case 3:
        title = "Expense Report";
        description = "Tracks office operating expenses, fuel allowances, travel costs, and vendor payouts.";
        headers = ["Expense ID", "Category", "Payment Date", "Amount Spent", "Authorized By", "Description"];
        rows = expenseList.map((exp: any) => [
          exp.id,
          exp.category,
          exp.date,
          `₹${exp.amount.toLocaleString("en-IN")}`,
          exp.techName || "Admin",
          exp.description
        ]);
        break;
      case 4:
        title = "Time Sheet Report";
        description = "Lists day-wise login and logout times recorded by field technician staff.";
        headers = ["Date", "Technician", "Check-in Time", "Checkout Time", "Status", "Total Working Hours"];
        rows = [
          ["2026-08-15", "Rahul Sharma", "09:00 AM", "06:15 PM", "Completed", "9 hrs 15 mins"],
          ["2026-08-15", "Sneha Iyer", "08:45 AM", "05:30 PM", "Completed", "8 hrs 45 mins"],
          ["2026-08-15", "Priya Nair", "09:15 AM", "06:00 PM", "Completed", "8 hrs 45 mins"],
          ["2026-08-15", "Ahmed Khan", "09:00 AM", "07:00 PM", "Completed", "10 hrs"],
          ["2026-08-15", "Vikram Rao", "09:30 AM", "05:45 PM", "Completed", "8 hrs 15 mins"],
        ];
        break;
      case 5:
        title = "Customer Payment Report Gst Bills";
        description = "Outward invoices generated under corporate accounts containing standard GST billing fields.";
        headers = ["Invoice ID", "Corporate Customer", "Date", "Taxable Value", "CGST (9%)", "SGST (9%)", "Total Amount"];
        rows = invoicesList
          .filter((inv: any) => inv.customerName.toLowerCase().includes("hospital") || inv.customerName.toLowerCase().includes("manufacturing"))
          .map((inv: any) => {
            const taxable = inv.amount / 1.18;
            const gst = inv.amount - taxable;
            return [
              inv.id,
              inv.customerName,
              inv.date,
              `₹${Math.round(taxable).toLocaleString("en-IN")}`,
              `₹${Math.round(gst / 2).toLocaleString("en-IN")}`,
              `₹${Math.round(gst / 2).toLocaleString("en-IN")}`,
              `₹${inv.amount.toLocaleString("en-IN")}`
            ];
          });
        break;
      case 6:
        title = "Customer Billing Product Report";
        description = "Detailed list of invoices categorised and itemised based on product interest sales.";
        headers = ["Invoice ID", "Customer Name", "Product Item", "Sale Price", "Billing Date"];
        rows = invoicesList.map((inv: any) => [
          inv.id,
          inv.customerName,
          inv.productName || "Standard SLA Plan",
          `₹${inv.amount.toLocaleString("en-IN")}`,
          inv.date
        ]);
        break;
      case 7:
        title = "Customer Payment Report Non Gst Bills";
        description = "List of payments and outward receipts generated for non-registered retail clients (Non-GST).";
        headers = ["Receipt ID", "Retail Customer", "Billing Date", "Amount Collected", "Payment Mode"];
        rows = invoicesList
          .filter((inv: any) => !inv.customerName.toLowerCase().includes("hospital") && !inv.customerName.toLowerCase().includes("manufacturing"))
          .map((inv: any) => [
            inv.id.replace("INV", "REC"),
            inv.customerName,
            inv.date,
            `₹${inv.amount.toLocaleString("en-IN")}`,
            inv.paymentMode || "Cash / UPI"
          ]);
        break;
      case 8:
        title = "Customer Payment Report";
        description = "Combined outward financial transaction ledger containing both GST and Non-GST bills.";
        headers = ["Bill ID", "Customer Name", "Date", "Category", "Base Price", "GST Tax", "Total Value"];
        rows = invoicesList.map((inv: any) => {
          const isGst = inv.customerName.toLowerCase().includes("hospital") || inv.customerName.toLowerCase().includes("manufacturing");
          const taxable = isGst ? inv.amount / 1.18 : inv.amount;
          const tax = isGst ? inv.amount - taxable : 0;
          return [
            inv.id,
            inv.customerName,
            inv.date,
            isGst ? "GST Invoice" : "Non-GST Bill",
            `₹${Math.round(taxable).toLocaleString("en-IN")}`,
            `₹${Math.round(tax).toLocaleString("en-IN")}`,
            `₹${inv.amount.toLocaleString("en-IN")}`
          ];
        });
        break;
      case 9:
        title = "Customer Payment Installment Report";
        description = "Lists contract installments and outstanding EMI balances pending from retail customers.";
        headers = ["Installment ID", "Customer Name", "Total Agreement Value", "Installment Paid", "Balance Due", "Due Date", "Status"];
        rows = [
          ["EMI-901", "Green Valley Apts", "₹1,28,500", "₹32,125", "₹96,375", "2026-08-25", "Partially Paid"],
          ["EMI-902", "Sunrise Hospital", "₹12,40,000", "₹4,13,333", "₹8,26,667", "2026-09-01", "Current"],
          ["EMI-903", "Metro Residency", "₹48,000", "₹16,000", "₹32,000", "2026-08-20", "Overdue"],
          ["EMI-904", "Acme Manufacturing", "₹4,84,000", "₹4,84,000", "₹0", "2026-07-15", "Settled"],
        ];
        break;
      case 10:
        title = "Customer Contract Expiry Report";
        description = "List of active SLAs and warranties reaching expiration term soon (within 60 days).";
        headers = ["Customer Name", "Plan Code / Contract", "Start Date", "Expiry Date", "Days Left", "SLA Status"];
        rows = [
          ["Acme Manufacturing", "AMC-HVAC-50", "2025-08-15", "2026-08-15", "0 days", "Expired"],
          ["Green Valley Apts", "WTY-RO-99", "2025-10-12", "2026-10-12", "57 days", "Active"],
          ["Metro Residency", "AMC-SOLAR-05", "2025-09-01", "2026-09-01", "16 days", "Expiring Soon"],
          ["Sunrise Hospital", "AMC-CHILL-12", "2025-07-20", "2026-07-20", "-27 days", "Expired"],
        ];
        break;
      case 11:
        title = "Customer Service Due Report";
        description = "Identifies customer accounts whose scheduled preventive maintenance service checkups are due.";
        headers = ["Customer Name", "Plan Billed", "Service Due Date", "Technician", "Priority", "Status"];
        rows = serviceList
          .filter((s: any) => s.status === "Pending")
          .map((s: any) => [
            s.customer || s.customerName || "General Client",
            s.type || "AMC Visit",
            s.scheduledDate || s.scheduled || "—",
            s.technician || s.tech || "—",
            s.priority || "Medium",
            s.status
          ]);
        break;
      case 12:
        title = "Live Active Contract Customer Report";
        description = "Profiles of accounts currently supported under active and valid AMC/SLA contracts.";
        headers = ["Customer ID", "Customer Name", "Active Plan Name", "Contract Value", "Valid Up To", "Status"];
        rows = customerList
          .filter((c: any) => c.status === "Active" || c.status === "VIP")
          .map((c: any) => [
            c.id,
            c.name,
            c.industry === "HVAC" ? "HVAC Premium SLA" : "Water Purifier Standard AMC",
            `₹${(c.value || 85000).toLocaleString("en-IN")}`,
            "2027-02-28",
            "Active Support"
          ]);
        break;
      case 13:
        title = "Dead Expire Contract Customer Report";
        description = "Lists historical customers whose contract terms have expired and require renewal campaign actions.";
        headers = ["Customer ID", "Customer Name", "Contact Phone", "Last Active Plan", "Expired On", "Days Expired"];
        rows = customerList
          .filter((c: any) => c.amc === "Expired" || c.status === "Inactive")
          .map((c: any) => [
            c.id,
            c.name,
            c.phone,
            "Basic Purifier Maintenance Plan",
            "2026-06-30",
            "47 Days"
          ]);
        break;
      case 14:
        title = "Customer Data Export";
        description = "Master export sheet containing onboarding directories, phone details, operational zones, and GST records.";
        headers = ["Customer ID", "Customer Name", "GST ID", "Phone Number", "Operational City", "Account Type", "Status"];
        rows = customerList.map((c: any) => [
          c.id,
          c.name,
          c.gstId || "N/A — Retail",
          c.phone,
          c.city || "Bengaluru",
          c.type,
          c.status
        ]);
        break;
      case 15:
        title = "Material Inward Outward Report";
        description = "Inventory stock movements logging check-ins from suppliers and checkout distributions to technicians.";
        headers = ["Log ID", "Spare Part Name", "Quantity", "Action Type", "Date Logged", "Incharge Person"];
        rows = [
          ["INV-IO-101", "75 GPD Membrane Filter", "50 Units", "Inward (Supplier)", "2026-08-10", "Admin Office"],
          ["INV-IO-102", "24V DC Booster Pump", "10 Units", "Outward (Tech Issue)", "2026-08-12", "Rahul Sharma"],
          ["INV-IO-103", "Carbon Block Cartridge", "15 Units", "Outward (Tech Issue)", "2026-08-13", "Sneha Iyer"],
          ["INV-IO-104", "Sediment housing O-Ring", "100 Units", "Inward (Supplier)", "2026-08-14", "Admin Office"],
          ["INV-IO-105", "UV Lamp Assembly 11W", "5 Units", "Outward (Tech Issue)", "2026-08-15", "Priya Nair"],
        ];
        break;
      case 16:
        title = "Issue Report";
        description = "Tracks spare parts issued to various technicians for their daily field visits.";
        headers = ["Issue ID", "Technician Name", "Part Issued", "Quantity Issued", "Issue Date", "Warehouse Rep"];
        rows = [
          ["IS-801", "Rahul Sharma", "24V DC Booster Pump", "2 Units", "2026-08-14", "S. Kumar"],
          ["IS-802", "Sneha Iyer", "Carbon Block Cartridge 10-inch", "4 Units", "2026-08-14", "S. Kumar"],
          ["IS-803", "Priya Nair", "75 GPD RO Membrane Filter", "3 Units", "2026-08-15", "S. Kumar"],
          ["IS-804", "Vikram Rao", "UV Lamp Assembly 11W", "2 Units", "2026-08-15", "S. Kumar"],
        ];
        break;
      case 17:
        title = "Call Spares Report";
        description = "Spares consumed directly under customer accounts matching specific service ticket IDs.";
        headers = ["Ticket ID", "Customer Name", "Part Name", "Quantity Consumed", "Price Charged", "Usage Status"];
        rows = [
          ["SR-W101", "Acme Manufacturing", "Carbon Block Cartridge", "1 Unit", "₹650", "Completed"],
          ["SR-W102", "Green Valley Apts", "75 GPD Membrane Filter", "2 Units", "₹3,700", "Completed"],
          ["SR-W104", "Sunrise Hospital", "UV Lamp Assembly 11W", "1 Unit", "₹1,200", "Completed"],
        ];
        break;
      case 18:
        title = "Purchase Report";
        description = "Summary of inward purchase orders shared with stock suppliers and spare parts distributors.";
        headers = ["PO Reference", "Supplier Name", "Order Date", "Items Count", "Total Cost", "Delivery Status"];
        rows = purchaseList.map((po: any) => [
          po.id,
          po.supplierName || "Apex Distributors Ltd",
          po.date,
          po.itemCount || "8 Line Items",
          `₹${po.amount.toLocaleString("en-IN")}`,
          po.status
        ]);
        break;
      case 19:
        title = "Spare Consume Summary Report";
        description = "Consolidated spare parts usage statistics and remaining physical stock counts.";
        headers = ["Part Name", "Category", "Consumed Qty (YTD)", "Total Sales Value", "Current Warehouse Stock"];
        rows = [
          ["75 GPD RO Membrane Filter", "Filters", "84 Units", "₹1,55,400", "125 Units"],
          ["Carbon Block Cartridge", "Cartridges", "128 Units", "₹83,200", "42 Units"],
          ["24V DC Booster Pump", "Electricals", "45 Units", "₹1,08,000", "18 Units"],
          ["UV Lamp Assembly 11W", "Sterilization", "32 Units", "₹38,400", "11 Units"],
        ];
        break;
      case 20:
        title = "Purchase Product Report";
        description = "Inward materials received detailed breakdown by item name, purchase cost, and supplier.";
        headers = ["PO ID", "Item Purchased", "Supplier Name", "Units Bought", "Purchase Rate", "Total Cost"];
        rows = purchaseList.map((po: any) => [
          po.id,
          po.productName || "75 GPD RO Membrane Filter",
          po.supplierName || "Apex Distributors Ltd",
          "50 Units",
          "₹1,150",
          `₹${po.amount.toLocaleString("en-IN")}`
        ]);
        break;
      case 21:
        title = "Technician Spare Summary Report";
        description = "Quantity of spare parts consumed by individual technician personnel in field operations.";
        headers = ["Technician Name", "Spare Item Name", "Total Consumed Qty", "Estimated Valuation"];
        rows = [
          ["Rahul Sharma", "24V DC Booster Pump", "12 Units", "₹28,800"],
          ["Rahul Sharma", "Carbon Block Cartridge", "28 Units", "₹18,200"],
          ["Sneha Iyer", "75 GPD RO Membrane Filter", "18 Units", "₹33,300"],
          ["Priya Nair", "UV Lamp Assembly 11W", "9 Units", "₹10,800"],
        ];
        break;
      case 22:
        title = "Technician Spare Issue Consume Report";
        description = "Reconciliation audit listing spare parts issued to technician vs actually consumed in jobs.";
        headers = ["Technician", "Spare Item", "Quantity Issued", "Quantity Consumed", "Stock Balance in Hand"];
        rows = [
          ["Rahul Sharma", "24V DC Booster Pump", "15 Units", "12 Units", "3 Units"],
          ["Sneha Iyer", "75 GPD Membrane Filter", "20 Units", "18 Units", "2 Units"],
          ["Priya Nair", "Carbon Block Cartridge", "35 Units", "32 Units", "3 Units"],
          ["Ahmed Khan", "UV Lamp Assembly 11W", "10 Units", "8 Units", "2 Units"],
        ];
        break;
      case 23:
        title = "Issue Product Report";
        description = "Log of capital products and complete equipment units issued to technician vehicles.";
        headers = ["Issue Ref", "Technician Name", "Product Issued", "Serial Number", "Issue Date", "Vehicle Assigned"];
        rows = [
          ["IS-P-201", "Rahul Sharma", "Commercial RO Plant 250 LPH", "SN-COMM-89912", "2026-08-10", "KA-03-ME-9021"],
          ["IS-P-202", "Sneha Iyer", "Domestic RO System Alkaline", "SN-DOM-11202", "2026-08-11", "KA-03-ME-4451"],
        ];
        break;
      case 24:
        title = "Issue Delete Reason";
        description = "Logs of deleted issue transactions detailing reasons provided by administrators.";
        headers = ["Log ID", "Modified By", "Deleted Issue Reference", "Reason for Deletion", "Log Date & Time"];
        rows = [
          ["DEL-401", "Admin. Sanjay", "IS-805 (Priya Nair)", "Wrong quantity entered — corrected in IS-806", "2026-08-14 11:20 AM"],
          ["DEL-402", "Admin. Sanjay", "IS-P-199 (Rahul S)", "Customer request cancelled — product returned", "2026-08-15 03:45 PM"],
        ];
        break;
      case 25:
        title = "Issue Product Summary Report";
        description = "Aggregated count of devices and equipment units currently issued to field operations.";
        headers = ["Product Category", "Total Units Issued", "Units Installed", "Units Returned to Warehouse", "Stock Balance"];
        rows = [
          ["Commercial Water Purifier", "15 Units", "12 Units", "2 Units", "1 Unit"],
          ["Domestic RO Purifiers", "48 Units", "40 Units", "5 Units", "3 Units"],
          ["Solar panel modules", "120 Modules", "110 Modules", "8 Modules", "2 Modules"],
        ];
        break;
      case 26:
        title = "Enquiry Followup Report";
        description = "Lead interaction logs, callbacks schedules, channel tracking, and outcome remarks.";
        headers = ["Enquiry ID", "Customer Name", "Inquiry Product", "Last Callback Date", "Next Scheduled Date", "Outcome Summary"];
        rows = leadsList.map((l: any) => [
          l.id,
          l.customer,
          l.product,
          "2026-08-10",
          l.followUp || "—",
          l.status
        ]);
        break;
      case 27:
        title = "Enquiry Report";
        description = "Basic CRM lead capture details, contact channels, product interests, and funnel stages.";
        headers = ["Lead ID", "Customer Name", "Contact Phone", "Location", "Product Interest", "Current Stage"];
        rows = leadsList.map((l: any) => [
          l.id,
          l.customer,
          l.phone,
          l.address || "Bengaluru",
          l.product,
          l.status
        ]);
        break;
    }

    return {
      title,
      description,
      headers,
      rows
    };
  }, [selectedReportId, invoicesList, purchaseList, expenseList, customerList, serviceList, leadsList]);

  // Determine dynamic column indexes for dates, status, and categories
  const columnIndices = useMemo(() => {
    if (!rawReportDetails) return { dateIdx: -1, statusIdx: -1, typeIdx: -1, techIdx: -1, priorityIdx: -1, supplierIdx: -1, cityIdx: -1 };
    
    const headers = rawReportDetails.headers.map(h => h.toLowerCase());
    const dateIdx = headers.findIndex(h => 
      h.includes("date") || 
      h.includes("time") || 
      h.includes("scheduled")
    );
    const statusIdx = headers.findIndex(h => 
      h.includes("status") || 
      h.includes("stage") ||
      h.includes("sla status")
    );
    const typeIdx = headers.findIndex(h => 
      h.includes("category") || 
      h.includes("channel") || 
      h.includes("product") || 
      h.includes("spare part") || 
      h.includes("item") || 
      h.includes("spare item")
    );
    const techIdx = headers.findIndex(h => 
      h.includes("technician") || 
      h.includes("authorized") || 
      h.includes("rep") || 
      h.includes("incharge") || 
      h.includes("by")
    );
    const priorityIdx = headers.findIndex(h => h.includes("priority"));
    const supplierIdx = headers.findIndex(h => h.includes("supplier"));
    const cityIdx = headers.findIndex(h => h.includes("city") || h.includes("location") || h.includes("area") || h.includes("address"));

    return { dateIdx, statusIdx, typeIdx, techIdx, priorityIdx, supplierIdx, cityIdx };
  }, [rawReportDetails]);

  // Dynamically map filters based on selected report headers
  const supportedFilters = useMemo(() => {
    if (!rawReportDetails) return {
      hasDate: false,
      hasTech: false,
      hasPriority: false,
      hasStatus: false,
      hasType: false,
      hasSupplier: false,
      hasCity: false,
      hasCustomerType: false,
      hasActionType: false
    };

    const headers = rawReportDetails.headers.map(h => h.toLowerCase());

    return {
      hasDate: headers.some(h => h.includes("date") || h.includes("scheduled") || h.includes("time")),
      hasTech: headers.some(h => h.includes("technician") || h.includes("authorized") || h.includes("rep") || h.includes("incharge") || h.includes("by")),
      hasPriority: headers.some(h => h.includes("priority")),
      hasStatus: headers.some(h => h.includes("status") || h.includes("stage") || h.includes("sla status")),
      hasType: headers.some(h => h.includes("product") || h.includes("category") || h.includes("part") || h.includes("item")),
      hasSupplier: headers.some(h => h.includes("supplier")),
      hasCity: headers.some(h => h.includes("city") || h.includes("location") || h.includes("area") || h.includes("address")),
      hasCustomerType: selectedReportId === 2 || selectedReportId === 8 || headers.some(h => h.includes("account type") || h.includes("bill type")),
      hasActionType: headers.some(h => h.includes("action type") || h.includes("transaction type"))
    };
  }, [rawReportDetails, selectedReportId]);

  // Unique lists for status and types
  const filterOptions = useMemo(() => {
    if (!rawReportDetails) return { techs: [], priorities: [], statuses: [], types: [], suppliers: [], cities: [], customerTypes: ["Corporate", "Retail"], actionTypes: ["Inward", "Outward"] };

    const techs = new Set<string>();
    const priorities = new Set<string>();
    const statuses = new Set<string>();
    const types = new Set<string>();
    const suppliers = new Set<string>();
    const cities = new Set<string>();

    rawReportDetails.rows.forEach(row => {
      if (columnIndices.techIdx !== -1 && row[columnIndices.techIdx]) techs.add(String(row[columnIndices.techIdx]));
      if (columnIndices.priorityIdx !== -1 && row[columnIndices.priorityIdx]) priorities.add(String(row[columnIndices.priorityIdx]));
      if (columnIndices.statusIdx !== -1 && row[columnIndices.statusIdx]) statuses.add(String(row[columnIndices.statusIdx]));
      if (columnIndices.typeIdx !== -1 && row[columnIndices.typeIdx]) types.add(String(row[columnIndices.typeIdx]));
      if (columnIndices.supplierIdx !== -1 && row[columnIndices.supplierIdx]) suppliers.add(String(row[columnIndices.supplierIdx]));
      if (columnIndices.cityIdx !== -1 && row[columnIndices.cityIdx]) cities.add(String(row[columnIndices.cityIdx]));
    });

    return {
      techs: Array.from(techs),
      priorities: Array.from(priorities),
      statuses: Array.from(statuses),
      types: Array.from(types),
      suppliers: Array.from(suppliers),
      cities: Array.from(cities),
      customerTypes: ["Corporate", "Retail"],
      actionTypes: ["Inward", "Outward"]
    };
  }, [rawReportDetails, columnIndices]);

  // Apply filters on rows
  const filteredRows = useMemo(() => {
    if (!rawReportDetails) return [];

    return rawReportDetails.rows.filter((row: any[]) => {
      // 1. Text search
      if (searchVal.trim()) {
        const matchesQ = row.some(val => 
          String(val).toLowerCase().includes(searchVal.toLowerCase())
        );
        if (!matchesQ) return false;
      }

      // 2. Date range check
      if (columnIndices.dateIdx !== -1) {
        const rowDateStr = row[columnIndices.dateIdx];
        if (rowDateStr && rowDateStr !== "—") {
          const dateVal = new Date(rowDateStr);
          if (!isNaN(dateVal.getTime())) {
            if (startDate) {
              const start = new Date(startDate);
              start.setHours(0, 0, 0, 0);
              if (dateVal < start) return false;
            }
            if (endDate) {
              const end = new Date(endDate);
              end.setHours(23, 59, 59, 999);
              if (dateVal > end) return false;
            }
          }
        }
      }

      // 3. Technician filter
      if (techFilter !== "All" && columnIndices.techIdx !== -1) {
        if (String(row[columnIndices.techIdx]) !== techFilter) return false;
      }

      // 4. Priority filter
      if (priorityFilter !== "All" && columnIndices.priorityIdx !== -1) {
        if (String(row[columnIndices.priorityIdx]) !== priorityFilter) return false;
      }

      // 5. Status filter
      if (statusFilter !== "All" && columnIndices.statusIdx !== -1) {
        if (String(row[columnIndices.statusIdx]) !== statusFilter) return false;
      }

      // 6. Type / Category Filter
      if (typeFilter !== "All" && columnIndices.typeIdx !== -1) {
        if (String(row[columnIndices.typeIdx]) !== typeFilter) return false;
      }

      // 7. Supplier Filter
      if (supplierFilter !== "All" && columnIndices.supplierIdx !== -1) {
        if (String(row[columnIndices.supplierIdx]) !== supplierFilter) return false;
      }

      // 8. City / Location / Area Filter
      if (cityFilter !== "All" && columnIndices.cityIdx !== -1) {
        if (String(row[columnIndices.cityIdx]) !== cityFilter) return false;
      }

      // 9. Customer Type filter (Corporate vs Retail/Housing)
      if (customerTypeFilter !== "All") {
        const customerNameVal = String(row[1] || "");
        const isCorporate = customerNameVal.toLowerCase().includes("hospital") || customerNameVal.toLowerCase().includes("manufacturing") || customerNameVal.toLowerCase().includes("corp") || customerNameVal.toLowerCase().includes("ltd") || customerNameVal.toLowerCase().includes("offices") || customerNameVal.toLowerCase().includes("apts") || customerNameVal.toLowerCase().includes("residency");
        
        if (customerTypeFilter === "Corporate" && !isCorporate) return false;
        if (customerTypeFilter === "Retail" && isCorporate) return false;
      }

      // 10. Action Type filter
      if (actionTypeFilter !== "All") {
        const headers = rawReportDetails.headers.map(h => h.toLowerCase());
        const actionIdx = headers.findIndex(h => h.includes("action") || h.includes("transaction"));
        if (actionIdx !== -1 && !String(row[actionIdx]).includes(actionTypeFilter)) return false;
      }

      return true;
    });
  }, [
    rawReportDetails, 
    searchVal, 
    startDate, 
    endDate, 
    techFilter, 
    priorityFilter, 
    statusFilter, 
    typeFilter, 
    supplierFilter, 
    cityFilter, 
    customerTypeFilter, 
    actionTypeFilter, 
    columnIndices
  ]);

  // Paginated Rows
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return filteredRows.slice(startIdx, startIdx + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;

  const handleResetFilters = () => {
    setSearchVal("");
    setStartDate("");
    setEndDate("");
    setTechFilter("All");
    setPriorityFilter("All");
    setStatusFilter("All");
    setTypeFilter("All");
    setSupplierFilter("All");
    setCityFilter("All");
    setCustomerTypeFilter("All");
    setActionTypeFilter("All");
    setCurrentPage(1);
    toast.success("Filters reset successfully");
  };

  const handleExportCSV = () => {
    if (!rawReportDetails) return;

    let csvContent = "";
    csvContent += `Report: ${rawReportDetails.title}\n`;
    csvContent += `Description: ${rawReportDetails.description}\n\n`;
    csvContent += rawReportDetails.headers.join(",") + "\n";
    
    filteredRows.forEach((row) => {
      const sanitized = row.map((val) => `"${String(val).replace(/"/g, '""')}"`);
      csvContent += sanitized.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${rawReportDetails.title.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success(`Exported ${filteredRows.length} report rows successfully!`);
  };

  // Stats for the full-page detailed view
  const reportStats = useMemo(() => {
    if (!rawReportDetails) return { count: 0, sum: 0 };
    
    let sum = 0;
    let priceColIdx = rawReportDetails.headers.findIndex(h => 
      h.toLowerCase().includes("amount") || 
      h.toLowerCase().includes("value") || 
      h.toLowerCase().includes("cost") || 
      h.toLowerCase().includes("price") || 
      h.toLowerCase().includes("total")
    );

    filteredRows.forEach(row => {
      if (priceColIdx !== -1 && row[priceColIdx]) {
        const cleanStr = String(row[priceColIdx]).replace(/[^\d.-]/g, "");
        const num = parseFloat(cleanStr);
        if (!isNaN(num)) sum += num;
      }
    });

    return {
      count: filteredRows.length,
      sum
    };
  }, [rawReportDetails, filteredRows]);

  // Dynamically calculate status and category breakdowns
  const reportBreakdowns = useMemo(() => {
    if (!rawReportDetails) return { statusCounts: {}, typeCounts: {} };

    const statusCounts: Record<string, number> = {};
    const typeCounts: Record<string, number> = {};

    filteredRows.forEach((row) => {
      if (columnIndices.statusIdx !== -1 && row[columnIndices.statusIdx]) {
        const key = String(row[columnIndices.statusIdx]);
        statusCounts[key] = (statusCounts[key] || 0) + 1;
      }
      if (columnIndices.typeIdx !== -1 && row[columnIndices.typeIdx]) {
        const key = String(row[columnIndices.typeIdx]);
        typeCounts[key] = (typeCounts[key] || 0) + 1;
      }
    });

    return {
      statusCounts,
      typeCounts
    };
  }, [rawReportDetails, filteredRows, columnIndices]);

    return (
    <AppShell
      title={selectedReportId === null ? "Reports Catalog" : rawReportDetails?.title}
      subtitle={selectedReportId === null ? "Generate comprehensive transactions, payments, AMC, spares, and leads reports." : rawReportDetails?.description}
      actions={
        selectedReportId !== null ? (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedReportId(null)}
              className="h-9 text-xs font-bold gap-1 cursor-pointer border-border bg-background"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Catalog
            </Button>
            <Button
              size="sm"
              onClick={handleExportCSV}
              className="h-9 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/90 text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export Excel
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-6">
        {selectedReportId === null ? (
          /* ================= CATALOG GRID VIEW ================= */
          <>
            {/* Category Header breadcrumb and details description */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-3.5 shadow-sm">
              <div className="text-[11px] font-bold text-primary flex items-center gap-1">
                MIS Report &gt; Category
              </div>
              <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed font-sans">
                <span className="font-semibold text-slate-800">Report :</span>Provides various reports related to calls, sales, payments, expenses, AMC contracts, and technician activities. It helps monitor business performance and generate useful management reports.
              </p>
            </div>

            {/* Dashboard Sections Grid */}
            <div className="space-y-6">
              {reportsSchema.map((cat, catIdx) => (
                <div key={catIdx} className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                    <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                    <h2 className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      {cat.categoryName}
                    </h2>
                  </div>
                  
                  <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {cat.reports.map((r) => (
                      <Card
                        key={r.id}
                        onClick={() => {
                          setSelectedReportId(r.id);
                          handleResetFilters();
                        }}
                        className="border border-slate-100 hover:border-primary bg-card rounded-xl shadow-xs hover:shadow-sm hover:bg-slate-50/20 transition-all duration-150 cursor-pointer flex flex-col justify-between"
                      >
                        <div className="p-4 space-y-1 select-none">
                          <h3 className="text-xs font-bold text-[#1e3a5f] flex items-center justify-between">
                            {r.title}
                          </h3>
                          <p className="text-[10px] text-muted-foreground leading-snug font-medium">
                            {r.subtitle}
                          </p>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* ================= FULL PAGE DETAILED REPORT VIEW ================= */
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* KPI statistics panel */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              <Card className="border border-slate-100 shadow-sm p-4 bg-card rounded-xl">
                <span className="text-[10px] text-slate-500 font-black uppercase tracking-wider block">Generated Count</span>
                <span className="text-lg font-black text-slate-900 block mt-1">{filteredRows.length} Rows</span>
              </Card>
              {reportStats.sum > 0 && (
                <Card className="border border-slate-100 shadow-sm p-4 bg-card rounded-xl col-span-1 sm:col-span-2">
                  <span className="text-[10px] text-slate-500 font-black uppercase tracking-wider block">Valuation Total</span>
                  <span className="text-lg font-black text-slate-900 block mt-1">₹{reportStats.sum.toLocaleString("en-IN")}</span>
                </Card>
              )}
            </div>

            {/* Analytics Visual Breakdown Panels */}
            {(Object.keys(reportBreakdowns.statusCounts).length > 0 || Object.keys(reportBreakdowns.typeCounts).length > 0) && (
              <div className="grid gap-4 md:grid-cols-2">
                {/* Status distribution card */}
                {Object.keys(reportBreakdowns.statusCounts).length > 0 && (
                  <Card className="border border-slate-100 shadow-sm p-4 bg-card rounded-xl">
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-wider block mb-3">Status / Stage Distribution</span>
                    <div className="space-y-2.5">
                      {Object.entries(reportBreakdowns.statusCounts).map(([status, count]) => {
                        const total = filteredRows.length || 1;
                        const pct = Math.round((count / total) * 100);
                        const isSuccess = status === "Completed" || status === "Settled" || status === "Active Support" || status === "Current";
                        const isWarning = status === "Pending" || status === "Partially Paid" || status === "Expiring Soon";
                        const isDanger = status === "Cancelled" || status === "Expired" || status === "Overdue";
                        const barColor = isSuccess ? "bg-emerald-500" : isWarning ? "bg-amber-500" : isDanger ? "bg-rose-500" : "bg-primary";
                        return (
                          <div key={status} className="space-y-1">
                            <div className="flex justify-between text-xs font-semibold text-slate-700">
                              <span>{status}</span>
                              <span>{count} ({pct}%)</span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full ${barColor} transition-all duration-300`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}

                {/* Category/Type distribution card */}
                {Object.keys(reportBreakdowns.typeCounts).length > 0 && (
                  <Card className="border border-slate-100 shadow-sm p-4 bg-card rounded-xl">
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-wider block mb-3">Product / Category Breakdown</span>
                    <div className="space-y-2.5">
                      {Object.entries(reportBreakdowns.typeCounts).map(([type, count]) => {
                        const total = filteredRows.length || 1;
                        const pct = Math.round((count / total) * 100);
                        return (
                          <div key={type} className="space-y-1">
                            <div className="flex justify-between text-xs font-semibold text-slate-700">
                              <span>{type}</span>
                              <span>{count} ({pct}%)</span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-primary/75 transition-all duration-300" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}
              </div>
            )}

            {/* Filter toolbar block */}
            <Card className="border border-slate-100 p-4 bg-slate-50/40 rounded-xl shadow-sm">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-end gap-3">
                  {/* Text search */}
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <Label className="text-[10px] font-bold text-slate-700">Search Keywords</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Search reference, customer, ID, technician..."
                        value={searchVal}
                        onChange={(e) => { setSearchVal(e.target.value); setCurrentPage(1); }}
                        className="h-9 pl-8.5 text-xs bg-background border-border"
                      />
                    </div>
                  </div>

                  {/* Date columns filters */}
                  {supportedFilters.hasDate && columnIndices.dateIdx !== -1 && (
                    <>
                      <div className="w-[140px] space-y-1">
                        <Label className="text-[10px] font-bold text-slate-700">From Date</Label>
                        <Input
                          type="date"
                          value={startDate}
                          onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }}
                          className="h-9 text-xs bg-background border-border"
                        />
                      </div>
                      <div className="w-[140px] space-y-1">
                        <Label className="text-[10px] font-bold text-slate-700">To Date</Label>
                        <Input
                          type="date"
                          value={endDate}
                          onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }}
                          className="h-9 text-xs bg-background border-border"
                        />
                      </div>
                    </>
                  )}

                  {/* Tech Dropdown */}
                  {supportedFilters.hasTech && filterOptions.techs.length > 0 && (
                    <div className="w-[150px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Technician / Rep</Label>
                      <Select value={techFilter} onValueChange={(val) => { setTechFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Technicians</SelectItem>
                          {filterOptions.techs.map((t) => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Priority Dropdown */}
                  {supportedFilters.hasPriority && filterOptions.priorities.length > 0 && (
                    <div className="w-[120px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Priority</Label>
                      <Select value={priorityFilter} onValueChange={(val) => { setPriorityFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Priorities</SelectItem>
                          {filterOptions.priorities.map((p) => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Status Dropdown */}
                  {supportedFilters.hasStatus && filterOptions.statuses.length > 0 && (
                    <div className="w-[150px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Filter Status</Label>
                      <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Statuses</SelectItem>
                          {filterOptions.statuses.map((status) => (
                            <SelectItem key={status} value={status}>{status}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Type / Product Dropdown */}
                  {supportedFilters.hasType && filterOptions.types.length > 0 && (
                    <div className="w-[170px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Category / Product</Label>
                      <Select value={typeFilter} onValueChange={(val) => { setTypeFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Categories</SelectItem>
                          {filterOptions.types.map((type) => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Supplier Dropdown */}
                  {supportedFilters.hasSupplier && filterOptions.suppliers.length > 0 && (
                    <div className="w-[160px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Supplier</Label>
                      <Select value={supplierFilter} onValueChange={(val) => { setSupplierFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Suppliers</SelectItem>
                          {filterOptions.suppliers.map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* City/Location Dropdown */}
                  {supportedFilters.hasCity && filterOptions.cities.length > 0 && (
                    <div className="w-[150px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Area / City</Label>
                      <Select value={cityFilter} onValueChange={(val) => { setCityFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Cities</SelectItem>
                          {filterOptions.cities.map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Customer Type Dropdown */}
                  {supportedFilters.hasCustomerType && (
                    <div className="w-[150px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Customer Type</Label>
                      <Select value={customerTypeFilter} onValueChange={(val) => { setCustomerTypeFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Customers</SelectItem>
                          <SelectItem value="Corporate">Corporate</SelectItem>
                          <SelectItem value="Retail">Retail</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Action Type Dropdown */}
                  {supportedFilters.hasActionType && (
                    <div className="w-[140px] space-y-1">
                      <Label className="text-[10px] font-bold text-slate-700">Inward/Outward</Label>
                      <Select value={actionTypeFilter} onValueChange={(val) => { setActionTypeFilter(val); setCurrentPage(1); }}>
                        <SelectTrigger className="h-9 text-xs bg-background border-border">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All Actions</SelectItem>
                          <SelectItem value="Inward">Inward</SelectItem>
                          <SelectItem value="Outward">Outward</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Reset filters button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    className="h-9 gap-1 text-xs border-border bg-background cursor-pointer hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </Button>
                </div>
              </div>
            </Card>

            {/* Detailed Data Table Panel */}
            <Card className="border border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden bg-card rounded-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {rawReportDetails?.headers.map((h, i) => (
                        <th key={i} className="px-4 py-3 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRows.map((row, rowIdx) => (
                      <tr key={rowIdx} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                        {row.map((val, cellIdx) => {
                          const isPrimaryText = cellIdx === 1 || cellIdx === 0;
                          return (
                            <td key={cellIdx} className={`px-4 py-4 text-xs ${isPrimaryText ? "text-slate-800 font-semibold" : "text-slate-600 font-medium"} whitespace-nowrap`}>
                              {String(val).includes("₹") ? (
                                <span className="font-extrabold text-slate-900">{val}</span>
                              ) : String(val) === "Completed" || String(val) === "Settled" || String(val) === "Active Support" || String(val) === "Current" ? (
                                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 rounded font-bold border border-emerald-200">{val}</span>
                              ) : String(val) === "Pending" || String(val) === "Partially Paid" || String(val) === "Expiring Soon" ? (
                                <span className="text-[10px] bg-amber-500/10 text-amber-600 px-1.5 py-0.5 rounded font-bold border border-amber-200">{val}</span>
                              ) : String(val) === "Cancelled" || String(val) === "Expired" || String(val) === "Overdue" ? (
                                <span className="text-[10px] bg-rose-500/10 text-rose-600 px-1.5 py-0.5 rounded font-bold border border-rose-200">{val}</span>
                              ) : (
                                val
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    {paginatedRows.length === 0 && (
                      <tr>
                        <td colSpan={rawReportDetails?.headers.length} className="p-10 text-center text-muted-foreground italic">
                          No matching records found in this report.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer matching Expenses exactly */}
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
                  Showing {filteredRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filteredRows.length)} of {filteredRows.length} entries
                </span>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="h-8 px-2"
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
                        "h-8 w-8 p-0",
                        p === currentPage && "bg-primary text-primary-foreground",
                      )}
                    >
                      {p}
                    </Button>
                  ))}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="h-8 px-2"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
