import { createFileRoute, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { useState, useMemo } from "react";
import {
  MapPin,
  Phone,
  CalendarClock,
  Bell,
  Search,
  Filter,
  Users,
  Building2,
  ShieldCheck,
  Crown,
  Wrench,
  RefreshCcw,
  CalendarDays,
  ChevronRight,
  X,
  ExternalLink,
  UserRound,
} from "lucide-react";

export const Route = createFileRoute("/route-planning")({
  head: () => ({
    meta: [
      { title: "Route & Planning — Service360" },
      {
        name: "description",
        content: "Interactive customer location map with AMC, warranty, and service filters.",
      },
      { property: "og:title", content: "Route & Planning — Service360" },
      { property: "og:description", content: "Customer location intelligence & service dispatch." },
    ],
  }),
  component: RoutePlanningPage,
});

/* ─────────────────── Customer Mock Data with Coordinates ─────────────────── */
interface MapCustomer {
  id: string;
  name: string;
  contact: string;
  phone: string;
  area: string;
  zone: string;
  city: string;
  type: string;
  industry: string;
  tier: "Diamond" | "Gold" | "Silver" | "Bronze";
  amc: "Active" | "Expiring" | "Expired" | "None";
  warranty: "Active" | "Expiring" | "Expired" | "None";
  serviceStatus: "Service Due" | "Upcoming Service" | "Next Week" | "Completed" | "Overdue";
  nextServiceDate: string;
  lastServiceDate: string;
  value: number;
  // Map coordinates (percentage positions on the SVG map)
  x: number;
  y: number;
}

const mapCustomers: MapCustomer[] = [
  { id: "CUS-1001", name: "Acme Manufacturing", contact: "Rajesh Gupta", phone: "+91 98450 12345", area: "Peenya", zone: "North", city: "Bengaluru", type: "Corporate", industry: "HVAC", tier: "Diamond", amc: "Active", warranty: "Active", serviceStatus: "Upcoming Service", nextServiceDate: "2026-08-03", lastServiceDate: "2026-07-15", value: 484000, x: 28, y: 22 },
  { id: "CUS-1002", name: "Green Valley Apartments", contact: "Sunita Reddy", phone: "+91 98765 43210", area: "Whitefield", zone: "East", city: "Bengaluru", type: "Housing", industry: "Water Purifier", tier: "Gold", amc: "Expiring", warranty: "Active", serviceStatus: "Service Due", nextServiceDate: "2026-07-31", lastServiceDate: "2026-07-10", value: 128500, x: 78, y: 35 },
  { id: "CUS-1003", name: "Sunrise Hospital", contact: "Dr. Anand Kumar", phone: "+91 99887 65432", area: "Marathahalli", zone: "East", city: "Bengaluru", type: "Healthcare", industry: "Medical Equipment", tier: "Diamond", amc: "Active", warranty: "Active", serviceStatus: "Next Week", nextServiceDate: "2026-08-05", lastServiceDate: "2026-07-20", value: 1240000, x: 72, y: 45 },
  { id: "CUS-1004", name: "Blue Star Hotels", contact: "Meera Krishnan", phone: "+91 90080 11223", area: "Indiranagar", zone: "East", city: "Bengaluru", type: "Hospitality", industry: "HVAC", tier: "Gold", amc: "Active", warranty: "Expiring", serviceStatus: "Completed", nextServiceDate: "2026-08-15", lastServiceDate: "2026-07-28", value: 762000, x: 62, y: 50 },
  { id: "CUS-1005", name: "Metro Residency", contact: "Kiran Patil", phone: "+91 98450 99876", area: "Koramangala", zone: "South", city: "Bengaluru", type: "Residential", industry: "Solar", tier: "Silver", amc: "Expired", warranty: "Expired", serviceStatus: "Service Due", nextServiceDate: "2026-07-30", lastServiceDate: "2026-06-15", value: 96500, x: 52, y: 65 },
  { id: "CUS-1006", name: "Prakash Industries", contact: "Vikram Mehta", phone: "+91 98765 11122", area: "Rajajinagar", zone: "West", city: "Bengaluru", type: "Industrial", industry: "Industrial Equipment", tier: "Diamond", amc: "Active", warranty: "Active", serviceStatus: "Upcoming Service", nextServiceDate: "2026-08-02", lastServiceDate: "2026-07-18", value: 2145000, x: 22, y: 42 },
  { id: "CUS-1007", name: "Sai Baba Medical", contact: "Dr. Lakshmi", phone: "+91 90080 55443", area: "Jayanagar", zone: "South", city: "Bengaluru", type: "Healthcare", industry: "Medical Equipment", tier: "Gold", amc: "Expiring", warranty: "Active", serviceStatus: "Overdue", nextServiceDate: "2026-07-25", lastServiceDate: "2026-07-05", value: 356000, x: 42, y: 72 },
  { id: "CUS-1008", name: "Coastal Foods Ltd", contact: "Ramesh Naidu", phone: "+91 98450 77889", area: "Electronic City", zone: "South", city: "Bengaluru", type: "F&B", industry: "HVAC", tier: "Silver", amc: "Active", warranty: "None", serviceStatus: "Next Week", nextServiceDate: "2026-08-06", lastServiceDate: "2026-07-22", value: 892000, x: 55, y: 85 },
  { id: "CUS-1009", name: "TechPark Solutions", contact: "Arun Sharma", phone: "+91 98450 22334", area: "ITPL", zone: "East", city: "Bengaluru", type: "Corporate", industry: "HVAC", tier: "Diamond", amc: "Active", warranty: "Active", serviceStatus: "Completed", nextServiceDate: "2026-08-10", lastServiceDate: "2026-07-26", value: 1580000, x: 82, y: 28 },
  { id: "CUS-1010", name: "Royal Gardens Villa", contact: "Priya Das", phone: "+91 90080 33221", area: "Bannerghatta", zone: "South", city: "Bengaluru", type: "Residential", industry: "Solar", tier: "Bronze", amc: "None", warranty: "Active", serviceStatus: "Upcoming Service", nextServiceDate: "2026-08-04", lastServiceDate: "2026-07-12", value: 45000, x: 45, y: 90 },
  { id: "CUS-1011", name: "Hebbal Milk Dairy", contact: "Ganesh Rao", phone: "+91 98765 88776", area: "Hebbal", zone: "North", city: "Bengaluru", type: "F&B", industry: "Water Purifier", tier: "Silver", amc: "Expiring", warranty: "Expired", serviceStatus: "Service Due", nextServiceDate: "2026-07-29", lastServiceDate: "2026-07-01", value: 78000, x: 38, y: 15 },
  { id: "CUS-1012", name: "Malleshwaram Clinic", contact: "Dr. Suresh", phone: "+91 99887 11223", area: "Malleshwaram", zone: "West", city: "Bengaluru", type: "Healthcare", industry: "Medical Equipment", tier: "Gold", amc: "Active", warranty: "Active", serviceStatus: "Next Week", nextServiceDate: "2026-08-07", lastServiceDate: "2026-07-24", value: 520000, x: 30, y: 38 },
  { id: "CUS-1013", name: "KR Puram Warehouse", contact: "Naveen Kumar", phone: "+91 98450 44556", area: "KR Puram", zone: "East", city: "Bengaluru", type: "Industrial", industry: "Industrial Equipment", tier: "Bronze", amc: "Expired", warranty: "None", serviceStatus: "Overdue", nextServiceDate: "2026-07-20", lastServiceDate: "2026-06-10", value: 124000, x: 85, y: 42 },
  { id: "CUS-1014", name: "JP Nagar Complex", contact: "Shanthi Bai", phone: "+91 90080 99887", area: "JP Nagar", zone: "South", city: "Bengaluru", type: "Residential", industry: "Solar", tier: "Silver", amc: "Active", warranty: "Expiring", serviceStatus: "Upcoming Service", nextServiceDate: "2026-08-01", lastServiceDate: "2026-07-16", value: 186000, x: 40, y: 78 },
  { id: "CUS-1015", name: "Yeshwanthpur Mill", contact: "Deepak Jain", phone: "+91 98765 55667", area: "Yeshwanthpur", zone: "North", city: "Bengaluru", type: "Industrial", industry: "HVAC", tier: "Gold", amc: "Active", warranty: "Active", serviceStatus: "Completed", nextServiceDate: "2026-08-12", lastServiceDate: "2026-07-27", value: 680000, x: 25, y: 28 },
];

/* ─────────────────── Pin Color helpers ─────────────────── */
const tierColors: Record<string, string> = {
  Diamond: "#6366f1",
  Gold: "#f59e0b",
  Silver: "#94a3b8",
  Bronze: "#d97706",
};

const serviceStatusColors: Record<string, string> = {
  "Service Due": "#ef4444",
  "Overdue": "#dc2626",
  "Upcoming Service": "#3b82f6",
  "Next Week": "#8b5cf6",
  "Completed": "#22c55e",
};

const amcBadgeClass: Record<string, string> = {
  Active: "bg-success/15 text-success border-success/30",
  Expiring: "bg-warning/20 text-warning-foreground border-warning/30",
  Expired: "bg-destructive/15 text-destructive border-destructive/30",
  None: "bg-muted text-muted-foreground border-border",
};

/* ─────────────────── Map road network SVG paths ─────────────────── */
const roadPaths = [
  // Major horizontal roads
  "M 5 20 Q 25 18, 50 20 T 95 22",
  "M 5 40 Q 30 38, 55 42 T 95 40",
  "M 5 60 Q 20 58, 45 62 T 95 58",
  "M 5 80 Q 35 78, 60 82 T 95 80",
  // Major vertical roads
  "M 20 5 Q 18 30, 22 55 T 20 95",
  "M 40 5 Q 42 25, 38 50 T 42 95",
  "M 60 5 Q 58 35, 62 60 T 58 95",
  "M 80 5 Q 82 20, 78 45 T 82 95",
  // Ring roads
  "M 30 15 Q 70 10, 85 30 Q 90 60, 70 85 Q 40 92, 15 70 Q 8 40, 30 15",
  // Diagonal connectors
  "M 15 15 Q 35 30, 55 55",
  "M 85 15 Q 65 35, 50 55",
  "M 15 85 Q 35 70, 50 55",
];

function RoutePlanningPage() {
  const router = useRouter();

  // Filters
  const [searchQ, setSearchQ] = useState("");
  const [customerTypeFilter, setCustomerTypeFilter] = useState("All");
  const [zoneFilter, setZoneFilter] = useState("All");
  const [areaFilter, setAreaFilter] = useState("All");
  const [serviceFilter, setServiceFilter] = useState("All");

  // Category toggle checkboxes
  const [showAMC, setShowAMC] = useState(true);
  const [showWarranty, setShowWarranty] = useState(true);
  const [showRenewal, setShowRenewal] = useState(true);
  const [showServiceDue, setShowServiceDue] = useState(true);

  // Tier toggles
  const [showDiamond, setShowDiamond] = useState(true);
  const [showGold, setShowGold] = useState(true);
  const [showSilver, setShowSilver] = useState(true);
  const [showBronze, setShowBronze] = useState(true);

  // Popup state
  const [selectedCustomer, setSelectedCustomer] = useState<MapCustomer | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // Hover state
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);

  // Computed unique areas & zones
  const zones = useMemo(() => [...new Set(mapCustomers.map(c => c.zone))], []);
  const areas = useMemo(() => {
    const filtered = zoneFilter === "All" ? mapCustomers : mapCustomers.filter(c => c.zone === zoneFilter);
    return [...new Set(filtered.map(c => c.area))];
  }, [zoneFilter]);

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    return mapCustomers.filter(c => {
      // Search filter
      if (searchQ && !c.name.toLowerCase().includes(searchQ.toLowerCase()) && !c.area.toLowerCase().includes(searchQ.toLowerCase()) && !c.contact.toLowerCase().includes(searchQ.toLowerCase())) return false;

      // Zone filter
      if (zoneFilter !== "All" && c.zone !== zoneFilter) return false;

      // Area filter
      if (areaFilter !== "All" && c.area !== areaFilter) return false;

      // Service status filter
      if (serviceFilter !== "All" && c.serviceStatus !== serviceFilter) return false;

      // Customer type filter
      if (customerTypeFilter === "AMC" && c.amc !== "Active" && c.amc !== "Expiring") return false;
      if (customerTypeFilter === "Warranty" && c.warranty !== "Active" && c.warranty !== "Expiring") return false;
      if (customerTypeFilter === "Normal" && (c.amc === "Active" || c.amc === "Expiring" || c.warranty === "Active" || c.warranty === "Expiring")) return false;

      // Category filters
      if (!showAMC && (c.amc === "Active" || c.amc === "Expiring")) return false;
      if (!showWarranty && (c.warranty === "Active" || c.warranty === "Expiring")) return false;
      if (!showRenewal && c.amc === "Expiring") return false;
      if (!showServiceDue && (c.serviceStatus === "Service Due" || c.serviceStatus === "Overdue")) return false;

      // Tier filters
      if (!showDiamond && c.tier === "Diamond") return false;
      if (!showGold && c.tier === "Gold") return false;
      if (!showSilver && c.tier === "Silver") return false;
      if (!showBronze && c.tier === "Bronze") return false;

      return true;
    });
  }, [searchQ, customerTypeFilter, zoneFilter, areaFilter, serviceFilter, showAMC, showWarranty, showRenewal, showServiceDue, showDiamond, showGold, showSilver, showBronze]);

  // Counts for sidebar
  const counts = useMemo(() => ({
    amcActive: mapCustomers.filter(c => c.amc === "Active").length,
    amcExpiring: mapCustomers.filter(c => c.amc === "Expiring").length,
    warrantyActive: mapCustomers.filter(c => c.warranty === "Active" || c.warranty === "Expiring").length,
    diamond: mapCustomers.filter(c => c.tier === "Diamond").length,
    gold: mapCustomers.filter(c => c.tier === "Gold").length,
    silver: mapCustomers.filter(c => c.tier === "Silver").length,
    bronze: mapCustomers.filter(c => c.tier === "Bronze").length,
    serviceDue: mapCustomers.filter(c => c.serviceStatus === "Service Due" || c.serviceStatus === "Overdue").length,
    upcomingService: mapCustomers.filter(c => c.serviceStatus === "Upcoming Service").length,
    nextWeek: mapCustomers.filter(c => c.serviceStatus === "Next Week").length,
    amcCustomers: mapCustomers.filter(c => c.amc === "Active" || c.amc === "Expiring").length,
    warrantyCustomers: mapCustomers.filter(c => c.warranty === "Active" || c.warranty === "Expiring").length,
    normalCustomers: mapCustomers.filter(c => c.amc !== "Active" && c.amc !== "Expiring" && c.warranty !== "Active" && c.warranty !== "Expiring").length,
  }), []);

  const handlePinClick = (customer: MapCustomer) => {
    setSelectedCustomer(customer);
    setIsPopupOpen(true);
  };

  const handleCall = (phone: string) => {
    toast.success(`Calling ${phone}...`);
  };

  const handleScheduleService = (customer: MapCustomer) => {
    toast.success(`Service scheduling initiated for ${customer.name}`);
    setIsPopupOpen(false);
  };

  const handleSendReminder = (customer: MapCustomer) => {
    toast.success(`Reminder sent to ${customer.contact} at ${customer.phone}`);
  };

  return (
    <AppShell
      title="Route & Planning"
      subtitle={`${filteredCustomers.length} customer locations displayed`}
      actions={
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search customer, area..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="h-8 w-52 pl-8 text-xs bg-background"
            />
          </div>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">

        {/* ── LEFT SIDEBAR FILTERS ── */}
        <div className="space-y-3">

          {/* Customer Type Filter */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                <UserRound className="h-3.5 w-3.5" />
                Customer Type
              </div>
              <Select value={customerTypeFilter} onValueChange={setCustomerTypeFilter}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Customers ({mapCustomers.length})</SelectItem>
                  <SelectItem value="AMC">AMC Customers ({counts.amcCustomers})</SelectItem>
                  <SelectItem value="Warranty">Warranty Customers ({counts.warrantyCustomers})</SelectItem>
                  <SelectItem value="Normal">Normal Customers ({counts.normalCustomers})</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Zone & Area Filters */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                <Filter className="h-3.5 w-3.5" />
                Zone & Area
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-foreground/60 uppercase">Zone</label>
                  <Select value={zoneFilter} onValueChange={(v) => { setZoneFilter(v); setAreaFilter("All"); }}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Zones</SelectItem>
                      {zones.map(z => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-foreground/60 uppercase">Area</label>
                  <Select value={areaFilter} onValueChange={setAreaFilter}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Areas</SelectItem>
                      {areas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Service Status Filter */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" />
                Service Schedule
              </div>
              <Select value={serviceFilter} onValueChange={setServiceFilter}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Statuses</SelectItem>
                  <SelectItem value="Service Due">Service Due ({counts.serviceDue})</SelectItem>
                  <SelectItem value="Upcoming Service">Upcoming Service ({counts.upcomingService})</SelectItem>
                  <SelectItem value="Next Week">Next Week ({counts.nextWeek})</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Category Filters */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" />
                Categories
              </div>
              <FilterCheckbox label="AMC Customers" count={counts.amcActive} checked={showAMC} onChange={setShowAMC} color="#22c55e" />
              <FilterCheckbox label="Renewal Due" count={counts.amcExpiring} checked={showRenewal} onChange={setShowRenewal} color="#f59e0b" />
              <FilterCheckbox label="Warranty Active" count={counts.warrantyActive} checked={showWarranty} onChange={setShowWarranty} color="#3b82f6" />
              <FilterCheckbox label="Service Due / Overdue" count={counts.serviceDue} checked={showServiceDue} onChange={setShowServiceDue} color="#ef4444" />
            </CardContent>
          </Card>

          {/* Tier Filters */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                <Crown className="h-3.5 w-3.5" />
                Customer Tier
              </div>
              <FilterCheckbox label="Diamond" count={counts.diamond} checked={showDiamond} onChange={setShowDiamond} color="#6366f1" />
              <FilterCheckbox label="Gold" count={counts.gold} checked={showGold} onChange={setShowGold} color="#f59e0b" />
              <FilterCheckbox label="Silver" count={counts.silver} checked={showSilver} onChange={setShowSilver} color="#94a3b8" />
              <FilterCheckbox label="Bronze" count={counts.bronze} checked={showBronze} onChange={setShowBronze} color="#d97706" />
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-muted-foreground">Overview</div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <MiniStat label="Displayed" value={String(filteredCustomers.length)} color="primary" />
                <MiniStat label="Total" value={String(mapCustomers.length)} color="muted-foreground" />
                <MiniStat label="Due Now" value={String(counts.serviceDue)} color="destructive" />
                <MiniStat label="Next Week" value={String(counts.nextWeek)} color="info" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── MAP SECTION ── */}
        <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden bg-card">
          <div className="relative w-full" style={{ paddingBottom: "65%" }}>
            {/* Map Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#e8f4f8] via-[#f0f4e8] to-[#e8e4f0] dark:from-[#1a1f2e] dark:via-[#1e2a1f] dark:to-[#251e2e]">
              {/* Grid overlay */}
              <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:30px_30px]" />

              {/* Water bodies / Park areas */}
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                {/* Parks / green patches */}
                <ellipse cx="50" cy="50" rx="6" ry="5" fill="#a7d48c" fillOpacity="0.25" />
                <ellipse cx="18" cy="70" rx="5" ry="4" fill="#a7d48c" fillOpacity="0.2" />
                <ellipse cx="75" cy="15" rx="4" ry="3" fill="#a7d48c" fillOpacity="0.2" />

                {/* Lake */}
                <ellipse cx="68" cy="70" rx="8" ry="5" fill="#93c5fd" fillOpacity="0.3" />
                <text x="68" y="71" textAnchor="middle" fontSize="2" fill="#60a5fa" fillOpacity="0.5" fontWeight="bold">Bellandur Lake</text>

                {/* Road network */}
                {roadPaths.map((d, i) => (
                  <path key={i} d={d} stroke="var(--border)" strokeWidth="0.4" fill="none" strokeOpacity="0.5" />
                ))}

                {/* Zone labels */}
                <text x="25" y="12" textAnchor="middle" fontSize="2.5" fill="var(--muted-foreground)" fillOpacity="0.4" fontWeight="800" letterSpacing="0.2">NORTH ZONE</text>
                <text x="80" y="38" textAnchor="middle" fontSize="2.5" fill="var(--muted-foreground)" fillOpacity="0.4" fontWeight="800" letterSpacing="0.2">EAST ZONE</text>
                <text x="20" y="55" textAnchor="middle" fontSize="2.5" fill="var(--muted-foreground)" fillOpacity="0.4" fontWeight="800" letterSpacing="0.2">WEST ZONE</text>
                <text x="48" y="92" textAnchor="middle" fontSize="2.5" fill="var(--muted-foreground)" fillOpacity="0.4" fontWeight="800" letterSpacing="0.2">SOUTH ZONE</text>
              </svg>

              {/* Customer Location Pins */}
              {filteredCustomers.map((c) => {
                const isHovered = hoveredPin === c.id;
                const pinColor = tierColors[c.tier];
                const statusColor = serviceStatusColors[c.serviceStatus];
                const isUrgent = c.serviceStatus === "Service Due" || c.serviceStatus === "Overdue";

                return (
                  <div
                    key={c.id}
                    className="absolute cursor-pointer group"
                    style={{
                      left: `${c.x}%`,
                      top: `${c.y}%`,
                      transform: "translate(-50%, -100%)",
                      zIndex: isHovered ? 50 : 10,
                    }}
                    onClick={() => handlePinClick(c)}
                    onMouseEnter={() => setHoveredPin(c.id)}
                    onMouseLeave={() => setHoveredPin(null)}
                  >
                    {/* Pulse ring for urgent */}
                    {isUrgent && (
                      <div
                        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full animate-ping"
                        style={{ backgroundColor: statusColor, opacity: 0.3 }}
                      />
                    )}

                    {/* Pin */}
                    <div
                      className="relative flex flex-col items-center transition-transform duration-200"
                      style={{ transform: isHovered ? "scale(1.3)" : "scale(1)" }}
                    >
                      <svg width="28" height="36" viewBox="0 0 28 36" fill="none">
                        <path
                          d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z"
                          fill={pinColor}
                          stroke="white"
                          strokeWidth="1.5"
                        />
                        <circle cx="14" cy="13" r="5" fill="white" fillOpacity="0.9" />
                        {/* Tier icon text */}
                        <text x="14" y="16" textAnchor="middle" fontSize="7" fill={pinColor} fontWeight="bold">
                          {c.tier[0]}
                        </text>
                      </svg>

                      {/* Status dot */}
                      <div
                        className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white shadow-sm"
                        style={{ backgroundColor: statusColor }}
                      />
                    </div>

                    {/* Hover tooltip */}
                    {isHovered && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 min-w-[160px] rounded-lg border bg-card/95 px-3 py-2 backdrop-blur shadow-xl text-left pointer-events-none z-50">
                        <div className="text-[11px] font-bold text-foreground truncate">{c.name}</div>
                        <div className="text-[10px] text-muted-foreground font-medium">{c.area} • {c.zone}</div>
                        <div className="flex items-center gap-1 mt-1">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColor }} />
                          <span className="text-[9px] font-bold" style={{ color: statusColor }}>{c.serviceStatus}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Map legend */}
              <div className="absolute bottom-3 left-3 rounded-lg border bg-card/90 px-3 py-2.5 backdrop-blur shadow-md space-y-1.5">
                <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">Map Legend</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {Object.entries(tierColors).map(([tier, color]) => (
                    <div key={tier} className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full border border-white shadow-sm" style={{ backgroundColor: color }} />
                      <span className="text-[9px] font-semibold text-foreground/70">{tier}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {Object.entries(serviceStatusColors).map(([status, color]) => (
                    <div key={status} className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-[9px] font-medium text-foreground/60">{status}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stats overlay */}
              <div className="absolute top-3 right-3 rounded-lg border bg-card/90 px-3 py-2 backdrop-blur shadow-md">
                <div className="text-[10px] text-muted-foreground font-medium">Bengaluru Metro</div>
                <div className="text-sm font-black text-foreground">{filteredCustomers.length} Locations</div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* ── CUSTOMER DETAIL POPUP ── */}
      <Dialog open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border/70">
          {selectedCustomer && (
            <>
              {/* Header */}
              <div
                className="px-5 pt-5 pb-4"
                style={{ borderBottom: `3px solid ${tierColors[selectedCustomer.tier]}` }}
              >
                <DialogHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <DialogTitle className="text-base font-bold text-foreground leading-snug">
                        {selectedCustomer.name}
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {selectedCustomer.area}, {selectedCustomer.zone} Zone • {selectedCustomer.city}
                      </DialogDescription>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold border"
                      style={{ color: tierColors[selectedCustomer.tier], borderColor: tierColors[selectedCustomer.tier] }}
                    >
                      <Crown className="h-3 w-3 mr-0.5" />
                      {selectedCustomer.tier}
                    </Badge>
                  </div>
                </DialogHeader>
              </div>

              {/* Body */}
              <div className="px-5 py-4 space-y-4">
                {/* Contact row */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-foreground">{selectedCustomer.contact}</div>
                    <div className="text-[11px] text-muted-foreground">{selectedCustomer.phone}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1 text-xs font-bold text-green-600 border-green-200 hover:bg-green-50 cursor-pointer"
                    onClick={() => handleCall(selectedCustomer.phone)}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </Button>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <InfoItem label="Type" value={selectedCustomer.type} />
                  <InfoItem label="Industry" value={selectedCustomer.industry} />
                  <InfoItem label="Customer Value" value={`₹${(selectedCustomer.value / 1000).toFixed(0)}K`} />
                  <InfoItem label="Customer ID" value={selectedCustomer.id} />
                </div>

                {/* AMC & Warranty Status */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-border/60 p-2.5">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">AMC Status</div>
                    <Badge variant="outline" className={`mt-1 text-[10px] font-bold ${amcBadgeClass[selectedCustomer.amc]}`}>
                      {selectedCustomer.amc}
                    </Badge>
                  </div>
                  <div className="rounded-lg border border-border/60 p-2.5">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Warranty</div>
                    <Badge variant="outline" className={`mt-1 text-[10px] font-bold ${amcBadgeClass[selectedCustomer.warranty]}`}>
                      {selectedCustomer.warranty}
                    </Badge>
                  </div>
                </div>

                {/* Service Status */}
                <div className="rounded-lg border border-border/60 p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Service Status</div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: serviceStatusColors[selectedCustomer.serviceStatus] }} />
                        <span className="text-xs font-bold" style={{ color: serviceStatusColors[selectedCustomer.serviceStatus] }}>
                          {selectedCustomer.serviceStatus}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-muted-foreground">Next Service</div>
                      <div className="text-xs font-bold text-foreground">
                        {new Date(selectedCustomer.nextServiceDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Open Customer Profile */}
                <Button
                  size="sm"
                  className="w-full h-9 gap-1.5 text-xs font-bold bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm"
                  onClick={() => {
                    setIsPopupOpen(false);
                    router.navigate({ to: `/customers/${selectedCustomer.id}` });
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Customer Profile
                </Button>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    className="flex-1 h-9 gap-1 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
                    onClick={() => handleScheduleService(selectedCustomer)}
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Schedule Service
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 h-9 gap-1 text-xs font-bold border-border/70 cursor-pointer"
                    onClick={() => handleSendReminder(selectedCustomer)}
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Send Reminder
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

/* ─────────────────── Helper Components ─────────────────── */
function FilterCheckbox({
  label,
  count,
  checked,
  onChange,
  color,
}: {
  label: string;
  count: number;
  checked: boolean;
  onChange: (v: boolean) => void;
  color: string;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 rounded border-border cursor-pointer"
        style={{ accentColor: color }}
      />
      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span className="text-xs font-medium text-foreground/80 group-hover:text-foreground flex-1">{label}</span>
      <span className="text-[10px] font-bold text-muted-foreground bg-muted/60 rounded px-1.5 py-0.5">{count}</span>
    </label>
  );
}

function MiniStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border border-border/50 p-2">
      <div className={`text-sm font-black text-${color}`}>{value}</div>
      <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">{label}</div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="text-xs font-semibold text-foreground mt-0.5">{value}</div>
    </div>
  );
}
