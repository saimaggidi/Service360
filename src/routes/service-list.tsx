import { createFileRoute, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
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
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  Search,
  Clock,
  CheckCircle2,
  CalendarDays,
  Wrench,
  ShieldCheck,
  Wallet,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Play,
  Users,
  List,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Phone,
  CalendarClock,
  ExternalLink,
  UserRound,
} from "lucide-react";

export const Route = createFileRoute("/service-list")({
  head: () => ({
    meta: [
      { title: "Service List — Service360" },
      {
        name: "description",
        content: "Comprehensive service list with status tracking, upcoming schedules, and service type breakdown.",
      },
    ],
  }),
  component: ServiceListPage,
});

/* ─────────────────── Service Data ─────────────────── */
interface ServiceItem {
  id: string;
  sl: string;
  customer: string;
  contact: string;
  phone: string;
  area: string;
  product: string;
  serviceType: "AMC" | "Paid" | "Warranty";
  status: "Pending" | "Scheduled" | "In Progress" | "Completed" | "Cancelled";
  priority: "High" | "Medium" | "Low";
  scheduledDate: string;
  technician: string;
  description: string;
  x: number;
  y: number;
}

const initialServiceData: ServiceItem[] = [
  { id: "SRV-3001", sl: "01", customer: "Acme Manufacturing", contact: "Rajesh Gupta", phone: "+91 98450 12345", area: "Peenya", product: "HVAC Central Unit", serviceType: "AMC", status: "Pending", priority: "High", scheduledDate: "2026-07-31", technician: "Unassigned", description: "Annual maintenance check for central AC unit", x: 28, y: 22 },
  { id: "SRV-3002", sl: "02", customer: "Green Valley Apts", contact: "Sunita Reddy", phone: "+91 98765 43210", area: "Whitefield", product: "RO Water Purifier", serviceType: "Warranty", status: "Scheduled", priority: "Medium", scheduledDate: "2026-07-31", technician: "Priya Nair", description: "Filter replacement under warranty", x: 78, y: 35 },
  { id: "SRV-3003", sl: "03", customer: "Sunrise Hospital", contact: "Dr. Anand Kumar", phone: "+91 99887 65432", area: "Marathahalli", product: "Medical Chiller", serviceType: "AMC", status: "In Progress", priority: "High", scheduledDate: "2026-07-31", technician: "Ahmed Khan", description: "Quarterly AMC inspection for medical cooling systems", x: 72, y: 45 },
  { id: "SRV-3004", sl: "04", customer: "Blue Star Hotels", contact: "Meera Krishnan", phone: "+91 90080 11223", area: "Indiranagar", product: "Split AC x12", serviceType: "Paid", status: "Completed", priority: "Low", scheduledDate: "2026-07-30", technician: "Vikram Rao", description: "Paid servicing of all 12 split AC units", x: 62, y: 50 },
  { id: "SRV-3005", sl: "05", customer: "Metro Residency", contact: "Kiran Patil", phone: "+91 98450 99876", area: "Koramangala", product: "Solar Panel 5kW", serviceType: "Paid", status: "Pending", priority: "Medium", scheduledDate: "2026-08-01", technician: "Unassigned", description: "Panel cleaning and efficiency check", x: 52, y: 65 },
  { id: "SRV-3006", sl: "06", customer: "Prakash Industries", contact: "Vikram Mehta", phone: "+91 98765 11122", area: "Rajajinagar", product: "Industrial Compressor", serviceType: "AMC", status: "Scheduled", priority: "High", scheduledDate: "2026-08-01", technician: "Rahul Sharma", description: "Bi-annual compressor overhaul under AMC", x: 22, y: 42 },
  { id: "SRV-3007", sl: "07", customer: "Sai Baba Medical", contact: "Dr. Lakshmi", phone: "+91 90080 55443", area: "Jayanagar", product: "Medical Oxygen System", serviceType: "Warranty", status: "Pending", priority: "High", scheduledDate: "2026-08-01", technician: "Unassigned", description: "Warranty claim — pressure regulator faulty", x: 42, y: 72 },
  { id: "SRV-3008", sl: "08", customer: "Coastal Foods Ltd", contact: "Ramesh Naidu", phone: "+91 98450 77889", area: "Electronic City", product: "Cold Storage Unit", serviceType: "AMC", status: "In Progress", priority: "Medium", scheduledDate: "2026-07-31", technician: "Priya Nair", description: "Thermostat calibration and coolant refill", x: 55, y: 85 },
  { id: "SRV-3009", sl: "09", customer: "TechPark Solutions", contact: "Arun Sharma", phone: "+91 98450 22334", area: "ITPL", product: "HVAC Package Unit", serviceType: "Paid", status: "Scheduled", priority: "Low", scheduledDate: "2026-08-02", technician: "Vikram Rao", description: "On-demand duct cleaning service", x: 82, y: 28 },
  { id: "SRV-3010", sl: "10", customer: "Royal Gardens Villa", contact: "Priya Das", phone: "+91 90080 33221", area: "Bannerghatta", product: "Solar Inverter 3kW", serviceType: "Warranty", status: "Pending", priority: "Medium", scheduledDate: "2026-08-02", technician: "Unassigned", description: "Inverter display malfunction — warranty service", x: 45, y: 90 },
  { id: "SRV-3011", sl: "11", customer: "Hebbal Milk Dairy", contact: "Ganesh Rao", phone: "+91 98765 88776", area: "Hebbal", product: "Water Purifier Industrial", serviceType: "AMC", status: "Scheduled", priority: "Medium", scheduledDate: "2026-08-03", technician: "Rahul Sharma", description: "Scheduled filter membrane replacement", x: 38, y: 15 },
  { id: "SRV-3012", sl: "12", customer: "Malleshwaram Clinic", contact: "Dr. Suresh", phone: "+91 99887 11223", area: "Malleshwaram", product: "Medical Sterilizer", serviceType: "AMC", status: "Pending", priority: "Low", scheduledDate: "2026-08-04", technician: "Unassigned", description: "Routine sterilizer chamber inspection", x: 30, y: 38 },
  { id: "SRV-3013", sl: "13", customer: "KR Puram Warehouse", contact: "Naveen Kumar", phone: "+91 98450 44556", area: "KR Puram", product: "Industrial Exhaust Fan", serviceType: "Paid", status: "Cancelled", priority: "Low", scheduledDate: "2026-08-05", technician: "Vikram Rao", description: "Customer cancelled — rescheduled", x: 85, y: 42 },
  { id: "SRV-3014", sl: "14", customer: "JP Nagar Complex", contact: "Shanthi Bai", phone: "+91 90080 99887", area: "JP Nagar", product: "Solar Panel 10kW", serviceType: "Warranty", status: "Scheduled", priority: "High", scheduledDate: "2026-08-05", technician: "Sneha Iyer", description: "Panel micro-crack replacement under warranty", x: 40, y: 78 },
  { id: "SRV-3015", sl: "15", customer: "Yeshwanthpur Mill", contact: "Deepak Jain", phone: "+91 98765 55667", area: "Yeshwanthpur", product: "HVAC Ducting System", serviceType: "AMC", status: "Completed", priority: "Medium", scheduledDate: "2026-07-28", technician: "Rahul Sharma", description: "Duct leak sealing and airflow balancing", x: 25, y: 28 },
  { id: "SRV-3016", sl: "16", customer: "Brigade Gateway", contact: "Mohan Rao", phone: "+91 98450 66778", area: "Rajajinagar", product: "VRF System", serviceType: "AMC", status: "Pending", priority: "High", scheduledDate: "2026-08-06", technician: "Unassigned", description: "VRF refrigerant leak check — quarterly AMC", x: 18, y: 55 },
  { id: "SRV-3017", sl: "17", customer: "Prestige Tech Park", contact: "Sanjay K.", phone: "+91 90080 44332", area: "Marathahalli", product: "Chiller Plant", serviceType: "Paid", status: "Scheduled", priority: "Medium", scheduledDate: "2026-08-07", technician: "Ahmed Khan", description: "Chiller condenser cleaning — paid service", x: 75, y: 55 },
  { id: "SRV-3018", sl: "18", customer: "Sagar Hospital", contact: "Dr. Pooja", phone: "+91 99887 22334", area: "Jayanagar", product: "UPS Medical Grade", serviceType: "Warranty", status: "In Progress", priority: "High", scheduledDate: "2026-07-31", technician: "Vikram Rao", description: "UPS battery replacement under warranty", x: 48, y: 70 },
];

