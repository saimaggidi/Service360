import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, AddDrawer, Field, type StatusTone } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, UserPlus, Search, ChevronLeft, ChevronRight, Eye, ChevronDown, LayoutGrid, List, CalendarRange, Download, Upload, FileSpreadsheet, Check, Info, X, Copy, ExternalLink } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { customers as defaultCustomers } from "@/lib/mock-data";

export const Route = createFileRoute("/leads")({
  head: () => ({
    meta: [
      { title: "Leads Management — Service360" },
      {
        name: "description",
        content:
          "Track leads, quotations shared and lead-to-customer conversion with follow-up scheduling.",
      },
      { property: "og:title", content: "Leads Management — Service360" },
      { property: "og:description", content: "Enterprise leads pipeline with follow-up tracking." },
    ],
  }),
  component: LeadsPage,
});

type LeadRow = {
  id: string;
  sl: string;
  customer: string;
  phone: string;
  address: string;
  product: string;
  followUp: string;
  status: "New" | "Follow-up" | "Interested" | "Quotation Shared" | "Converted" | "Not Interested" | "Lost";
  source?: string;
};

export const leadRows: LeadRow[] = [
  {
    id: "L1",
    sl: "01",
    customer: "Krishna",
    phone: "9182029042",
    address:
      "F-NO: 101, SAI SHAKTI TOWERS, GOWTHAM NAGAR, GOWTHAM NAGAR, NIZAMABAD, 503165 Gowtham Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "01/01/2026",
    status: "New",
    source: "WhatsApp",
  },
  {
    id: "L2",
    sl: "02",
    customer: "Ramesh Kumar",
    phone: "9848012345",
    address: "H-NO: 4-2-88, HANUMAN NAGAR, KHAMMAM, 507002 Hanuman Nagar",
    product: "Aqua Grand+ RO UV UF",
    followUp: "05/01/2026",
    status: "Quotation Shared",
    source: "Walk-in",
  },
  {
    id: "L3",
    sl: "03",
    customer: "Suresh Reddy",
    phone: "9701234567",
    address: "PLOT 12, JUBILEE HILLS, ROAD NO 5, HYDERABAD, 500033 Jubilee Hills",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "08/01/2026",
    status: "Follow-up",
    source: "Facebook",
  },
  {
    id: "L4",
    sl: "04",
    customer: "Lakshmi Devi",
    phone: "9963321100",
    address: "D.NO 22-15, GANDHI STREET, WARANGAL, 506002 Gandhi Nagar",
    product: "Aqua Bliss RO+UV",
    followUp: "10/01/2026",
    status: "Converted",
    source: "Website",
  },
  {
    id: "L5",
    sl: "05",
    customer: "Ravi Teja",
    phone: "9885544332",
    address: "H.NO 5-6-77, SR NAGAR, KARIMNAGAR, 505001 SR Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "—",
    status: "Interested",
    source: "Instagram",
  },
  {
    id: "L6",
    sl: "06",
    customer: "Anitha Rao",
    phone: "9440011223",
    address: "FLAT 202, PRASHANTH RESIDENCY, NIZAMABAD, 503001 Khaleelwadi",
    product: "Aqua Grand+ RO UV UF",
    followUp: "15/01/2026",
    status: "Lost",
    source: "Phone Call",
  },
  {
    id: "L7",
    sl: "07",
    customer: "Prakash M.",
    phone: "9391122334",
    address: "PLOT 45, INDUSTRIAL AREA, MEDAK, 502110 IDA Medak",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "18/01/2026",
    status: "New",
    source: "Referral: Rajesh Kumar (9845012345)",
  },
  {
    id: "L8",
    sl: "08",
    customer: "Sridevi",
    phone: "9866778899",
    address: "H.NO 12-3-45, MAIN ROAD, ADILABAD, 504001 Main Road",
    product: "Aqua Bliss RO+UV",
    followUp: "—",
    status: "Follow-up",
    source: "Staff Referral: Arjun Reddy",
  },
];

const statusTone: Record<LeadRow["status"], StatusTone> = {
  New: "info",
  "Follow-up": "primary",
  Interested: "warning",
  "Quotation Shared": "info",
  Converted: "success",
  "Not Interested": "muted",
  Lost: "destructive",
};

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
          </div>
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <UserPlus className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const productOptions = [
  "Aqua Peral Copper RO+CAA",
  "Aqua Grand+ RO UV UF",
  "Aqua Bliss RO+UV",
  "Aqua Active Copper RO+UV",
  "Aqua Fresh EP RO+UV"
];

