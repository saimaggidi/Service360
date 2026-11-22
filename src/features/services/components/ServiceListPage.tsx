import { useRouter, useSearch } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  StatusBadge,
  type StatusTone,
  EntityCell,
  IdCell,
  ActionCell,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { staffService } from "@/features/staff/services/staff.service";
import type { StaffOption } from "@/types/staff.types";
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
  { id: "SRV-3019", sl: "19", customer: "Koramangala Apts", contact: "Sunil Kumar", phone: "+91 99001 22334", area: "Koramangala", product: "RO Water Purifier", serviceType: "Paid", status: "Cancelled", priority: "Medium", scheduledDate: "2026-08-01", technician: "Priya Nair", description: "Customer cancelled next day request", x: 48, y: 58 },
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

export function ServiceListPage() {
  const router = useRouter();
  
  const [services, setServices] = useState<ServiceItem[]>(() => {
    if (typeof window === "undefined") return initialServiceData;
    const saved = localStorage.getItem("service_list_data");
    return saved ? JSON.parse(saved) : initialServiceData;
  });



  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [scheduleFilter, setScheduleFilter] = useState("all");
  const [customDate, setCustomDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (typeFilter !== "all" ? 1 : 0) +
    (scheduleFilter !== "all" ? 1 : 0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  
  // Tabs state
  const [serviceTab, setServiceTab] = useState<"all" | "unassigned" | "assigned" | "cancelled" | "next_day_cancelled">("all");

  // Popup state (View Details)
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // Map hover
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);

  // Popup Action States (Reschedule, Reassign, Cancel)
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isChangingTech, setIsChangingTech] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoggingRefusal, setIsLoggingRefusal] = useState(false);
  const [tempScheduleVal, setTempScheduleVal] = useState("");
  const [tempTechVal, setTempTechVal] = useState("");
  const [refusalRemarks, setRefusalRemarks] = useState("");

  useEffect(() => {
    if (!isPopupOpen) {
      setIsRescheduling(false);
      setIsChangingTech(false);
      setIsCancelling(false);
      setIsLoggingRefusal(false);
      setTempScheduleVal("");
      setTempTechVal("");
      setRefusalRemarks("");
    }
  }, [isPopupOpen]);

  const [fieldAgentOptions, setFieldAgentOptions] = useState<StaffOption[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadAgents() {
      try {
        const agents = await staffService.getFieldAgents();
        if (isMounted) {
          setFieldAgentOptions(agents);
        }
      } catch (err: unknown) {
        console.warn("Failed to load field agents in ServiceListPage:", err);
      }
    }
    void loadAgents();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveReschedule = () => {
    if (!tempScheduleVal.trim()) {
      toast.error("Please enter a valid schedule date");
      return;
    }
    setServices((prev) => {
      const updated = prev.map((s) => {
        if (s.id !== selectedService?.id) return s;
        return { ...s, scheduledDate: tempScheduleVal.trim() };
      });
      localStorage.setItem("service_list_data", JSON.stringify(updated));
      setSelectedService((prevSrv: any) => prevSrv ? { ...prevSrv, scheduledDate: tempScheduleVal.trim() } : null);
      return updated;
    });
    toast.success("Service rescheduled successfully");
    setIsRescheduling(false);
  };

  const handleSaveTechChange = () => {
    setServices((prev) => {
      const updated = prev.map((s) => {
        if (s.id !== selectedService?.id) return s;
        const newTech = tempTechVal || "Unassigned";
        const newStatus = newTech === "Unassigned" ? ("Pending" as const) : ("Scheduled" as const);
        return { ...s, technician: newTech, status: newStatus };
      });
      localStorage.setItem("service_list_data", JSON.stringify(updated));
      setSelectedService((prevSrv: any) => {
        if (!prevSrv) return null;
        const newTech = tempTechVal || "Unassigned";
        const newStatus = newTech === "Unassigned" ? ("Pending" as const) : ("Scheduled" as const);
        return { ...prevSrv, technician: newTech, status: newStatus };
      });
      return updated;
    });
    toast.success("Technician assignment updated");
    setIsChangingTech(false);
  };

  const handleConfirmCancellation = () => {
    setServices((prev) => {
      const updated = prev.map((s) => {
        if (s.id !== selectedService?.id) return s;
        return { ...s, status: "Cancelled" as const };
      });
      localStorage.setItem("service_list_data", JSON.stringify(updated));
      setSelectedService((prevSrv: any) => prevSrv ? { ...prevSrv, status: "Cancelled" as const } : null);
      return updated;
    });
    toast.success("Service request has been cancelled");
    setIsCancelling(false);
  };

  const handleSaveRefusal = () => {
    if (!refusalRemarks.trim()) {
      toast.error("Please enter refusal remarks/feedback.");
      return;
    }
    setServices((prev) => {
      const updated = prev.map((s) => {
        if (s.id !== selectedService?.id) return s;
        return { 
          ...s, 
          status: "Cancelled" as const, 
          description: `${s.description} | Refusal Feedback: ${refusalRemarks.trim()}` 
        };
      });
      localStorage.setItem("service_list_data", JSON.stringify(updated));
      setSelectedService((prevSrv: any) => prevSrv ? { 
        ...prevSrv, 
        status: "Cancelled" as const,
        description: `${prevSrv.description} | Refusal Feedback: ${refusalRemarks.trim()}` 
      } : null);
      return updated;
    });
    toast.success("Refusal feedback logged, service call closed.");
    setIsLoggingRefusal(false);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, typeFilter, scheduleFilter, customDate, serviceTab]);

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
    // Tab counts
    unassignedCount: services.filter(s => s.technician === "Unassigned" || s.status === "Pending").length,
    assignedCount: services.filter(s => s.technician !== "Unassigned" && s.status !== "Cancelled" && s.status !== "Pending").length,
    cancelledCount: services.filter(s => s.status === "Cancelled").length,
    nextDayCancelledCount: services.filter(s => s.status === "Cancelled" && getDateLabel(s.scheduledDate) === "Tomorrow").length,
  }), [services]);

  const filtered = services.filter((s) => {
    // 1. Service List Tabs Filter
    if (serviceTab === "unassigned") {
      if (s.technician !== "Unassigned" && s.status !== "Pending") return false;
    } else if (serviceTab === "assigned") {
      if (s.technician === "Unassigned" || s.status === "Cancelled" || s.status === "Pending") return false;
    } else if (serviceTab === "cancelled") {
      if (s.status !== "Cancelled") return false;
    } else if (serviceTab === "next_day_cancelled") {
      if (s.status !== "Cancelled" || getDateLabel(s.scheduledDate) !== "Tomorrow") return false;
    }

    // 2. Query and other dropdown filters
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

  return (
    <AppShell 
      title="Service List"
      actions={
        <Button
          size="sm"
          className="h-9 gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-sm"
          onClick={() => router.navigate({ to: "/services/new" })}
        >
          <CalendarClock className="h-4 w-4" /> Schedule New Service
        </Button>
      }
    >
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
      {/* Service List Navigation Tabs */}
      <div className="mt-4">
        <Tabs value={serviceTab} onValueChange={(val) => setServiceTab(val as any)}>
          <TabsList className="w-full sm:w-auto justify-start sm:justify-center overflow-x-auto sm:overflow-x-visible flex-nowrap sm:flex-wrap scrollbar-none bg-transparent sm:bg-muted border-b sm:border-0 border-border/60 h-auto sm:h-9 p-0 sm:p-1 shrink-0 gap-1.5 sm:gap-0">
            <TabsTrigger value="all" className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0">
              All ({counts.total})
            </TabsTrigger>
            <TabsTrigger value="unassigned" className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0">
              Unassigned ({counts.unassignedCount})
            </TabsTrigger>
            <TabsTrigger value="assigned" className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0">
              Assigned ({counts.assignedCount})
            </TabsTrigger>
            <TabsTrigger value="cancelled" className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0">
              Cancelled ({counts.cancelledCount})
            </TabsTrigger>
            <TabsTrigger value="next_day_cancelled" className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0">
              Next-Day Cancelled ({counts.nextDayCancelledCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Search + Filters + View Toggle */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search service ID, customer, product or technician…" className="h-10 rounded-full border-border/70 pl-9" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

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

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={3}
          onReset={() => {
            setStatusFilter("all");
            setTypeFilter("all");
            setScheduleFilter("all");
            setCustomDate("");
          }}
          customDateRange={
            scheduleFilter === "Custom Date" && (
              <div className="flex-1 min-w-[140px]">
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Custom Date</label>
                <Input type="date" value={customDate} onChange={(e) => setCustomDate(e.target.value)} className="h-9 w-full bg-background text-xs" />
              </div>
            )
          }
        >
          <FilterField label="Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending ({counts.pending})</SelectItem>
                <SelectItem value="scheduled">Scheduled ({counts.scheduled})</SelectItem>
                <SelectItem value="inprogress">In Progress ({counts.inProgress})</SelectItem>
                <SelectItem value="completed">Completed ({counts.completed})</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Service Type">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs"><SelectValue placeholder="Service Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="amc">AMC ({counts.amc})</SelectItem>
                <SelectItem value="paid">Paid ({counts.paid})</SelectItem>
                <SelectItem value="warranty">Warranty ({counts.warranty})</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Schedule Period">
            <Select value={scheduleFilter} onValueChange={setScheduleFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs"><SelectValue placeholder="Schedule" /></SelectTrigger>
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
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* ── LIST VIEW ── */}
      {viewMode === "list" && (
        <Card className="mt-4 overflow-hidden border border-border/70 rounded-xl bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground font-medium tracking-wide">
                  <th className="px-4 py-3 font-medium">Sl. No.</th>
                  <th className="px-4 py-3 font-medium">Service ID</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Service Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Scheduled Date</th>
                  <th className="px-4 py-3 font-medium">Technician</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedServices.map((s) => {
                  const dateLabel = getDateLabel(s.scheduledDate);
                  const isPending = s.status === "Pending";
                  return (
                    <tr key={s.id} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{s.sl}</td>
                      <td className="px-4 py-3"><IdCell id={s.id} /></td>
                      <td className="px-4 py-3">
                        <EntityCell title={s.customer} subtitle={s.phone} />
                      </td>
                      <td className="px-4 py-3">
                        <EntityCell title={s.product} subtitle={s.area} />
                      </td>
                      <td className="px-4 py-3"><StatusBadge tone={serviceTypeTone[s.serviceType]}>{s.serviceType}</StatusBadge></td>
                      <td className="px-4 py-3"><StatusBadge tone={statusTone[s.status]}>{s.status}</StatusBadge></td>
                      <td className="px-4 py-3"><StatusBadge tone={priorityTone[s.priority]}>{s.priority}</StatusBadge></td>
                      <td className="px-4 py-3 text-xs">
                        <div className="tabular-nums font-medium text-slate-800 dark:text-slate-200">{new Date(s.scheduledDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</div>
                        <div className={cn("text-[11px] font-medium mt-0.5", (dateLabel === "Today" || dateLabel === "Overdue") ? "text-destructive" : dateLabel === "Tomorrow" ? "text-warning-foreground" : "text-muted-foreground")}>{dateLabel}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                            Unassigned
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground text-[10px] font-bold">
                              {s.technician.split(" ").map(n => n[0]).join("")}
                            </div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{s.technician}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionCell onView={() => openPopup(s)} />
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

                  {/* Operations (Reschedule, Change Tech, Cancel) */}
                  {selectedService.status !== "Completed" && selectedService.status !== "Cancelled" && (
                    <div className="space-y-3 border-t pt-3 mt-1">
                      {/* Trigger Buttons Row */}
                      {!isRescheduling && !isChangingTech && !isCancelling && !isLoggingRefusal && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-3 gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                              onClick={() => {
                                setIsRescheduling(true);
                                setTempScheduleVal(selectedService.scheduledDate);
                              }}
                            >
                              Reschedule
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                              onClick={() => {
                                setIsChangingTech(true);
                                setTempTechVal(selectedService.technician !== "Unassigned" ? selectedService.technician : "");
                              }}
                            >
                              Change Tech
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold border-destructive text-destructive hover:bg-destructive/10 cursor-pointer"
                              onClick={() => setIsCancelling(true)}
                            >
                              Cancel Call
                            </Button>
                          </div>
                          
                          {selectedService.status === "Pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full h-8 text-xs font-bold border-amber-600 text-amber-700 hover:bg-amber-50 cursor-pointer"
                              onClick={() => setIsLoggingRefusal(true)}
                            >
                              Log Customer Refusal / Already Serviced
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Rescheduling Form */}
                      {isRescheduling && (
                        <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Reschedule Date</div>
                          <div className="flex gap-2">
                            <input
                              type="date"
                              value={tempScheduleVal}
                              onChange={(e) => setTempScheduleVal(e.target.value)}
                              className="flex-1 rounded border border-border/70 bg-background px-2.5 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <Button
                              size="sm"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleSaveReschedule}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={() => setIsRescheduling(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Changing Tech Form */}
                      {isChangingTech && (
                        <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Assign / Reassign Technician</div>
                          <div className="flex gap-2">
                            <select
                              value={tempTechVal}
                              onChange={(e) => setTempTechVal(e.target.value)}
                              className="flex-1 rounded border border-border/70 bg-background px-2 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                            >
                              <option value="">— Unassign —</option>
                              {fieldAgentOptions.map((agent) => (
                                <option key={agent.id} value={agent.name}>
                                  {agent.name} {agent.code ? `(${agent.code})` : ""}
                                </option>
                              ))}
                            </select>
                            <Button
                              size="sm"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleSaveTechChange}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={() => setIsChangingTech(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Cancelling Confirmation Form */}
                      {isCancelling && (
                        <div className="space-y-2 p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                          <div className="text-xs font-bold text-destructive">Cancel Service Request?</div>
                          <div className="text-[11px] text-muted-foreground">Are you sure you want to cancel this service request? This action is permanent.</div>
                          <div className="flex gap-2 mt-1">
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleConfirmCancellation}
                            >
                              Confirm Cancellation
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer border-border"
                              onClick={() => setIsCancelling(false)}
                            >
                              Keep Active
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Logging Refusal Form */}
                      {isLoggingRefusal && (
                        <div className="space-y-2 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5">
                          <div className="text-xs font-bold text-amber-700">Log Customer Refusal / Feedback</div>
                          <div className="text-[11px] text-muted-foreground">
                            If the customer states they have already taken service externally or refuse, log their feedback below to cancel the service.
                          </div>
                          <Textarea
                            placeholder="Enter customer feedback (e.g. already got serviced externally)..."
                            value={refusalRemarks}
                            onChange={(e) => setRefusalRemarks(e.target.value)}
                            rows={3}
                            className="bg-background text-xs border border-border/70 animate-in fade-in duration-150"
                          />
                          <div className="flex gap-2 mt-1">
                            <Button
                              size="sm"
                              className="h-8 text-xs font-bold cursor-pointer bg-amber-600 text-white hover:bg-amber-700"
                              onClick={handleSaveRefusal}
                            >
                              Submit Refusal
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer border-border"
                              onClick={() => setIsLoggingRefusal(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Status-based Actions */}
                  <div className="space-y-2 pt-1">
                  {/* Pending — Schedule for Service -> Full Page Navigation */}
                  {selectedService.status === "Pending" && (
                    <Button
                      size="sm"
                      className="w-full h-9 gap-1.5 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
                      onClick={() => {
                        setIsPopupOpen(false);
                        router.navigate({ to: "/services/new" });
                      }}
                    >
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
    </AppShell>
  );
}