const customerOptions = [
  "Acme Manufacturing",
  "Green Valley Apts",
  "Sunrise Hospital",
  "Blue Star Hotels",
  "Metro Residency",
  "Prakash Industries",
  "Sai Baba Medical",
  "Coastal Foods Ltd",
  "TechPark Solutions",
  "Royal Gardens Villa",
  "Hebbal Milk Dairy",
  "Malleshwaram Clinic",
];

const productOptions = [
  "HVAC Central Unit",
  "RO Water Purifier",
  "Medical Chiller",
  "Split AC x12",
  "Solar Panel 5kW",
  "Industrial Compressor",
  "Medical Oxygen System",
  "Cold Storage Unit",
  "HVAC Package Unit",
  "Solar Inverter 3kW",
  "Water Purifier Industrial",
  "Medical Sterilizer",
  "VRF System",
];

const technicianOptions = [
  { name: "Rahul Sharma", role: "Senior HVAC Specialist", empId: "#TECH-104" },
  { name: "Priya Nair", role: "Solar & Water Expert", empId: "#TECH-205" },
  { name: "Ahmed Khan", role: "Electrical Inspector", empId: "#TECH-302" },
  { name: "Sneha Iyer", role: "Medical Devices Analyst", empId: "#TECH-409" },
  { name: "Vikram Rao", role: "Industrial Lead Technician", empId: "#TECH-501" },
  { name: "Anita Desai", role: "Appliances Specialist", empId: "#TECH-612" },
];

