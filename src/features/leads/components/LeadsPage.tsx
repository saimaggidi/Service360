import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, AddDrawer, Field, type StatusTone } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, UserPlus, Search, ChevronLeft, ChevronRight, Eye, ChevronDown, LayoutGrid, List, CalendarRange, Download, Upload, FileSpreadsheet, Filter, MoreVertical, RotateCcw, X, SlidersHorizontal } from "lucide-react";
import { useState, useEffect } from "react";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
import { cn } from "@/lib/utils";


type LeadRow = {
  id: string;
  sl: string;
  customer: string;
  phone: string;
  address: string;
  product: string;
  followUp: string;
  status: "Interested" | "Quotation Shared" | "Converted" | "Not Interested" | "Follow-up";
  source?: string;
  initialNote?: string;
  dealValue?: number;
};

const productOptions = [
  "Aqua Peral Copper RO+CAA",
  "Aqua Grand+ RO UV UF",
  "Aqua Bliss RO+UV",
  "Aqua Active Copper RO+UV",
  "Aqua Fresh EP RO+UV",
  "Commercial RO Plant 250 LPH",
  "Commercial RO Plant 500 LPH",
  "Industrial RO System 1000 LPH",
  "Whole House Automatic Water Softener",
  "Solar Water Heating System 300L",
];

const productMrpMap: Record<string, number> = {
  "Aqua Peral Copper RO+CAA": 24000,
  "Aqua Grand+ RO UV UF": 18500,
  "Aqua Bliss RO+UV": 15000,
  "Aqua Active Copper RO+UV": 16500,
  "Aqua Fresh EP RO+UV": 12500,
  "Commercial RO Plant 250 LPH": 185000,
  "Commercial RO Plant 500 LPH": 275000,
  "Industrial RO System 1000 LPH": 500000,
  "Whole House Automatic Water Softener": 45000,
  "Solar Water Heating System 300L": 65000,
};

const leadRows: LeadRow[] = [
  {
    id: "L1",
    sl: "01",
    customer: "Krishna",
    phone: "9182029042",
    address:
      "F-NO: 101, SAI SHAKTI TOWERS, GOWTHAM NAGAR, GOWTHAM NAGAR, NIZAMABAD, 503165 Gowtham Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "01/01/2026",
    status: "Interested",
    source: "WhatsApp",
    dealValue: 24000,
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
    source: "LinkedIn",
    dealValue: 18500,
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
    source: "Reference Person",
    dealValue: 24000,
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
    source: "Website Form",
    dealValue: 15000,
  },
  {
    id: "L5",
    sl: "05",
    customer: "Ravi Teja",
    phone: "9885544332",
    address: "H.NO 5-6-77, SR NAGAR, KARIMNAGAR, 505001 SR Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "12/01/2026",
    status: "Interested",
    source: "Instagram",
    dealValue: 24000,
  },
  {
    id: "L6",
    sl: "06",
    customer: "Anitha Rao",
    phone: "9440011223",
    address: "FLAT 202, PRASHANTH RESIDENCY, NIZAMABAD, 503001 Khaleelwadi",
    product: "Aqua Grand+ RO UV UF",
    followUp: "15/01/2026",
    status: "Not Interested",
    source: "Cold Call",
    dealValue: 18500,
  },
  {
    id: "L7",
    sl: "07",
    customer: "Prakash M.",
    phone: "9391122334",
    address: "PLOT 45, INDUSTRIAL AREA, MEDAK, 502110 IDA Medak",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "18/01/2026",
    status: "Quotation Shared",
    source: "Meta Ads",
    dealValue: 24000,
  },
  {
    id: "L8",
    sl: "08",
    customer: "Sridevi",
    phone: "9866778899",
    address: "H.NO 12-3-45, MAIN ROAD, ADILABAD, 504001 Main Road",
    product: "Aqua Bliss RO+UV",
    followUp: "20/01/2026",
    status: "Follow-up",
    source: "Google Ads",
    dealValue: 15000,
  },
];