function MultiSelectProducts({
  selected,
  onChange,
  options,
}: {
  selected: string[];
  onChange: (val: string[]) => void;
  options: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOption = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-left cursor-pointer"
      >
        <span className="truncate">
          {selected.length === 0
            ? "Select Products"
            : selected.length <= 2
            ? selected.join(", ")
            : `${selected.length} Products Selected`}
        </span>
        <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute z-40 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md animate-in fade-in-50 slide-in-from-top-1 duration-100">
            {options.map((option) => {
              const isChecked = selected.includes(option);
              return (
                <div
                  key={option}
                  onClick={() => toggleOption(option)}
                  className="relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground"
                >
                  <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                    />
                  </span>
                  <span className="font-medium text-foreground">{option}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const parseDate = (dStr: any) => {
  if (!dStr || typeof dStr !== "string") return null;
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

function LeadsImportReviewTable({ rows }: { rows: LeadRow[] }) {
  return (
    <div className="max-h-[300px] overflow-auto rounded-md border text-xs">
      <table className="w-full border-collapse bg-white">
        <thead className="sticky top-0 bg-muted/95 backdrop-blur z-10">
          <tr className="border-b text-left font-medium text-muted-foreground uppercase tracking-wider text-[10px]">
            <th className="p-2 border-r">Status</th>
            <th className="p-2 border-r">Customer Name</th>
            <th className="p-2 border-r">Phone</th>
            <th className="p-2 border-r">Product Interest</th>
            <th className="p-2 border-r">Next Follow-up</th>
            <th className="p-2 border-r">Lead Status</th>
            <th className="p-2">Location Address</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b hover:bg-muted/50">
              <td className="p-2 border-r font-medium text-success flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Valid
              </td>
              <td className="p-2 border-r font-medium">{row.customer}</td>
              <td className="p-2 border-r font-mono">{row.phone}</td>
              <td className="p-2 border-r">{row.product}</td>
              <td className="p-2 border-r font-mono">{row.followUp}</td>
              <td className="p-2 border-r">
                <Badge variant="outline" className="text-[10px] uppercase font-bold">{row.status}</Badge>
              </td>
              <td className="p-2 text-muted-foreground truncate max-w-[200px]" title={row.address}>{row.address}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LeadsPage() {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [reviewRows, setReviewRows] = useState<LeadRow[]>([]);
  const [reviewDetails, setReviewDetails] = useState<any[]>([]);

  const [leadFormDialogOpen, setLeadFormDialogOpen] = useState(false);
  const [publicFormUrl, setPublicFormUrl] = useState("");
  useEffect(() => {
    if (typeof window !== "undefined") {
      setPublicFormUrl(`${window.location.origin}/leads/public-form`);
    }
  }, []);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publicFormUrl);
    toast.success("Public lead form link copied to clipboard!");
  };

  // Leads list loaded from local storage
  const [rows, setRows] = useState<LeadRow[]>(() => {
    if (typeof window === "undefined") return leadRows.filter((x: any) => x && x.status !== "Converted");
    const saved = localStorage.getItem("leads_list");
    let parsed = leadRows;
    try {
      parsed = saved ? JSON.parse(saved) : leadRows;
    } catch (e) {
      parsed = leadRows;
    }
    const finalArray = Array.isArray(parsed) ? parsed : leadRows;
    return finalArray.filter((x: any) => x && x.status !== "Converted");
  });

  // Drawer Form States
  const [isOpen, setIsOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formProducts, setFormProducts] = useState<string[]>(["Aqua Peral Copper RO+CAA"]);
  const [formFollowUp, setFormFollowUp] = useState(new Date().toISOString().split("T")[0]);
  const [formStatus, setFormStatus] = useState<LeadRow["status"]>("New");
  const [formSource, setFormSource] = useState("Walk-in");
  const [formRefName, setFormRefName] = useState("");
  const [formRefPhone, setFormRefPhone] = useState("");

  const [formStaffName, setFormStaffName] = useState("");
  const [formCustomerName, setFormCustomerName] = useState("");
  const [staffList, setStaffList] = useState<any[]>([]);
  const [customerList, setCustomerList] = useState<any[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedStaff = localStorage.getItem("staff_list_data");
      if (savedStaff) {
        setStaffList(JSON.parse(savedStaff));
      } else {
        setStaffList([
          { id: "S-01", name: "Arjun Reddy", designation: "Field Service Agent" },
          { id: "S-02", name: "Priya Sharma", designation: "Office Administrator" },
          { id: "S-03", name: "Vikram Singh", designation: "Senior Service Lead" },
          { id: "S-04", name: "Amit Patel", designation: "Field Specialist" },
          { id: "S-05", name: "Sneha Rao", designation: "Field Technician" },
        ]);
      }

      const savedCustomers = localStorage.getItem("customers_list");
      if (savedCustomers) {
        setCustomerList(JSON.parse(savedCustomers));
      } else {
        setCustomerList(defaultCustomers.map((c: any) => ({
          id: c.id,
          name: c.name,
          phone: c.phone || "+91 90000 12345",
          address: c.address || c.city || "Bengaluru"
        })));
      }
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, sourceFilter, datePreset, startDate, endDate]);

  const filtered = rows.filter((r) => {
    const matchesSearch =
      !q ||
      r.customer.toLowerCase().includes(q.toLowerCase()) ||
      r.phone.includes(q) ||
      r.product.toLowerCase().includes(q.toLowerCase()) ||
      (r.source && r.source.toLowerCase().includes(q.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" ||
      r.status === statusFilter;

    const effectiveSource = r.source || "Walk-in";
    const matchesSource =
      sourceFilter === "all" ||
      effectiveSource.toLowerCase().includes(sourceFilter.toLowerCase()) ||
      (sourceFilter === "Referral" && effectiveSource.toLowerCase().startsWith("referral")) ||
      (sourceFilter === "Staff Referral" && effectiveSource.toLowerCase().startsWith("staff")) ||
      (sourceFilter === "Existing Customer" && effectiveSource.toLowerCase().startsWith("customer"));

    let matchesDate = true;
    const fDate = parseDate(r.followUp);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (datePreset === "no_followup") {
      if (fDate && r.followUp !== "—" && r.followUp !== "") {
        matchesDate = false;
      }
    } else if (datePreset !== "all") {
      if (fDate) {
        const compDate = new Date(fDate);
        compDate.setHours(0, 0, 0, 0);

        if (datePreset === "today") {
          if (compDate.getTime() !== today.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "tomorrow") {
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          if (compDate.getTime() !== tomorrow.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "overdue") {
          if (compDate.getTime() >= today.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "next_7") {
          const next7 = new Date(today);
          next7.setDate(next7.getDate() + 7);
          if (compDate.getTime() < today.getTime() || compDate.getTime() > next7.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "next_30") {
          const next30 = new Date(today);
          next30.setDate(next30.getDate() + 30);
          if (compDate.getTime() < today.getTime() || compDate.getTime() > next30.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "custom") {
          if (startDate) {
            const sD = new Date(startDate);
            sD.setHours(0, 0, 0, 0);
            if (compDate.getTime() < sD.getTime()) {
              matchesDate = false;
            }
          }
          if (endDate) {
            const eD = new Date(endDate);
            eD.setHours(23, 59, 59, 999);
            if (compDate.getTime() > eD.getTime()) {
              matchesDate = false;
            }
          }
        }
      } else {
        matchesDate = false;
      }
    }

    return matchesSearch && matchesStatus && matchesDate && matchesSource;
  });

  const sortedLeads = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const numA = parseInt(a.id.replace(/\D/g, ""), 10) || 0;
      const numB = parseInt(b.id.replace(/\D/g, ""), 10) || 0;
      return numB - numA;
    });
  }, [filtered]);

  const totalItems = sortedLeads.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedLeads = sortedLeads.slice(startIndex, endIndex);

  const handleExportCSV = () => {
    const headers = ["SL.No", "Lead ID", "Customer Name", "Phone", "Location Address", "Product Interest", "Next Follow-up", "Status"];
    const csvRows = [
      headers.join(","),
      ...sortedLeads.map((r) => [
        `"${r.sl}"`,
        `"${r.id}"`,
        `"${r.customer.replace(/"/g, '""')}"`,
        `"${r.phone}"`,
        `"${r.address.replace(/"/g, '""')}"`,
        `"${r.product.replace(/"/g, '""')}"`,
        `"${r.followUp}"`,
        `"${r.status}"`
      ].join(","))
    ];

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `leads_export_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Leads exported successfully as CSV!");
  };

  const handleDownloadTemplate = () => {
    const headers = ["Customer Name", "Phone", "Address", "Product", "Follow-up Date", "Status"];
    const row = ["John Doe", "9876543210", "123 Main St, Hyderabad", "Aqua Peral Copper RO+CAA", "2026-08-10", "Interested"];
    const csvContent = [headers.join(","), row.join(",")].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "leads_bulk_upload_template.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Bulk Upload CSV template downloaded!");
  };

  const handleBulkUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) {
        toast.error("Failed to read the file");
        return;
      }

      const lines = text.split("\n").map(line => line.trim()).filter(line => line.length > 0);
      if (lines.length <= 1) {
        toast.error("CSV file is empty or only contains headers");
        return;
      }

      const headers = lines[0].split(",").map(h => h.trim().replace(/^["']|["']$/g, '').toLowerCase());
      
      const customerIdx = headers.findIndex(h => h.includes("customer") || h.includes("name"));
      const phoneIdx = headers.findIndex(h => h.includes("phone") || h.includes("mobile"));
      const addressIdx = headers.findIndex(h => h.includes("address") || h.includes("location"));
      const productIdx = headers.findIndex(h => h.includes("product") || h.includes("interest"));
      const statusIdx = headers.findIndex(h => h.includes("status"));
      const followUpIdx = headers.findIndex(h => h.includes("follow") || h.includes("date"));

      if (customerIdx === -1 || phoneIdx === -1) {
        toast.error("Invalid CSV format. CSV must contain at least 'Customer Name' and 'Phone' columns.");
        return;
      }

      const parsedLeads: LeadRow[] = [];
      const newLeadDetails: any[] = [];
      const baseLength = rows.length;

      for (let i = 1; i < lines.length; i++) {
        const rowData = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(",");
        const cleanRow = rowData.map(v => v.trim().replace(/^["']|["']$/g, ''));

        const name = cleanRow[customerIdx] || "";
        const phone = cleanRow[phoneIdx] || "";
        if (!name || !phone) continue;

        const address = addressIdx !== -1 ? cleanRow[addressIdx] || "Not provided" : "Not provided";
        const product = productIdx !== -1 ? cleanRow[productIdx] || "Aqua Peral Copper RO+CAA" : "Aqua Peral Copper RO+CAA";
        
        let status: LeadRow["status"] = "Interested";
        if (statusIdx !== -1 && cleanRow[statusIdx]) {
          const rawStatus = cleanRow[statusIdx].toLowerCase();
          if (rawStatus.includes("share") || rawStatus.includes("quotation")) status = "Quotation Shared";
          else if (rawStatus.includes("follow")) status = "Follow-up";
          else if (rawStatus.includes("convert")) status = "Converted";
          else if (rawStatus.includes("not")) status = "Not Interested";
        }

        const followUp = followUpIdx !== -1 ? cleanRow[followUpIdx] || new Date().toISOString().split("T")[0] : new Date().toISOString().split("T")[0];

        const newId = `L_BULK_${Date.now()}_${i}`;
        const newLeadItem: LeadRow = {
          id: newId,
          sl: String(baseLength + parsedLeads.length + 1).padStart(2, "0"),
          customer: name,
          phone: phone,
          address: address,
          product: product,
          followUp: followUp,
          status: status
        };

        const newLeadDetail = {
          id: newId,
          customer: name,
          phone: phone,
          address: address,
          product: product,
          followUp: followUp,
          status: status,
          source: "Bulk CSV Upload",
          dealValue: 20000,
          createdDate: new Date().toISOString().split("T")[0],
          notes: [
            {
              activity_id: `ACT-${newId}-${Date.now()}`,
              lead_id: newId,
              activity_type: "SYSTEM",
              action: "CREATED",
              description: `Lead uploaded in bulk via CSV. Product: ${product}`,
              reference_type: "LEAD_SOURCE",
              reference_id: "Bulk CSV Upload",
              performed_by: "System",
              created_at: new Date().toLocaleString(),
            }
          ],
          quotations: [],
          tasks: [],
        };

        parsedLeads.push(newLeadItem);
        newLeadDetails.push(newLeadDetail);
      }

      if (parsedLeads.length === 0) {
        toast.error("No valid leads found to import.");
        return;
      }

      setReviewRows(parsedLeads);
      setReviewDetails(newLeadDetails);
      setImportFile(file);
      setImportDialogOpen(true);
      event.target.value = "";
    };

    reader.onerror = () => {
      toast.error("Error reading CSV file.");
    };

    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (reviewRows.length === 0) return;
    const updatedRows = [...rows, ...reviewRows];
    setRows(updatedRows);
    localStorage.setItem("leads_list", JSON.stringify(updatedRows));
    
    reviewDetails.forEach(detail => {
      localStorage.setItem(`lead_${detail.id}`, JSON.stringify(detail));
    });

    setImportDialogOpen(false);
    setImportFile(null);
    setReviewRows([]);
    setReviewDetails([]);
    toast.success(`Successfully uploaded and imported ${reviewRows.length} leads in bulk!`);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const missedCount = rows.filter((r) => {
    if (r.status === "Converted" || r.status === "Not Interested") return false;
    const fDate = parseDate(r.followUp);
    return fDate ? fDate < today : false;
  }).length;

  // Form Submitter
  const handleSaveLead = () => {
    if (!formName.trim()) {
      toast.error("Customer Name is required");
      return;
    }
    if (!formPhone.trim()) {
      toast.error("Phone number is required");
      return;
    }
    if (formProducts.length === 0) {
      toast.error("Please select at least one Product Interest");
      return;
    }
    if (formSource === "Referral" && (!formRefName.trim() || !formRefPhone.trim())) {
      toast.error("Referrer Name and Phone are required when Source is Referral");
      return;
    }
    if (formSource === "Staff Referral" && !formStaffName.trim()) {
      toast.error("Please select a staff member");
      return;
    }
    if (formSource === "Existing Customer" && !formCustomerName.trim()) {
      toast.error("Please select a customer");
      return;
    }
    if (!formAddress.trim()) {
      toast.error("Address is required");
      return;
    }

    const newId = `L${Date.now()}`;
    const productsString = formProducts.join(", ");
    const newLeadItem: LeadRow = {
      id: newId,
      sl: String(rows.length + 1).padStart(2, "0"),
      customer: formName.trim(),
      phone: formPhone.trim(),
      address: formAddress.trim(),
      product: productsString,
      followUp: formFollowUp,
      status: formStatus,
      source: formSource === "Referral" 
        ? `Referral: ${formRefName.trim()} (${formRefPhone.trim()})` 
        : formSource === "Staff Referral"
        ? `Staff Referral: ${formStaffName}`
        : formSource === "Existing Customer"
        ? `Existing Customer: ${formCustomerName}`
        : formSource,
    };

    const newLeadDetail = {
      id: newId,
      customer: formName.trim(),
      phone: formPhone.trim(),
      address: formAddress.trim(),
      product: productsString,
      followUp: formFollowUp,
      status: formStatus,
      source: formSource === "Referral" 
        ? `Referral: ${formRefName.trim()} (${formRefPhone.trim()})` 
        : formSource === "Staff Referral"
        ? `Staff Referral: ${formStaffName}`
        : formSource === "Existing Customer"
        ? `Existing Customer: ${formCustomerName}`
        : formSource,
      dealValue: formSource === "Referral" ? 25000 : 20000,
      createdDate: new Date().toISOString().split("T")[0],
      notes: [
        {
          activity_id: `ACT-${newId}-${Date.now()}`,
          lead_id: newId,
          activity_type: "SYSTEM",
          action: "CREATED",
          description: `Lead created via ${formSource}. Interested in: ${productsString}`,
          reference_type: "LEAD_SOURCE",
          reference_id: formSource,
          performed_by: "System",
          created_at: new Date().toLocaleString(),
        }
      ],
      quotations: [],
      tasks: [],
    };

    // Save to list & individual storage
    const updatedRows = [...rows, newLeadItem];
    setRows(updatedRows);
    localStorage.setItem("leads_list", JSON.stringify(updatedRows));
    localStorage.setItem(`lead_${newId}`, JSON.stringify(newLeadDetail));

    // Reset Form
    setFormName("");
    setFormPhone("");
    setFormAddress("");
    setFormProducts(["Aqua Peral Copper RO+CAA"]);
    setFormFollowUp(new Date().toISOString().split("T")[0]);
    setFormStatus("New");
    setFormSource("Walk-in");
    setFormRefName("");
    setFormRefPhone("");
    setFormStaffName("");
    setFormCustomerName("");
    setIsOpen(false);

    toast.success("Lead created successfully!");
  };

  const handleCancelLead = () => {
    setIsOpen(false);
  };

  return (
    <AppShell
      title="Leads Management"
      actions={
        <>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => setLeadFormDialogOpen(true)}
            className="mr-2 flex items-center gap-1.5 bg-background font-bold text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5 text-primary" />
            <span>Lead Form</span>
          </Button>

          <AddDrawer
            title="Add New Lead"
          open={isOpen}
          onOpenChange={setIsOpen}
          onSave={handleSaveLead}
          onCancel={handleCancelLead}
          trigger={
            <Button size="sm" onClick={() => setIsOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Lead
            </Button>
          }
        >
          <Field label="Customer Name" required>
            <Input 
              placeholder="Full name" 
              value={formName} 
              onChange={(e) => setFormName(e.target.value)} 
            />
          </Field>
          
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone" required>
              <Input 
                placeholder="+91" 
                value={formPhone} 
                onChange={(e) => setFormPhone(e.target.value)} 
              />
            </Field>
            
            <Field label="Lead Source" required>
              <Select value={formSource} onValueChange={setFormSource}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Instagram">Instagram</SelectItem>
                  <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                  <SelectItem value="Referral">Referral</SelectItem>
                  <SelectItem value="Staff Referral">Staff Referral</SelectItem>
                  <SelectItem value="Existing Customer">Existing Customer</SelectItem>
                  <SelectItem value="Shared Lead Form">Shared Lead Form</SelectItem>
                  <SelectItem value="Website">Website</SelectItem>
                  <SelectItem value="Facebook">Facebook</SelectItem>
                  <SelectItem value="Walk-in">Walk-in</SelectItem>
                  <SelectItem value="Phone Call">Phone Call</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          {/* Conditional Referral Inputs */}
          {formSource === "Referral" && (
            <div className="grid grid-cols-2 gap-3 border p-3 rounded-lg bg-muted/40 animate-in fade-in slide-in-from-top-2 duration-200">
              <Field label="Referrer Name" required>
                <Input 
                  placeholder="Enter Referrer Name" 
                  value={formRefName} 
                  onChange={(e) => setFormRefName(e.target.value)} 
                />
              </Field>
              <Field label="Referrer Phone" required>
                <Input 
                  placeholder="Enter Referrer Phone" 
                  value={formRefPhone} 
                  onChange={(e) => setFormRefPhone(e.target.value)} 
                />
              </Field>
            </div>
          )}

          {/* Conditional Staff Referral Inputs */}
          {formSource === "Staff Referral" && (
            <div className="border p-3 rounded-lg bg-muted/40 animate-in fade-in slide-in-from-top-2 duration-200">
              <Field label="Select Staff" required>
                <Select value={formStaffName} onValueChange={setFormStaffName}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select working staff…" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffList.map((s) => (
                      <SelectItem key={s.id} value={s.name}>
                        {s.name} ({s.designation || "Staff"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          )}

          {/* Conditional Existing Customer Inputs */}
          {formSource === "Existing Customer" && (
            <div className="border p-3 rounded-lg bg-muted/40 animate-in fade-in slide-in-from-top-2 duration-200">
              <Field label="Select Customer" required>
                <Select 
                  value={formCustomerName} 
                  onValueChange={(val) => {
                    setFormCustomerName(val);
                    const selectedCust = customerList.find(c => c.name === val);
                    if (selectedCust) {
                      setFormName(selectedCust.name);
                      setFormPhone(selectedCust.phone);
                      if (selectedCust.address) {
                        setFormAddress(selectedCust.address);
                      }
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select existing customer…" />
                  </SelectTrigger>
                  <SelectContent>
                    {customerList.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name} {c.phone ? `(${c.phone})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          )}

          <Field label="Address" required>
            <Input 
              placeholder="Door no, street, city, pincode" 
              value={formAddress} 
              onChange={(e) => setFormAddress(e.target.value)} 
            />
          </Field>
          
          <div className="grid grid-cols-2 gap-3">
            <Field label="Product Interest" required>
              <MultiSelectProducts
                selected={formProducts}
                onChange={setFormProducts}
                options={productOptions}
              />
            </Field>
            
            <Field label="Next Follow-up">
              <Input 
                type="date" 
                value={formFollowUp} 
                onChange={(e) => setFormFollowUp(e.target.value)} 
              />
            </Field>
          </div>
          
          <Field label="Status">
            <Select value={formStatus} onValueChange={(val) => setFormStatus(val as any)}>
              <SelectTrigger>
                <SelectValue placeholder="New" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="New">New</SelectItem>
                <SelectItem value="Follow-up">Follow-up</SelectItem>
                <SelectItem value="Interested">Interested</SelectItem>
                <SelectItem value="Quotation Shared">Quotation Shared</SelectItem>
                <SelectItem value="Converted">Converted</SelectItem>
                <SelectItem value="Not Interested">Not Interested</SelectItem>
                <SelectItem value="Lost">Lost</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </AddDrawer>
        {/* Import & Review Dialog */}
        <Dialog open={importDialogOpen} onOpenChange={(o) => { if (!o) { setImportDialogOpen(false); setImportFile(null); setReviewRows([]); setReviewDetails([]); } }}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Import Leads</DialogTitle>
              <DialogDescription>
                Review the parsed lead rows from your CSV file before confirming the bulk import.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded bg-primary/10 text-primary flex items-center justify-center">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-medium truncate max-w-[300px]">{importFile?.name}</div>
                    <div className="text-xs text-muted-foreground">{(importFile?.size ? importFile.size / 1024 : 0).toFixed(1)} KB · {reviewRows.length} rows found</div>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setImportFile(null); setReviewRows([]); setReviewDetails([]); setImportDialogOpen(false); }}><X className="h-4 w-4" /></Button>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold">Review Parsed Leads</div>
                <LeadsImportReviewTable rows={reviewRows} />
              </div>

              <div className="flex items-center gap-2 p-3 rounded-lg border border-success/30 bg-success/5 text-success text-xs">
                <Info className="h-4 w-4 shrink-0" />
                <span>All parsed leads validated successfully. Ready for import.</span>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { setImportDialogOpen(false); setImportFile(null); setReviewRows([]); setReviewDetails([]); }}>Cancel</Button>
              <Button onClick={handleConfirmImport} disabled={!importFile || reviewRows.length === 0} className="font-bold">
                Confirm Import ({reviewRows.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Public Lead Form Link Dialog */}
        <Dialog open={leadFormDialogOpen} onOpenChange={setLeadFormDialogOpen}>
          <DialogContent className="max-w-md bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-foreground font-bold">
                <FileSpreadsheet className="h-5 w-5 text-primary animate-pulse" />
                Public Lead Form Link
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-sm">
                Share this link with customers so they can request product quotes or demos directly. Submissions will automatically register as new leads.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 my-3">
              <div className="flex items-center gap-2 border bg-muted/40 p-2.5 rounded-lg border-border">
                <span className="text-xs font-mono text-muted-foreground break-all select-all flex-1">
                  {publicFormUrl}
                </span>
                <Button 
                  size="sm" 
                  variant="secondary" 
                  onClick={handleCopyUrl}
                  className="shrink-0 flex items-center gap-1 font-semibold"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </div>
            </div>

            <DialogFooter className="sm:justify-between flex gap-2">
              <Button variant="ghost" onClick={() => setLeadFormDialogOpen(false)}>
                Close
              </Button>
              <Button asChild>
                <a href="/leads/public-form" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-bold">
                  <ExternalLink className="h-4 w-4" />
                  Open Form
                </a>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </>
      }
    >
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatBlock label="Total Leads" value={String(rows.length)} />
        <StatBlock label="Quotation Shared" value={String(rows.filter(r => r.status === "Quotation Shared").length)} />
        <StatBlock label="Missed Follow-ups" value={String(missedCount)} />
      </div>

      {/* Search + Status filter */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer, phone, source..."
              className="h-10 rounded-full border-border/70 pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
            {/* Date Preset Selector */}
            <Select value={datePreset} onValueChange={(val) => {
              setDatePreset(val);
              if (val !== "custom") {
                setStartDate("");
                setEndDate("");
              }
            }}>
              <SelectTrigger className="h-10 w-full sm:w-44 bg-background">
                <SelectValue placeholder="Follow-up Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Follow-ups</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="tomorrow">Tomorrow</SelectItem>
                <SelectItem value="next_7">Next 7 Days</SelectItem>
                <SelectItem value="next_30">Next 30 Days</SelectItem>
                <SelectItem value="no_followup">No Follow-up</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>

            {/* Custom Date Range Picker inputs - shown only when preset is 'custom' */}
            {datePreset === "custom" && (
              <div className="flex items-center gap-1.5 w-full sm:w-auto animate-in fade-in duration-200">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-10 w-full sm:w-32 bg-background border border-input rounded-md text-xs text-foreground px-2"
                  title="Start Date"
                />
                <span className="text-xs text-muted-foreground font-semibold px-1 shrink-0">to</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-10 w-full sm:w-32 bg-background border border-input rounded-md text-xs text-foreground px-2"
                  title="End Date"
                />
              </div>
            )}

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10 w-full sm:w-36 bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="New">New</SelectItem>
                <SelectItem value="Follow-up">Follow-up</SelectItem>
                <SelectItem value="Interested">Interested</SelectItem>
                <SelectItem value="Quotation Shared">Quotation Shared</SelectItem>
                <SelectItem value="Converted">Converted</SelectItem>
                <SelectItem value="Not Interested">Not Interested</SelectItem>
                <SelectItem value="Lost">Lost</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="h-10 w-full sm:w-40 bg-background">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="Walk-in">Walk-in</SelectItem>
                <SelectItem value="Instagram">Instagram</SelectItem>
                <SelectItem value="Facebook">Facebook</SelectItem>
                <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                <SelectItem value="Website">Website</SelectItem>
                <SelectItem value="Referral">Referral</SelectItem>
                <SelectItem value="Staff Referral">Staff Referral</SelectItem>
                <SelectItem value="Existing Customer">Existing Customer</SelectItem>
                <SelectItem value="Shared Lead Form">Shared Lead Form</SelectItem>
                <SelectItem value="Phone Call">Phone Call</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>

            {/* Export Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="h-10 bg-background flex items-center gap-1.5 cursor-pointer text-xs shrink-0 font-bold"
              title="Export filtered leads to CSV"
            >
              <Download className="h-4 w-4 text-muted-foreground" />
              <span>Export</span>
            </Button>

            {/* Bulk Upload Buttons */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => document.getElementById("leads-bulk-upload-input")?.click()}
              className="h-10 bg-background flex items-center gap-1.5 cursor-pointer text-xs shrink-0 font-bold"
              title="Upload leads in bulk from a CSV file"
            >
              <Upload className="h-4 w-4 text-primary" />
              <span>Bulk Upload</span>
            </Button>
            <input
              id="leads-bulk-upload-input"
              type="file"
              accept=".csv"
              onChange={handleBulkUpload}
              className="hidden"
            />

            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownloadTemplate}
              className="h-10 text-muted-foreground hover:text-foreground flex items-center gap-1.5 cursor-pointer text-[11px] shrink-0 font-medium"
              title="Download sample CSV template for bulk upload"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Download Template</span>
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
      </div>

      {/* List Container (Table or Grid) */}
      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">SL.No</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Product Info</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Next Follow-up</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedLeads.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                    <td className="px-4 py-4 text-muted-foreground">{r.sl}</td>
                    <td className="px-4 py-4">
                      <div className="font-semibold">{r.customer}</div>
                      <div className="text-xs text-muted-foreground">{r.phone}</div>
                    </td>
                    <td className="px-4 py-4 max-w-[280px] text-muted-foreground">{r.product}</td>
                    <td className="px-4 py-4 text-muted-foreground">{r.source || "Walk-in"}</td>
                    <td className="px-4 py-4 tabular-nums text-muted-foreground">{r.followUp}</td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={statusTone[r.status]}>{r.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/leads/$id" params={{ id: r.id }} className="flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
                {paginatedLeads.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-muted-foreground">
                      No leads found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 bg-muted/5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedLeads.map((r) => (
                <Card key={r.id} className="border border-border/60 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between h-full bg-card">
                  <div className="p-4 space-y-3">
                    {/* Top bar info */}
                    <div className="flex items-start justify-between gap-2 border-b pb-2 border-slate-100 dark:border-slate-800">
                      <div>
                        <span className="text-[10px] font-mono text-muted-foreground">SL. {r.sl} | ID: {r.id}</span>
                        <h4 className="font-bold text-sm text-foreground mt-0.5">{r.customer}</h4>
                        <p className="text-xs text-muted-foreground">{r.phone}</p>
                      </div>
                      <StatusBadge tone={statusTone[r.status]}>{r.status}</StatusBadge>
                    </div>

                    {/* Product & Followup info */}
                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Source</span>
                        <span className="font-medium text-slate-850 dark:text-slate-200">{r.source || "Walk-in"}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Next Follow-up</span>
                        <span className="font-semibold text-primary">{r.followUp}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Location Address</span>
                        <p className="line-clamp-2 leading-relaxed text-[11px] text-muted-foreground">{r.address}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer of Card */}
                  <div className="px-4 py-3 bg-muted/20 border-t flex justify-end">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto hover:bg-primary/10 hover:text-primary cursor-pointer" asChild>
                      <Link to="/leads/$id" params={{ id: r.id }} className="flex items-center justify-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </Link>
                    </Button>
                  </div>
                </Card>
              ))}
              {paginatedLeads.length === 0 && (
                <div className="col-span-full py-12 text-center text-muted-foreground italic">
                  No matching leads found for current filters.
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
              className="h-8 px-2"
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
              className="h-8 px-2"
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