/* ─────────────────── Tone helpers ─────────────────── */
const statusTone: Record<string, StatusTone> = {
  Pending: "warning", Scheduled: "info", "In Progress": "primary", Completed: "success", Cancelled: "muted",
};
const serviceTypeTone: Record<string, StatusTone> = {
  AMC: "success", Paid: "info", Warranty: "primary",
};
const priorityTone: Record<string, StatusTone> = {
  High: "destructive", Medium: "warning", Low: "muted",
};
const statusPinColor: Record<string, string> = {
  Pending: "#f59e0b", Scheduled: "#3b82f6", "In Progress": "#8b5cf6", Completed: "#22c55e", Cancelled: "#94a3b8",
};

/* ─────────────────── Date helper ─────────────────── */
function getDateLabel(dateStr: string): string {
  const today = new Date("2026-07-31");
  const date = new Date(dateStr);
  const diffDays = Math.floor((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "Overdue";
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays <= 7) return "This Week";
  if (diffDays <= 14) return "Next Week";
  if (diffDays <= 30) return "This Month";
  return "Later";
}

/* ─────────────────── Stat Block ─────────────────── */
function StatBlock({ label, value, icon: Icon }: { label: string; value: string; icon: any }) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
          </div>
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

type ViewMode = "list" | "card" | "map";

function ServiceListPage() {
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>(initialServiceData);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [scheduleFilter, setScheduleFilter] = useState("all");
  const [customDate, setCustomDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<ViewMode>("list");

  // Popup state (View Details)
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // Schedule & Assign Technician Modal State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [targetService, setTargetService] = useState<ServiceItem | null>(null);
  const [formCustomer, setFormCustomer] = useState("");
  const [formProduct, setFormProduct] = useState("");
  const [formServiceType, setFormServiceType] = useState<"AMC" | "Paid" | "Warranty">("AMC");
  const [formPriority, setFormPriority] = useState<"High" | "Medium" | "Low">("Medium");
  const [formTechnician, setFormTechnician] = useState("Rahul Sharma");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formTimeSlot, setFormTimeSlot] = useState("Morning (09:00 AM - 12:00 PM)");
  const [formRemarks, setFormRemarks] = useState("");

  // Map hover
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, typeFilter, scheduleFilter, customDate]);

  const counts = useMemo(() => ({
    total: services.length,
    pending: services.filter(s => s.status === "Pending").length,
    scheduled: services.filter(s => s.status === "Scheduled").length,
    inProgress: services.filter(s => s.status === "In Progress").length,
    completed: services.filter(s => s.status === "Completed").length,
    amc: services.filter(s => s.serviceType === "AMC").length,
    paid: services.filter(s => s.serviceType === "Paid").length,
    warranty: services.filter(s => s.serviceType === "Warranty").length,
    today: services.filter(s => getDateLabel(s.scheduledDate) === "Today").length,
    tomorrow: services.filter(s => getDateLabel(s.scheduledDate) === "Tomorrow").length,
    nextWeek: services.filter(s => getDateLabel(s.scheduledDate) === "Next Week").length,
    previouslyDue: services.filter(s => {
      const d = new Date(s.scheduledDate);
      const today = new Date("2026-07-31");
      return d < today && s.status !== "Completed" && s.status !== "Cancelled";
    }).length,
  }), [services]);

  const filtered = services.filter((s) => {
    const matchesSearch = !q || s.customer.toLowerCase().includes(q.toLowerCase()) || s.id.toLowerCase().includes(q.toLowerCase()) || s.product.toLowerCase().includes(q.toLowerCase()) || s.technician.toLowerCase().includes(q.toLowerCase());
    const matchesStatus = statusFilter === "all" || (statusFilter === "pending" && s.status === "Pending") || (statusFilter === "scheduled" && s.status === "Scheduled") || (statusFilter === "inprogress" && s.status === "In Progress") || (statusFilter === "completed" && s.status === "Completed") || (statusFilter === "cancelled" && s.status === "Cancelled");
    const matchesType = typeFilter === "all" || (typeFilter === "amc" && s.serviceType === "AMC") || (typeFilter === "paid" && s.serviceType === "Paid") || (typeFilter === "warranty" && s.serviceType === "Warranty");

    let matchesSchedule = true;
    if (scheduleFilter === "Previously Due") {
      const d = new Date(s.scheduledDate);
      const today = new Date("2026-07-31");
      matchesSchedule = d < today && s.status !== "Completed" && s.status !== "Cancelled";
    } else if (scheduleFilter === "Custom Date") {
      matchesSchedule = !customDate || s.scheduledDate === customDate;
    } else if (scheduleFilter !== "all") {
      matchesSchedule = getDateLabel(s.scheduledDate) === scheduleFilter;
    }

    return matchesSearch && matchesStatus && matchesType && matchesSchedule;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedServices = filtered.slice(startIndex, endIndex);

  const openPopup = (s: ServiceItem) => {
    setSelectedService(s);
    setIsPopupOpen(true);
  };

  const openScheduleModal = (s: ServiceItem) => {
    setTargetService(s);
    setFormCustomer(s.customer);
    setFormProduct(s.product);
    setFormServiceType(s.serviceType);
    setFormPriority(s.priority);
    setFormTechnician(s.technician === "Unassigned" ? "Rahul Sharma" : s.technician);
    setFormDate(s.scheduledDate || new Date().toISOString().split("T")[0]);
    setFormRemarks(s.description || "");
    setIsScheduleModalOpen(true);
  };

  const handleAssignAndSchedule = () => {
    if (!targetService) return;

    setServices((prev) =>
      prev.map((item) => {
        if (item.id === targetService.id) {
          return {
            ...item,
            customer: formCustomer,
            product: formProduct,
            serviceType: formServiceType,
            priority: formPriority,
            status: "Scheduled",
            technician: formTechnician,
            scheduledDate: formDate,
            description: formRemarks || item.description,
          };
        }
        return item;
      })
    );

    // Update view popup if open for this item
    if (selectedService && selectedService.id === targetService.id) {
      setSelectedService((prev) =>
        prev
          ? {
              ...prev,
              customer: formCustomer,
              product: formProduct,
              serviceType: formServiceType,
              priority: formPriority,
              status: "Scheduled",
              technician: formTechnician,
              scheduledDate: formDate,
              description: formRemarks || prev.description,
            }
          : null
      );
    }

    toast.success(`Service call ${targetService.id} scheduled & assigned to ${formTechnician}`);
    setIsScheduleModalOpen(false);
    setIsPopupOpen(false);
  };

  return (
    <AppShell title="Service List">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBlock label="Total Services" value={String(counts.total)} icon={Wrench} />
        <StatBlock label="Pending" value={String(counts.pending)} icon={Clock} />
        <StatBlock label="In Progress" value={String(counts.inProgress)} icon={Play} />
        <StatBlock label="Completed" value={String(counts.completed)} icon={CheckCircle2} />
      </div>

      {/* Service Type breakdown */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-success/10 text-success"><ShieldCheck className="h-5 w-5" /></div>
            <div><div className="text-sm text-muted-foreground">AMC Services</div><div className="text-xl font-bold">{counts.amc}</div></div>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-info/10 text-info"><Wallet className="h-5 w-5" /></div>
            <div><div className="text-sm text-muted-foreground">Paid Services</div><div className="text-xl font-bold">{counts.paid}</div></div>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><BadgeCheck className="h-5 w-5" /></div>
            <div><div className="text-sm text-muted-foreground">Warranty Services</div><div className="text-xl font-bold">{counts.warranty}</div></div>
          </CardContent>
        </Card>
      </div>

      {/* Search + Filters + View Toggle */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search service ID, customer, product or technician…" className="h-10 rounded-full border-border/70 pl-9" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10 w-full rounded-md sm:w-36"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending ({counts.pending})</SelectItem>
                <SelectItem value="scheduled">Scheduled ({counts.scheduled})</SelectItem>
                <SelectItem value="inprogress">In Progress ({counts.inProgress})</SelectItem>
                <SelectItem value="completed">Completed ({counts.completed})</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-10 w-full rounded-md sm:w-36"><SelectValue placeholder="Service Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="amc">AMC ({counts.amc})</SelectItem>
                <SelectItem value="paid">Paid ({counts.paid})</SelectItem>
                <SelectItem value="warranty">Warranty ({counts.warranty})</SelectItem>
              </SelectContent>
            </Select>
            <Select value={scheduleFilter} onValueChange={setScheduleFilter}>
              <SelectTrigger className="h-10 w-full rounded-md sm:w-36"><SelectValue placeholder="Schedule" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Schedules</SelectItem>
                <SelectItem value="Today">Today ({counts.today})</SelectItem>
                <SelectItem value="Tomorrow">Tomorrow ({counts.tomorrow})</SelectItem>
                <SelectItem value="This Week">This Week</SelectItem>
                <SelectItem value="Next Week">Next Week ({counts.nextWeek})</SelectItem>
                <SelectItem value="This Month">This Month</SelectItem>
                <SelectItem value="Previously Due">Previously Due ({counts.previouslyDue})</SelectItem>
                <SelectItem value="Overdue">Overdue</SelectItem>
                <SelectItem value="Custom Date">Custom Date</SelectItem>
              </SelectContent>
            </Select>
            {scheduleFilter === "Custom Date" && (
              <Input type="date" value={customDate} onChange={(e) => setCustomDate(e.target.value)} className="h-10 w-full rounded-md sm:w-40" />
            )}

            {/* View Toggle */}
            <div className="flex items-center rounded-lg border border-border/70 bg-muted/30 p-0.5">
              {([
                { key: "list" as ViewMode, icon: List, label: "List" },
                { key: "card" as ViewMode, icon: LayoutGrid, label: "Card" },
                { key: "map" as ViewMode, icon: MapIcon, label: "Map" },
              ]).map(v => (
                <button
                  key={v.key}
                  onClick={() => setViewMode(v.key)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    viewMode === v.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <v.icon className="h-3.5 w-3.5" />
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── LIST VIEW ── */}
      {viewMode === "list" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">SL.No</th>
                  <th className="px-4 py-3">Service ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Service Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Scheduled Date</th>
                  <th className="px-4 py-3">Technician</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedServices.map((s) => {
                  const dateLabel = getDateLabel(s.scheduledDate);
                  const isPending = s.status === "Pending";
                  return (
                    <tr key={s.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                      <td className="px-4 py-4 text-muted-foreground">{s.sl}</td>
                      <td className="px-4 py-4"><span className="font-semibold text-primary">{s.id}</span></td>
                      <td className="px-4 py-4">
                        <div className="font-semibold">{s.customer}</div>
                        <div className="text-xs text-muted-foreground">{s.phone}</div>
                      </td>
                      <td className="px-4 py-4">
                        <div>{s.product}</div>
                        <div className="text-xs text-muted-foreground">{s.area}</div>
                      </td>
                      <td className="px-4 py-4"><StatusBadge tone={serviceTypeTone[s.serviceType]}>{s.serviceType}</StatusBadge></td>
                      <td className="px-4 py-4"><StatusBadge tone={statusTone[s.status]}>{s.status}</StatusBadge></td>
                      <td className="px-4 py-4"><StatusBadge tone={priorityTone[s.priority]}>{s.priority}</StatusBadge></td>
                      <td className="px-4 py-4">
                        <div className="tabular-nums">{new Date(s.scheduledDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</div>
                        <div className={cn("text-xs font-medium mt-0.5", (dateLabel === "Today" || dateLabel === "Overdue") ? "text-destructive" : dateLabel === "Tomorrow" ? "text-warning-foreground" : "text-muted-foreground")}>{dateLabel}</div>
                      </td>
                      <td className="px-4 py-4">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                            Unassigned
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground text-[10px] font-bold">
                              {s.technician.split(" ").map(n => n[0]).join("")}
                            </div>
                            <span>{s.technician}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Button variant="outline" size="sm" className="flex items-center gap-1 cursor-pointer" onClick={() => openPopup(s)}>
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {paginatedServices.length === 0 && (
                  <tr><td colSpan={10} className="p-10 text-center text-muted-foreground">No services found matching your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
            <div className="flex items-center gap-2">
              <span>Show</span>
              <Select value={String(pageSize)} onValueChange={(val) => { setPageSize(Number(val)); setCurrentPage(1); }}>
                <SelectTrigger className="h-7 w-[70px] bg-background border-border"><SelectValue placeholder={String(pageSize)} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem><SelectItem value="10">10</SelectItem><SelectItem value="25">25</SelectItem><SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span>entries</span>
            </div>
            <span>Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries</span>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={activePage === 1} className="h-8 px-2"><ChevronLeft className="h-4 w-4" /> Prev</Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button key={p} variant={p === activePage ? "default" : "ghost"} size="sm" onClick={() => setCurrentPage(p)} className={cn("h-8 w-8 p-0", p === activePage && "bg-primary text-primary-foreground")}>{p}</Button>
              ))}
              <Button variant="ghost" size="sm" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={activePage === totalPages} className="h-8 px-2">Next <ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        </Card>
      )}

      {/* ── CARD VIEW ── */}
      {viewMode === "card" && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => {
            const dateLabel = getDateLabel(s.scheduledDate);
            const isPending = s.status === "Pending";
            return (
              <Card key={s.id} className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-shadow cursor-pointer" onClick={() => openPopup(s)}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-semibold text-primary">{s.id}</div>
                      <div className="font-bold text-foreground mt-0.5">{s.customer}</div>
                      <div className="text-xs text-muted-foreground">{s.area}</div>
                    </div>
                    <StatusBadge tone={statusTone[s.status]}>{s.status}</StatusBadge>
                  </div>
                  <div className="text-sm text-muted-foreground">{s.product}</div>
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1">
                      <StatusBadge tone={serviceTypeTone[s.serviceType]}>{s.serviceType}</StatusBadge>
                    </div>
                    <StatusBadge tone={priorityTone[s.priority]}>{s.priority}</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/40 pt-2">
                    {isPending ? (
                      <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                        Technician Unassigned
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <div className="grid h-5 w-5 place-items-center rounded-full bg-muted text-muted-foreground text-[9px] font-bold">{s.technician.split(" ").map(n => n[0]).join("")}</div>
                        <span className="text-xs font-medium">{s.technician}</span>
                      </div>
                    )}
                    <div className="text-right">
                      <div className="text-xs tabular-nums font-medium">{new Date(s.scheduledDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</div>
                      <div className={cn("text-[10px] font-semibold", (dateLabel === "Today" || dateLabel === "Overdue") ? "text-destructive" : "text-muted-foreground")}>{dateLabel}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full p-10 text-center text-muted-foreground">No services found matching your filters.</div>
          )}
        </div>
      )}

      {/* ── MAP VIEW ── */}
      {viewMode === "map" && (
        <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden bg-card">
          <div className="relative w-full" style={{ paddingBottom: "60%" }}>
            <div className="absolute inset-0 bg-gradient-to-br from-[#e8f4f8] via-[#f0f4e8] to-[#e8e4f0] dark:from-[#1a1f2e] dark:via-[#1e2a1f] dark:to-[#251e2e]">
              <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:30px_30px]" />
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M 5 20 Q 25 18, 50 20 T 95 22" stroke="var(--border)" strokeWidth="0.4" fill="none" strokeOpacity="0.5" />
                <path d="M 5 50 Q 30 48, 55 52 T 95 50" stroke="var(--border)" strokeWidth="0.4" fill="none" strokeOpacity="0.5" />
                <path d="M 5 80 Q 35 78, 60 82 T 95 80" stroke="var(--border)" strokeWidth="0.4" fill="none" strokeOpacity="0.5" />
                <path d="M 20 5 Q 18 30, 22 55 T 20 95" stroke="var(--border)" strokeWidth="0.4" fill="none" strokeOpacity="0.5" />
                <path d="M 50 5 Q 52 25, 48 50 T 52 95" stroke="var(--border)" strokeWidth="0.4" fill="none" strokeOpacity="0.5" />
                <path d="M 80 5 Q 78 35, 82 60 T 78 95" stroke="var(--border)" strokeWidth="0.4" fill="none" strokeOpacity="0.5" />
              </svg>

              {/* Service Pins */}
              {filtered.map((s) => {
                const isHovered = hoveredPin === s.id;
                const pinColor = statusPinColor[s.status];
                return (
                  <div
                    key={s.id}
                    className="absolute cursor-pointer"
                    style={{ left: `${s.x}%`, top: `${s.y}%`, transform: "translate(-50%, -100%)", zIndex: isHovered ? 50 : 10 }}
                    onClick={() => openPopup(s)}
                    onMouseEnter={() => setHoveredPin(s.id)}
                    onMouseLeave={() => setHoveredPin(null)}
                  >
                    {(s.status === "Pending" || s.status === "In Progress") && (
                      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full animate-ping" style={{ backgroundColor: pinColor, opacity: 0.25 }} />
                    )}
                    <div className="relative transition-transform duration-200" style={{ transform: isHovered ? "scale(1.3)" : "scale(1)" }}>
                      <svg width="24" height="32" viewBox="0 0 28 36" fill="none">
                        <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z" fill={pinColor} stroke="white" strokeWidth="1.5" />
                        <circle cx="14" cy="13" r="5" fill="white" fillOpacity="0.9" />
                      </svg>
                    </div>
                    {isHovered && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 min-w-[170px] rounded-lg border bg-card/95 px-3 py-2 backdrop-blur shadow-xl text-left pointer-events-none z-50">
                        <div className="text-[11px] font-bold text-foreground truncate">{s.customer}</div>
                        <div className="text-[10px] text-muted-foreground">{s.product} • {s.area}</div>
                        <div className="flex items-center gap-1 mt-1">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pinColor }} />
                          <span className="text-[9px] font-bold" style={{ color: pinColor }}>{s.status}</span>
                          <span className="text-[9px] text-muted-foreground ml-1">• {s.status === "Pending" ? "Unassigned" : s.technician}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Legend */}
              <div className="absolute bottom-3 left-3 rounded-lg border bg-card/90 px-3 py-2 backdrop-blur shadow-md">
                <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground mb-1">Service Status</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {Object.entries(statusPinColor).map(([status, color]) => (
                    <div key={status} className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-[9px] font-semibold text-foreground/70">{status}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute top-3 right-3 rounded-lg border bg-card/90 px-3 py-2 backdrop-blur shadow-md">
                <div className="text-[10px] text-muted-foreground">Service Locations</div>
                <div className="text-sm font-black text-foreground">{filtered.length} Services</div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ── SERVICE DETAIL POPUP ── */}
      <Dialog open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border/70">
          {selectedService && (
            <>
              {/* Header with status color bar */}
              <div className="px-5 pt-5 pb-4" style={{ borderBottom: `3px solid ${statusPinColor[selectedService.status]}` }}>
                <DialogHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <DialogTitle className="text-base font-bold text-foreground leading-snug">
                        {selectedService.customer}
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />{selectedService.area} • {selectedService.id}
                      </DialogDescription>
                    </div>
                    <StatusBadge tone={statusTone[selectedService.status]}>{selectedService.status}</StatusBadge>
                  </div>
                </DialogHeader>
              </div>

              <div className="px-5 py-4 space-y-4">
                {/* Contact */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-foreground">{selectedService.contact}</div>
                    <div className="text-[11px] text-muted-foreground">{selectedService.phone}</div>
                  </div>
                  <Button size="sm" variant="outline" className="h-8 gap-1 text-xs font-bold text-green-600 border-green-200 hover:bg-green-50 cursor-pointer" onClick={() => toast.success(`Calling ${selectedService.phone}...`)}>
                    <Phone className="h-3.5 w-3.5" /> Call
                  </Button>
                </div>

                {/* Product & Service Details */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Product</div><div className="text-xs font-semibold text-foreground mt-0.5">{selectedService.product}</div></div>
                  <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Service Type</div><div className="mt-0.5"><StatusBadge tone={serviceTypeTone[selectedService.serviceType]}>{selectedService.serviceType}</StatusBadge></div></div>
                  <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Priority</div><div className="mt-0.5"><StatusBadge tone={priorityTone[selectedService.priority]}>{selectedService.priority}</StatusBadge></div></div>
                  <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Scheduled</div><div className="text-xs font-semibold text-foreground mt-0.5">{new Date(selectedService.scheduledDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</div></div>
                </div>

                {/* Description */}
                <div className="rounded-lg border border-border/60 p-3">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Description</div>
                  <div className="text-xs text-foreground mt-1">{selectedService.description}</div>
                </div>

                {/* Technician Display */}
                {selectedService.status === "Pending" ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-3">
                    <UserRound className="h-5 w-5 text-amber-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-amber-700 dark:text-amber-400">Technician Not Assigned</div>
                      <div className="text-[11px] text-amber-600/90 dark:text-amber-300">Assign a technician & select schedule parameters to confirm this service.</div>
                    </div>
                  </div>
                ) : (
                  <div className={cn("rounded-lg border p-3", selectedService.status === "In Progress" ? "border-primary/30 bg-primary/5" : "border-border/60")}>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      {selectedService.status === "In Progress" ? "Technician Currently Working" : "Assigned Technician"}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {selectedService.technician.split(" ").map(n => n[0]).join("")}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-foreground">{selectedService.technician}</div>
                        {selectedService.status === "In Progress" && (
                          <div className="text-[10px] text-primary font-semibold flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                            Currently servicing — {selectedService.product}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Completed Tag */}
                {selectedService.status === "Completed" && (
                  <div className="rounded-lg border border-success/30 bg-success/5 p-3 flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-success">Service Completed</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">Completed on {new Date(selectedService.scheduledDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</div>
                    </div>
                  </div>
                )}

                {/* Status-based Actions */}
                <div className="space-y-2 pt-1">
                  {/* Pending — Schedule for Service */}
                  {selectedService.status === "Pending" && (
                    <Button size="sm" className="w-full h-9 gap-1.5 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm" onClick={() => openScheduleModal(selectedService)}>
                      <CalendarClock className="h-3.5 w-3.5" /> Schedule for Service
                    </Button>
                  )}

                  {/* Completed — View Profile */}
                  {selectedService.status === "Completed" && (
                    <Button size="sm" className="w-full h-9 gap-1.5 text-xs font-bold bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm" onClick={() => { setIsPopupOpen(false); router.navigate({ to: "/customers" }); }}>
                      <ExternalLink className="h-3.5 w-3.5" /> View Customer Profile
                    </Button>
                  )}

                  {/* In Progress — open customer profile */}
                  {selectedService.status === "In Progress" && (
                    <Button size="sm" className="w-full h-9 gap-1.5 text-xs font-bold bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm" onClick={() => { setIsPopupOpen(false); router.navigate({ to: "/customers" }); }}>
                      <ExternalLink className="h-3.5 w-3.5" /> Open Customer Profile
                    </Button>
                  )}

                  {/* Scheduled — Open Profile */}
                  {selectedService.status === "Scheduled" && (
                    <Button size="sm" className="w-full h-9 gap-1.5 text-xs font-bold bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm" onClick={() => { setIsPopupOpen(false); router.navigate({ to: "/customers" }); }}>
                      <ExternalLink className="h-3.5 w-3.5" /> Open Customer Profile
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── SCHEDULE & ASSIGN TECHNICIAN MODAL ── */}
      <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden bg-card border-border/70">
          <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-5 py-4 border-b border-border/60">
            <DialogHeader>
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <CalendarClock className="h-4 w-4" />
                <span>Schedule & Assign Technician</span>
              </div>
              <DialogTitle className="text-base font-bold text-foreground mt-1">
                {targetService?.id} — {formCustomer}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Configure customer details, product, technician assignment and scheduling parameters.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
            {/* Customer Selection Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground/80 flex items-center gap-1">
                <UserRound className="h-3.5 w-3.5 text-primary" /> Customer Name <span className="text-destructive">*</span>
              </label>
              <Select value={formCustomer} onValueChange={setFormCustomer}>
                <SelectTrigger className="h-9 w-full text-xs font-medium">
                  <SelectValue placeholder="Select Customer" />
                </SelectTrigger>
                <SelectContent>
                  {customerOptions.map((c) => (
                    <SelectItem key={c} value={c} className="text-xs">
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Product Selection Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground/80 flex items-center gap-1">
                <Wrench className="h-3.5 w-3.5 text-primary" /> Product / System <span className="text-destructive">*</span>
              </label>
              <Select value={formProduct} onValueChange={setFormProduct}>
                <SelectTrigger className="h-9 w-full text-xs font-medium">
                  <SelectValue placeholder="Select Product" />
                </SelectTrigger>
                <SelectContent>
                  {productOptions.map((p) => (
                    <SelectItem key={p} value={p} className="text-xs">
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Service Type & Priority */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground/80">Service Type</label>
                <Select value={formServiceType} onValueChange={(val: any) => setFormServiceType(val)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AMC" className="text-xs">AMC Visit</SelectItem>
                    <SelectItem value="Paid" className="text-xs">Paid Service</SelectItem>
                    <SelectItem value="Warranty" className="text-xs">Warranty Claim</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground/80">Priority</label>
                <Select value={formPriority} onValueChange={(val: any) => setFormPriority(val)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="High" className="text-xs">High Priority</SelectItem>
                    <SelectItem value="Medium" className="text-xs">Medium Priority</SelectItem>
                    <SelectItem value="Low" className="text-xs">Low Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Technician Field Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground/80 flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-primary" /> Select Technician <span className="text-destructive">*</span>
              </label>
              <Select value={formTechnician} onValueChange={setFormTechnician}>
                <SelectTrigger className="h-10 w-full text-xs font-medium">
                  <SelectValue placeholder="Select Technician" />
                </SelectTrigger>
                <SelectContent>
                  {technicianOptions.map((t) => (
                    <SelectItem key={t.name} value={t.name} className="text-xs py-2">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-bold text-foreground">{t.name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {t.role} ({t.empId})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Scheduled Date & Time Slot */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground/80">Scheduled Date</label>
                <Input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground/80">Time Slot</label>
                <Select value={formTimeSlot} onValueChange={setFormTimeSlot}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Morning (09:00 AM - 12:00 PM)" className="text-xs">Morning (09:00 - 12:00)</SelectItem>
                    <SelectItem value="Afternoon (12:00 PM - 03:00 PM)" className="text-xs">Afternoon (12:00 - 15:00)</SelectItem>
                    <SelectItem value="Evening (03:00 PM - 06:00 PM)" className="text-xs">Evening (15:00 - 18:00)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Remarks / Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground/80">Service Notes / Remarks</label>
              <Textarea
                rows={3}
                value={formRemarks}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormRemarks(e.target.value)}
                placeholder="Enter job instructions, customer requirements or special tools needed..."
                className="text-xs resize-none"
              />
            </div>
          </div>

          <div className="border-t bg-muted/30 px-5 py-3.5 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs font-medium cursor-pointer"
              onClick={() => setIsScheduleModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="text-xs font-bold bg-primary text-white hover:bg-primary/90 gap-1.5 cursor-pointer shadow-sm"
              onClick={handleAssignAndSchedule}
            >
              <CalendarClock className="h-3.5 w-3.5" /> Assign & Schedule Service
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