const statusTone: Record<LeadRow["status"], StatusTone> = {
  Interested: "info",
  "Quotation Shared": "warning",
  Converted: "success",
  "Not Interested": "destructive",
  "Follow-up": "primary",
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

const parseDate = (dStr: string) => {
  if (!dStr) return null;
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

export function LeadsPage() {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Leads list loaded from local storage
  const [rows, setRows] = useState<LeadRow[]>(() => {
    if (typeof window === "undefined") return leadRows.filter((x: any) => x.status !== "Converted");
    const saved = localStorage.getItem("leads_list");
    const parsed = saved ? JSON.parse(saved) : leadRows;
    return parsed.filter((x: any) => x.status !== "Converted");
  });

  // Drawer Form States
  const [isOpen, setIsOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formProducts, setFormProducts] = useState<string[]>(["Aqua Peral Copper RO+CAA"]);
  const calculatedCatalogMrp = formProducts.reduce((sum, p) => sum + (productMrpMap[p] || 20000), 0);
  const [formEstimatedValue, setFormEstimatedValue] = useState<string>("24000");
  const [formFollowUp, setFormFollowUp] = useState(new Date().toISOString().split("T")[0]);
  const [formStatus, setFormStatus] = useState<LeadRow["status"]>("Interested");
  const [formSource, setFormSource] = useState("WhatsApp");
  const [formRefName, setFormRefName] = useState("");
  const [formRefPhone, setFormRefPhone] = useState("");
  const [formNote, setFormNote] = useState("");

  const handleProductsChange = (newProds: string[]) => {
    setFormProducts(newProds);
    const newMrp = newProds.reduce((sum, p) => sum + (productMrpMap[p] || 20000), 0);
    setFormEstimatedValue(String(newMrp));
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, sourceFilter, productFilter, datePreset, startDate, endDate]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (sourceFilter !== "all" ? 1 : 0) +
    (productFilter !== "all" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0);

  const filtered = rows.filter((r) => {
    const matchesSearch =
      !q ||
      r.customer.toLowerCase().includes(q.toLowerCase()) ||
      r.phone.includes(q) ||
      r.product.toLowerCase().includes(q.toLowerCase()) ||
      (r.source && r.source.toLowerCase().includes(q.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "interested" && r.status === "Interested") ||
      (statusFilter === "quotation" && r.status === "Quotation Shared") ||
      (statusFilter === "followup" && r.status === "Follow-up") ||
      (statusFilter === "converted" && r.status === "Converted") ||
      (statusFilter === "not" && r.status === "Not Interested");

    const matchesSource =
      sourceFilter === "all" ||
      (r.source && r.source.toLowerCase() === sourceFilter.toLowerCase());

    const matchesProduct =
      productFilter === "all" ||
      r.product.toLowerCase().includes(productFilter.toLowerCase());

    let matchesDate = true;
    if (datePreset !== "all") {
      const fDate = parseDate(r.followUp);
      if (fDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (datePreset === "today") {
          const compDate = new Date(fDate);
          compDate.setHours(0, 0, 0, 0);
          if (compDate.getTime() !== today.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "yesterday") {
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          const compDate = new Date(fDate);
          compDate.setHours(0, 0, 0, 0);
          if (compDate.getTime() !== yesterday.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "last_7") {
          const lastWeek = new Date(today);
          lastWeek.setDate(lastWeek.getDate() - 7);
          const compDate = new Date(fDate);
          compDate.setHours(0, 0, 0, 0);
          if (compDate.getTime() < lastWeek.getTime() || compDate.getTime() > today.getTime()) {
            matchesDate = false;
          }
        } else if (datePreset === "custom") {
          if (startDate) {
            const sD = new Date(startDate);
            sD.setHours(0, 0, 0, 0);
            if (fDate.getTime() < sD.getTime()) {
              matchesDate = false;
            }
          }
          if (endDate) {
            const eD = new Date(endDate);
            eD.setHours(23, 59, 59, 999);
            if (fDate.getTime() > eD.getTime()) {
              matchesDate = false;
            }
          }
        }
      } else {
        matchesDate = false;
      }
    }

    return matchesSearch && matchesStatus && matchesSource && matchesProduct && matchesDate;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedLeads = filtered.slice(startIndex, endIndex);

  const handleExportCSV = () => {
    const headers = ["SL.No", "Lead ID", "Customer Name", "Phone", "Lead Source", "Product Interest", "Next Follow-up", "Status"];
    const csvRows = [
      headers.join(","),
      ...filtered.map((r) => [
        `"${r.sl}"`,
        `"${r.id}"`,
        `"${r.customer.replace(/"/g, '""')}"`,
        `"${r.phone}"`,
        `"${(r.source || "WhatsApp").replace(/"/g, '""')}"`,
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
          notes: [{ id: 1, type: "system", content: `Lead uploaded in bulk via CSV. Product: ${product}`, date: new Date().toLocaleString() }],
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

      const updatedRows = [...rows, ...parsedLeads];
      setRows(updatedRows);
      localStorage.setItem("leads_list", JSON.stringify(updatedRows));
      
      newLeadDetails.forEach(detail => {
        localStorage.setItem(`lead_${detail.id}`, JSON.stringify(detail));
      });

      event.target.value = "";
      toast.success(`Successfully uploaded and imported ${parsedLeads.length} leads in bulk!`);
    };

    reader.onerror = () => {
      toast.error("Error reading CSV file.");
    };

    reader.readAsText(file);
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
    if (formSource === "Reference Person" && (!formRefName.trim() || !formRefPhone.trim())) {
      toast.error("Referrer Name and Phone are required when Source is Reference Person");
      return;
    }
    if (!formAddress.trim()) {
      toast.error("Address is required");
      return;
    }

    const newId = `L${Date.now()}`;
    const productsString = formProducts.join(", ");
    const finalDealValue = formEstimatedValue && !isNaN(Number(formEstimatedValue))
      ? Number(formEstimatedValue)
      : calculatedCatalogMrp;

    const newLeadItem: LeadRow = {
      id: newId,
      sl: String(rows.length + 1).padStart(2, "0"),
      customer: formName.trim(),
      phone: formPhone.trim(),
      address: formAddress.trim(),
      product: productsString,
      followUp: formFollowUp,
      status: formStatus,
      source: formSource === "Reference Person" ? `Reference Person: ${formRefName.trim()} (${formRefPhone.trim()})` : formSource,
      initialNote: formNote.trim(),
      dealValue: finalDealValue,
    };

    const newLeadDetail = {
      id: newId,
      customer: formName.trim(),
      phone: formPhone.trim(),
      address: formAddress.trim(),
      product: productsString,
      followUp: formFollowUp,
      status: formStatus,
      source: formSource === "Reference Person" ? `Reference Person: ${formRefName.trim()} (${formRefPhone.trim()})` : formSource,
      dealValue: finalDealValue,
      createdDate: new Date().toISOString().split("T")[0],
      initialNote: formNote.trim(),
      notes: [
        ...(formNote.trim() ? [{ id: Date.now() + 2, type: "note", content: formNote.trim(), date: new Date().toLocaleString() }] : []),
        { id: 1, type: "system", content: `Lead created via ${formSource}. Interested in: ${productsString}. Catalog MRP: ₹${calculatedCatalogMrp.toLocaleString("en-IN")}, Estimated Deal Value: ₹${finalDealValue.toLocaleString("en-IN")}`, date: new Date().toLocaleString() }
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
    setFormEstimatedValue("24000");
    setFormFollowUp(new Date().toISOString().split("T")[0]);
    setFormStatus("Interested");
    setFormSource("WhatsApp");
    setFormRefName("");
    setFormRefPhone("");
    setFormNote("");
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
                  <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                  <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                  <SelectItem value="Instagram">Instagram</SelectItem>
                  <SelectItem value="Reference Person">Reference Person</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          {/* Conditional Person Inputs */}
          {formSource === "Reference Person" && (
            <div className="grid grid-cols-2 gap-3 border p-3 rounded-lg bg-muted/40 animate-in fade-in slide-in-from-top-2 duration-200">
              <Field label="Referrer Name" required>
                <Input 
                  placeholder="Enter Name" 
                  value={formRefName} 
                  onChange={(e) => setFormRefName(e.target.value)} 
                />
              </Field>
              <Field label="Referrer Phone" required>
                <Input 
                  placeholder="Enter Phone" 
                  value={formRefPhone} 
                  onChange={(e) => setFormRefPhone(e.target.value)} 
                />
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
                onChange={handleProductsChange}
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

          {/* Dynamic Commercial Valuation Box in Drawer */}
          <div className="rounded-lg border border-border/80 bg-muted/30 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Catalog Total MRP</span>
                <div className="text-base font-bold text-foreground">
                  ₹{calculatedCatalogMrp.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {formProducts.length} Product{formProducts.length > 1 ? "s" : ""} Selected
                </span>
              </div>
            </div>

            <Field label="Estimated Deal Value (Customer Budget / Target ₹)" required>
              <div className="space-y-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">₹</span>
                  <Input
                    type="number"
                    value={formEstimatedValue}
                    onChange={(e) => setFormEstimatedValue(e.target.value)}
                    placeholder="Enter target deal value"
                    className="pl-7 font-bold text-emerald-600 dark:text-emerald-400 text-sm"
                  />
                </div>

                {/* Variance indicator */}
                {calculatedCatalogMrp > 0 && formEstimatedValue && !isNaN(Number(formEstimatedValue)) && (
                  <div className="text-xs">
                    {Number(formEstimatedValue) < calculatedCatalogMrp ? (
                      <span className="text-amber-600 dark:text-amber-400 font-medium">
                        ₹{(calculatedCatalogMrp - Number(formEstimatedValue)).toLocaleString("en-IN")} discount ({(((calculatedCatalogMrp - Number(formEstimatedValue)) / calculatedCatalogMrp) * 100).toFixed(1)}% off MRP)
                      </span>
                    ) : Number(formEstimatedValue) > calculatedCatalogMrp ? (
                      <span className="text-blue-600 dark:text-blue-400 font-medium">
                        ₹{(Number(formEstimatedValue) - calculatedCatalogMrp).toLocaleString("en-IN")} premium (+{(((Number(formEstimatedValue) - calculatedCatalogMrp) / calculatedCatalogMrp) * 100).toFixed(1)}% over MRP)
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        Matches Catalog MRP (0% discount)
                      </span>
                    )}
                  </div>
                )}

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground mr-0.5">Presets:</span>
                  {[
                    { label: "0% MRP", factor: 1 },
                    { label: "-5%", factor: 0.95 },
                    { label: "-10%", factor: 0.90 },
                    { label: "-15%", factor: 0.85 },
                    { label: "-20%", factor: 0.80 },
                    { label: "-25%", factor: 0.75 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setFormEstimatedValue(String(Math.round(calculatedCatalogMrp * preset.factor)))}
                      className="rounded border border-border/60 bg-background hover:bg-accent px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </Field>
          </div>
          
          <Field label="Status">
            <Select value={formStatus} onValueChange={(val) => setFormStatus(val as any)}>
              <SelectTrigger>
                <SelectValue placeholder="Interested" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Interested">Interested</SelectItem>
                <SelectItem value="Quotation Shared">Quotation Shared</SelectItem>
                <SelectItem value="Follow-up">Follow-up</SelectItem>
                <SelectItem value="Not Interested">Not Interested</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label="Note / Remarks">
            <Textarea
              placeholder="Enter initial lead notes, customer requirements, or remarks..."
              value={formNote}
              onChange={(e) => setFormNote(e.target.value)}
              rows={2}
              className="resize-none text-xs"
            />
          </Field>
        </AddDrawer>
      }
    >
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatBlock label="Total Leads" value={String(rows.length)} />
        <StatBlock label="Quotation Shared" value={String(rows.filter(r => r.status === "Quotation Shared").length)} />
        <StatBlock label="Missed Follow-ups" value={String(missedCount)} />
      </div>

      {/* Filter Toolbar & Actions Section */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Search input */}
          <div className="relative w-full lg:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer, phone..."
              className="h-10 rounded-full border-border/70 pl-9"
            />
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex items-center gap-2 flex-1 justify-end flex-wrap">
            {/* Expandable Filter Toggle Button */}
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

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

            {/* More Actions Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 px-3 flex items-center gap-1.5 cursor-pointer font-bold shrink-0 bg-background hover:bg-accent"
                  title="More Actions"
                >
                  <MoreVertical className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs">More</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 bg-card border-border shadow-md">
                <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">Lead Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleExportCSV}
                  className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                >
                  <Download className="h-4 w-4 text-muted-foreground" />
                  <span>Export CSV</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => document.getElementById("leads-bulk-upload-input")?.click()}
                  className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                >
                  <Upload className="h-4 w-4 text-primary" />
                  <span>Bulk Upload</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleDownloadTemplate}
                  className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                >
                  <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                  <span>Download Template</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Hidden Input for Bulk Upload */}
            <input
              id="leads-bulk-upload-input"
              type="file"
              accept=".csv"
              onChange={handleBulkUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={4}
          onReset={() => {
            setStatusFilter("all");
            setSourceFilter("all");
            setDatePreset("all");
            setStartDate("");
            setEndDate("");
            setProductFilter("all");
          }}
          customDateRange={
            datePreset === "custom" && (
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
          <FilterField label="Follow-up Date">
            <Select
              value={datePreset}
              onValueChange={(val) => {
                setDatePreset(val);
                if (val !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Follow-up Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Follow-up Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last_7">Last 7 Days (Week)</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Lead Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="interested">Interested</SelectItem>
                <SelectItem value="quotation">Quotation Shared</SelectItem>
                <SelectItem value="followup">Follow-up</SelectItem>
                <SelectItem value="not">Not Interested</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Lead Source">
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                <SelectItem value="Instagram">Instagram</SelectItem>
                <SelectItem value="Reference Person">Reference Person</SelectItem>
                <SelectItem value="Website Form">Website Form</SelectItem>
                <SelectItem value="Cold Call">Cold Call</SelectItem>
                <SelectItem value="Exhibition">Exhibition</SelectItem>
                <SelectItem value="Meta Ads">Meta Ads</SelectItem>
                <SelectItem value="Google Ads">Google Ads</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Product Interest">
            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Product Interest" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                {productOptions.map((prod) => (
                  <SelectItem key={prod} value={prod}>{prod}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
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
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Product Info & Est. Value</th>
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
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center rounded-md bg-muted/80 px-2 py-0.5 text-xs font-semibold text-foreground border border-border/50">
                        {r.source || "WhatsApp"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-foreground">{r.product}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                          Est: ₹{(r.dealValue || 20000).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </td>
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
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Product Interest</span>
                        <span className="font-medium text-slate-850 dark:text-slate-200">{r.product}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-dashed border-border/60">
                        <div>
                          <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Est. Deal Value</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                            ₹{(r.dealValue || 20000).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Lead Source</span>
                          <span className="font-semibold text-foreground">{r.source || "WhatsApp"}</span>
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">Next Follow-up</span>
                        <span className="font-semibold text-primary">{r.followUp}</span>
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
