import { Link, useSearch, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { AddDrawer, Field, StatusBadge, StatCard, DataTable, type StatusTone, type Column } from "@/components/data-primitives";
import { FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Users,
  CheckCircle2,
  Star,
  MapPin,
  PhoneCall,
  Wrench,
  Search,
  List,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Plus,
  FileText,
  FileUp,
  ShieldCheck,
  UserCheck,
  Pencil,
  Clock,
  ArrowLeft,
  Calendar,
  Wallet,
  TrendingUp,
  CheckSquare,
  Activity,
  HandCoins,
  MapPinIcon,
  Play,
  CheckCircle,
  HelpCircle,
  FileCheck,
  MoreHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";



type UploadedDoc = {
  type: string;
  name: string;
  size: string;
};

// Cash collection payment details for Field Agents
type CashCollection = {
  id: string;
  customer: string;
  purpose: string;
  amount: number;
  status: "Submitted" | "Pending";
  date: string;
};

// Admin Tasks for Office/Support Staff
type AdminTask = {
  id: string;
  title: string;
  status: "Completed" | "In Progress" | "Pending";
};

// Sales Deals for Sales Manager
type SalesDeal = {
  id: string;
  client: string;
  value: number;
  date: string;
};

// Complete Service Jobs assigned/completed/cancelled by Field Agent
type FieldService = {
  id: string;
  customerName: string;
  phone: string;
  serviceType: string;
  status: "Completed" | "Assigned" | "Cancelled";
  date: string;
  location: string;
  billingAmount: number;
  
  // Detailing timeline parameters
  assignedAt?: string;
  startedAt?: string;
  reachedAt?: string;
  completedAt?: string;
  uploadedImageUrl?: string;
  sparesInstalled?: { part: string; cost: number }[];
  cashCollected?: number;
  submissionDate?: string;
};

type StaffRow = {
  id: string;
  name: string;
  designation: string;
  staffType?: "Field Agent" | "Office Staff";
  phone: string;
  email: string;
  skills: string[];
  status: "Available" | "Working" | "On Duty" | "Break" | "On Leave";
  rating: number;
  sla: number;
  jobs: number;
  zone: string;
  joinDate: string;
  documents: UploadedDoc[];
  emergencyPhone?: string;
  address?: string;
  
  // Custom designation specific states
  baseSalary: number;
  taRate?: number;
  daRate?: number;
  cashCollections?: CashCollection[];
  adminTasks?: AdminTask[];
  salesDeals?: SalesDeal[];
  fieldServices?: FieldService[];

  // Shift timings & working hours
  shiftStart?: string;
  shiftEnd?: string;
  workingHours?: number;
  weekOffs?: number;

  // Performance targets (Interactive input states)
  installationTarget?: number;
  amcTarget?: number;
  newLeadsTarget?: number;
  salesTarget?: number;

  // Custom leaves & payments ledger lists
  leaves?: { date: string; type: string; reason: string; status: string }[];
  payments?: { id: string; date: string; type: string; amount: number; mode: string; notes?: string }[];
};

const initialStaff: StaffRow[] = [
  { 
    id: "S-01", 
    name: "Arjun Reddy",   
    designation: "Field Service Agent", 
    phone: "+91 98450 11122", 
    email: "arjun@synergy.com", 
    skills: ["RO Systems", "HVAC L2"],       
    status: "Working", 
    rating: 4.8, 
    sla: 96, 
    jobs: 42, 
    zone: "Bengaluru South", 
    joinDate: "2024-01-15", 
    baseSalary: 25000,
    taRate: 150,
    daRate: 100,
    shiftStart: "08:30",
    shiftEnd: "17:30",
    workingHours: 9,
    weekOffs: 4,
    installationTarget: 30,
    amcTarget: 15,
    newLeadsTarget: 10,
    cashCollections: [
      { id: "COL-801", customer: "Acme Corporate Office", purpose: "RO Maintenance", amount: 4500, status: "Submitted", date: "2026-08-08" },
      { id: "COL-802", customer: "Green Valley Apartments", purpose: "Solar Installation", amount: 8200, status: "Pending", date: "2026-08-07" },
      { id: "COL-803", customer: "Sunrise Residency", purpose: "AC Ducting repair", amount: 2100, status: "Submitted", date: "2026-08-05" },
    ],
    fieldServices: [
      {
        id: "SVC-901",
        customerName: "Acme Corporate Office",
        phone: "+91 91200 44455",
        serviceType: "RO Maintenance Filter Clean",
        status: "Completed",
        date: "2026-08-08",
        location: "Koramangala Block 4, Bengaluru",
        billingAmount: 4500,
        assignedAt: "09:00 AM",
        startedAt: "09:15 AM",
        reachedAt: "09:35 AM",
        completedAt: "10:50 AM",
        uploadedImageUrl: "/uploaded_media_1786120447430.img",
        sparesInstalled: [
          { part: "Carbon Prefilter", cost: 1200 },
          { part: "Sediment Cartridge", cost: 850 }
        ],
        cashCollected: 4500,
        submissionDate: "2026-08-08 05:00 PM"
      },
      {
        id: "SVC-902",
        customerName: "Green Valley Apartments",
        phone: "+91 99000 88776",
        serviceType: "Solar Panel Inspection",
        status: "Completed",
        date: "2026-08-07",
        location: "HSR Layout Sector 2, Bengaluru",
        billingAmount: 8200,
        assignedAt: "11:00 AM",
        startedAt: "11:20 AM",
        reachedAt: "11:45 AM",
        completedAt: "01:30 PM",
        uploadedImageUrl: "/ro_filter_before_service_1786122459933.png",
        sparesInstalled: [
          { part: "Solar Inverter Fuse", cost: 450 }
        ],
        cashCollected: 8200
      },
      {
        id: "SVC-903",
        customerName: "Sunrise Residency",
        phone: "+91 98440 22334",
        serviceType: "AC Ducting repair",
        status: "Completed",
        date: "2026-08-05",
        location: "Whitefield, Bengaluru",
        billingAmount: 2100,
        assignedAt: "02:00 PM",
        startedAt: "02:15 PM",
        reachedAt: "02:50 PM",
        completedAt: "04:10 PM",
        uploadedImageUrl: "/media__1786123671735.png",
        sparesInstalled: [],
        cashCollected: 2100,
        submissionDate: "2026-08-05 06:15 PM"
      },
      {
        id: "SVC-904",
        customerName: "TechPark Plaza Office",
        phone: "+91 90030 99881",
        serviceType: "RO System Setup",
        status: "Assigned",
        date: "2026-08-08",
        location: "Electronic City Phase 1, Bengaluru",
        billingAmount: 12000,
        assignedAt: "03:00 PM"
      },
      {
        id: "SVC-905",
        customerName: "Kengeri Residents Welfare",
        phone: "+91 98880 77665",
        serviceType: "Water Purifier Repair",
        status: "Cancelled",
        date: "2026-08-06",
        location: "Kengeri, Bengaluru",
        billingAmount: 0,
        assignedAt: "10:00 AM"
      }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_arjun.pdf", size: "1.2 MB" }] 
  },
  { 
    id: "S-02", 
    name: "Sunil Kumar",   
    designation: "Field Service Agent", 
    phone: "+91 98450 33344", 
    email: "sunil@synergy.com", 
    skills: ["Solar", "Electrical"], 
    status: "Available", 
    rating: 4.6, 
    sla: 92, 
    jobs: 38, 
    zone: "Bengaluru North", 
    joinDate: "2024-02-10", 
    baseSalary: 23000,
    taRate: 150,
    daRate: 100,
    shiftStart: "08:30",
    shiftEnd: "17:30",
    workingHours: 9,
    weekOffs: 4,
    installationTarget: 25,
    amcTarget: 10,
    newLeadsTarget: 5,
    cashCollections: [
      { id: "COL-804", customer: "Royal Enclave", purpose: "Electrical Panel Fit", amount: 3500, status: "Submitted", date: "2026-08-08" },
      { id: "COL-805", customer: "Karan's Villa", purpose: "Solar Battery setup", amount: 5000, status: "Pending", date: "2026-08-06" }
    ],
    fieldServices: [
      {
        id: "SVC-906",
        customerName: "Royal Enclave",
        phone: "+91 97770 12345",
        serviceType: "Electrical Panel Fix",
        status: "Completed",
        date: "2026-08-08",
        location: "Hebbal, Bengaluru",
        billingAmount: 3500,
        assignedAt: "09:30 AM",
        startedAt: "09:50 AM",
        reachedAt: "10:15 AM",
        completedAt: "11:45 AM",
        uploadedImageUrl: "/media__1786125075908.png",
        sparesInstalled: [{ part: "25A MCB Switch", cost: 350 }],
        cashCollected: 3500,
        submissionDate: "2026-08-08 04:30 PM"
      }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_sunil.pdf", size: "1.1 MB" }] 
  },
  { 
    id: "S-03", 
    name: "Fatima Sheikh", 
    designation: "Sales Manager",       
    phone: "+91 90080 55677", 
    email: "fatima@synergy.com", 
    skills: ["Sales & Marketing"],  
    status: "On Duty", 
    rating: 4.9, 
    sla: 100, 
    jobs: 35, 
    zone: "Hyderabad", 
    joinDate: "2023-11-01", 
    baseSalary: 40000,
    shiftStart: "09:00",
    shiftEnd: "18:00",
    workingHours: 9,
    weekOffs: 6,
    salesTarget: 500000,
    salesDeals: [
      { id: "DL-201", client: "Apollo Pharmacy AMC", value: 150000, date: "2026-08-06" },
      { id: "DL-202", client: "Aura Diagnostics Solar", value: 200000, date: "2026-08-03" },
      { id: "DL-203", client: "Ritz Premium CCTV Installation", value: 70000, date: "2027-07-28" }
    ],
    documents: [{ type: "PAN Card", name: "pan_fatima.pdf", size: "850 KB" }] 
  },
  { 
    id: "S-04", 
    name: "Rohit Verma",   
    designation: "Office Staff",        
    phone: "+91 98765 22233", 
    email: "rohit@synergy.com", 
    skills: ["Administration"], 
    status: "Break", 
    rating: 4.4, 
    sla: 88, 
    jobs: 31, 
    zone: "Chennai", 
    joinDate: "2024-03-01", 
    baseSalary: 22000,
    shiftStart: "09:00",
    shiftEnd: "18:00",
    workingHours: 9,
    weekOffs: 4,
    adminTasks: [
      { id: "TSK-01", title: "Spare Parts Inventory Audit", status: "Completed" },
      { id: "TSK-02", title: "Monthly Expense Invoices Filing", status: "In Progress" },
      { id: "TSK-03", title: "Support Ticket Escalations", status: "Completed" },
      { id: "TSK-04", title: "Office Supplies Purchase Roster", status: "Pending" }
    ],
    documents: [] 
  },
  { 
    id: "S-05", 
    name: "Deepa Iyer",    
    designation: "Field Service Agent", 
    phone: "+91 90080 88899", 
    email: "deepa@synergy.com", 
    skills: ["RO Systems"],       
    status: "Available", 
    rating: 4.7, 
    sla: 94, 
    jobs: 28, 
    zone: "Kochi", 
    joinDate: "2024-01-20", 
    baseSalary: 24000,
    taRate: 150,
    daRate: 100,
    shiftStart: "08:30",
    shiftEnd: "17:30",
    workingHours: 9,
    weekOffs: 4,
    installationTarget: 20,
    amcTarget: 12,
    newLeadsTarget: 8,
    cashCollections: [
      { id: "COL-806", customer: "Lulu Mall Center", purpose: "Water Filter Replacement", amount: 6200, status: "Submitted", date: "2026-08-07" }
    ],
    fieldServices: [
      {
        id: "SVC-907",
        customerName: "Lulu Mall Center",
        phone: "+91 98980 99001",
        serviceType: "Water Filter Replace",
        status: "Completed",
        date: "2026-08-07",
        location: "Kochi Marine Drive, Kochi",
        billingAmount: 6200,
        assignedAt: "10:00 AM",
        startedAt: "10:20 AM",
        reachedAt: "10:45 AM",
        completedAt: "12:15 PM",
        uploadedImageUrl: "/modern_gst_invoice_preview_1786186027617.png",
        sparesInstalled: [{ part: "RO Membrane L3", cost: 2500 }],
        cashCollected: 6200,
        submissionDate: "2026-08-07 05:40 PM"
      }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_deepa.pdf", size: "1.4 MB" }] 
  },
  { 
    id: "S-06", 
    name: "Karan Malhotra",
    designation: "Office Staff",        
    phone: "+91 98765 66655", 
    email: "karan@synergy.com", 
    skills: ["Administration", "Logistics"],
    status: "On Leave", 
    rating: 4.5, 
    sla: 90, 
    jobs: 25, 
    zone: "Pune", 
    joinDate: "2023-09-15", 
    baseSalary: 22000,
    shiftStart: "09:00",
    shiftEnd: "18:00",
    workingHours: 9,
    weekOffs: 4,
    adminTasks: [
      { id: "TSK-05", title: "Field Agent Travel Allowance Logs Reconciliation", status: "Completed" },
      { id: "TSK-06", title: "Customer AMC Reminders Outbound Queue", status: "In Progress" }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_karan.pdf", size: "1.2 MB" }] 
  },
];

const statusToneMap: Record<StaffRow["status"], StatusTone> = {
  "Working": "info",
  "On Duty": "info",
  "Available": "success",
  "Break": "warning",
  "On Leave": "destructive",
};

const designations = [
  "Field Service Agent",
  "Sales Manager",
  "Office Staff",
  "Office Boy",
  "Support Specialist"
] as const;

const getDesignationBadgeClass = (designation: StaffRow["designation"]) => {
  switch (designation) {
    case "Field Service Agent":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Sales Manager":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "Office Staff":
      return "bg-slate-50 text-slate-700 border-slate-200";
    case "Office Boy":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Support Specialist":
      return "bg-teal-50 text-teal-700 border-teal-200";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200";
  }
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return "-";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch (e) {
    return dateStr;
  }
};

export function StaffListPage() {
  const [view, setView] = useState<"table" | "grid">("table");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [designationFilter, setDesignationFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [staffCategoryFilter, setStaffCategoryFilter] = useState<"all" | "field" | "office">("all");

  const activeFilterCount = (statusFilter !== "all" ? 1 : 0) + (designationFilter !== "all" ? 1 : 0);

  // Full Separate Screen Profile State
  const [selectedStaffIdForDetails, setSelectedStaffIdForDetails] = useState<string | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState<"overview" | "duties" | "performance" | "attendance" | "finances" | "submissions">("overview");

  // Roster Service filter preset & custom dates
  const [servicePresetFilter, setServicePresetFilter] = useState<"overall" | "today" | "prev_day" | "custom">("overall");
  const [serviceStartDate, setServiceStartDate] = useState("");
  const [serviceEndDate, setServiceEndDate] = useState("");

  // Leave Application Dialog state
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveType, setLeaveType] = useState("Sick Leave");
  const [leaveReason, setLeaveReason] = useState("");

  // Payroll Payment Dialog state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentType, setPaymentType] = useState("Salary");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("Bank Transfer");
  const [paymentNotes, setPaymentNotes] = useState("");

  // Grouping period for payment submissions ledger: "day" | "week" | "month"
  const [submissionPeriod, setSubmissionPeriod] = useState<"day" | "week" | "month">("day");

  // Modal display target for completed service reports
  const [activeDetailedService, setActiveDetailedService] = useState<FieldService | null>(null);

  // Staff list loaded from local storage
  const [rows, setRows] = useState<StaffRow[]>(() => {
    if (typeof window === "undefined") return initialStaff;
    const saved = localStorage.getItem("staff_list_data");
    if (saved) return JSON.parse(saved);
    return initialStaff;
  });

  // Drawer Form States
  const [isOpen, setIsOpen] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);

  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formDesignation, setFormDesignation] = useState<string>("Field Service Agent");
  const [formStaffType, setFormStaffType] = useState<"Field Agent" | "Office Staff">("Field Agent");
  const [formZone, setFormZone] = useState("Bengaluru South");
  const [formSkills, setFormSkills] = useState<string[]>([]);
  const [formStatus, setFormStatus] = useState<StaffRow["status"]>("Available");
  const [formJoinDate, setFormJoinDate] = useState("");
  const [formBaseSalary, setFormBaseSalary] = useState(25000);
  const [formEmergencyPhone, setFormEmergencyPhone] = useState("");
  const [formAddress, setFormAddress] = useState("");
  
  // Timings & week off states
  const [formShiftStart, setFormShiftStart] = useState("");
  const [formShiftEnd, setFormShiftEnd] = useState("");
  const [formWorkingHours, setFormWorkingHours] = useState("");
  const [formWeekOffs, setFormWeekOffs] = useState("");

  // Targets states for dynamic inputs
  const [formInstallationTarget, setFormInstallationTarget] = useState("");
  const [formAmcTarget, setFormAmcTarget] = useState("");
  const [formNewLeadsTarget, setFormNewLeadsTarget] = useState("");
  const [formSalesTarget, setFormSalesTarget] = useState("");

  const [formDocs, setFormDocs] = useState<UploadedDoc[]>([]);

  // Skill Input Text Tag state
  const [newSkillText, setNewSkillText] = useState("");

  // Document Upload Temp States
  const [docTypeInput, setDocTypeInput] = useState<string>("Aadhaar Card");

  // Viewing ID card preview modal (Dialog)
  const [viewingDoc, setViewingDoc] = useState<{ doc: UploadedDoc; staffName: string } | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, designationFilter, staffCategoryFilter]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q.toLowerCase()) ||
        r.phone.includes(q) ||
        r.email.toLowerCase().includes(q.toLowerCase()) ||
        r.skills.some(skill => skill.toLowerCase().includes(q.toLowerCase())) ||
        r.designation.toLowerCase().includes(q.toLowerCase()) ||
        r.zone.toLowerCase().includes(q.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || r.status.toLowerCase() === statusFilter.toLowerCase();

      const matchesDesignation =
        designationFilter === "all" || r.designation.toLowerCase() === designationFilter.toLowerCase();

      const matchesCategory =
        staffCategoryFilter === "all" ||
        (staffCategoryFilter === "field" && (r.staffType === "Field Agent" || r.designation === "Field Service Agent")) ||
        (staffCategoryFilter === "office" && (r.staffType === "Office Staff" || r.designation !== "Field Service Agent"));

      return matchesSearch && matchesStatus && matchesDesignation && matchesCategory;
    });
  }, [rows, q, statusFilter, designationFilter, staffCategoryFilter]);

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedStaff = useMemo(() => {
    return filtered.slice(startIndex, endIndex);
  }, [filtered, startIndex, endIndex]);

  // Form Submitter
  const handleSaveStaff = () => {
    if (!formName.trim()) {
      toast.error("Staff Name is required");
      return;
    }
    if (!formPhone.trim()) {
      toast.error("Phone number is required");
      return;
    }
    if (formSkills.length === 0) {
      toast.error("Please add at least one expertise skill");
      return;
    }

    const defaultDate = formJoinDate.trim() || new Date().toISOString().split("T")[0];

    if (editingRowId) {
      // Edit scenario: Update existing staff row
      const updatedRows = rows.map((r) => {
        if (r.id === editingRowId) {
          return {
            ...r,
            name: formName.trim(),
            phone: formPhone.trim(),
            email: formEmail.trim() || `${formName.toLowerCase().replace(/\s+/g, "")}@synergy.com`,
            designation: formDesignation,
            staffType: formStaffType,
            zone: formZone,
            skills: formSkills,
            status: formStatus,
            joinDate: defaultDate,
            baseSalary: Number(formBaseSalary) || 20000,
            shiftStart: formShiftStart.trim() || undefined,
            shiftEnd: formShiftEnd.trim() || undefined,
            workingHours: formWorkingHours ? Number(formWorkingHours) : undefined,
            weekOffs: formWeekOffs ? Number(formWeekOffs) : undefined,
            installationTarget: formInstallationTarget ? Number(formInstallationTarget) : undefined,
            amcTarget: formAmcTarget ? Number(formAmcTarget) : undefined,
            newLeadsTarget: formNewLeadsTarget ? Number(formNewLeadsTarget) : undefined,
            salesTarget: formSalesTarget ? Number(formSalesTarget) : undefined,
            documents: formDocs,
            emergencyPhone: formEmergencyPhone.trim() || undefined,
            address: formAddress.trim() || undefined
          };
        }
        return r;
      });
      setRows(updatedRows);
      localStorage.setItem("staff_list_data", JSON.stringify(updatedRows));
      toast.success("Staff profile updated successfully!");
    } else {
      // Add scenario: Create new staff row
      const newId = `S-${String(rows.length + 1).padStart(2, "0")}`;
      const newStaffItem: StaffRow = {
        id: newId,
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || `${formName.toLowerCase().replace(/\s+/g, "")}@synergy.com`,
        designation: formDesignation,
        staffType: formStaffType,
        zone: formZone,
        skills: formSkills,
        jobs: 0,
        sla: 100,
        rating: 5.0,
        status: "Available",
        joinDate: defaultDate,
        baseSalary: Number(formBaseSalary) || 20000,
        shiftStart: formShiftStart.trim() || undefined,
        shiftEnd: formShiftEnd.trim() || undefined,
        workingHours: formWorkingHours ? Number(formWorkingHours) : undefined,
        weekOffs: formWeekOffs ? Number(formWeekOffs) : undefined,
        installationTarget: formInstallationTarget ? Number(formInstallationTarget) : undefined,
        amcTarget: formAmcTarget ? Number(formAmcTarget) : undefined,
        newLeadsTarget: formNewLeadsTarget ? Number(formNewLeadsTarget) : undefined,
        salesTarget: formSalesTarget ? Number(formSalesTarget) : undefined,
        documents: formDocs,
        emergencyPhone: formEmergencyPhone.trim() || undefined,
        address: formAddress.trim() || undefined,
        // seed designation specific fields
        taRate: formStaffType === "Field Agent" ? 150 : undefined,
        daRate: formStaffType === "Field Agent" ? 100 : undefined,
        cashCollections: formStaffType === "Field Agent" ? [] : undefined,
        salesDeals: formStaffType === "Office Staff" && formDesignation.toLowerCase().includes("sales") ? [] : undefined,
        adminTasks: formStaffType === "Office Staff" && !formDesignation.toLowerCase().includes("sales") ? [] : undefined,
        fieldServices: formStaffType === "Field Agent" ? [] : undefined,
      };
      const updatedRows = [...rows, newStaffItem];
      setRows(updatedRows);
      localStorage.setItem("staff_list_data", JSON.stringify(updatedRows));
      toast.success("Staff Member added successfully!");
    }

    // Reset Form
    setFormName("");
    setFormPhone("");
    setFormEmail("");
    setFormDesignation("Field Service Agent");
    setFormStaffType("Field Agent");
    setFormZone("Bengaluru South");
    setFormSkills([]);
    setFormStatus("Available");
    setFormJoinDate("");
    setFormBaseSalary(25000);
    setFormEmergencyPhone("");
    setFormAddress("");
    setFormShiftStart("");
    setFormShiftEnd("");
    setFormWorkingHours("");
    setFormWeekOffs("");
    setFormInstallationTarget("");
    setFormAmcTarget("");
    setFormNewLeadsTarget("");
    setFormSalesTarget("");
    setFormDocs([]);
    setNewSkillText("");
    setEditingRowId(null);
    setIsOpen(false);
    setFormShiftStart("");
    setFormShiftEnd("");
    setFormWorkingHours("");
    setFormWeekOffs("");
    setFormInstallationTarget("");
    setFormAmcTarget("");
    setFormNewLeadsTarget("");
    setFormSalesTarget("");
    setFormDocs([]);
    setNewSkillText("");
    setEditingRowId(null);
    setIsOpen(false);
  };

  const handleCancelStaff = () => {
    setEditingRowId(null);
    setIsOpen(false);
  };

  const handleAddSkillText = () => {
    if (newSkillText.trim()) {
      if (!formSkills.includes(newSkillText.trim())) {
        setFormSkills(prev => [...prev, newSkillText.trim()]);
      }
      setNewSkillText("");
    }
  };

  const handleDeleteDoc = (idx: number) => {
    setFormDocs(prev => prev.filter((_, i) => i !== idx));
    toast.success("Attachment removed");
  };

  // Toggle submission of collected invoice cash
  const handleToggleCollectionStatus = (staffId: string, colId: string) => {
    const updated = rows.map((r) => {
      if (r.id === staffId && r.cashCollections) {
        return {
          ...r,
          cashCollections: r.cashCollections.map((c) => 
            c.id === colId ? { ...c, status: c.status === "Submitted" ? "Pending" : ("Submitted" as any) } : c
          )
        };
      }
      return r;
    });
    setRows(updated);
    localStorage.setItem("staff_list_data", JSON.stringify(updated));
    toast.success("Cash collection status updated!");
  };

  // Inline updater for target metrics inside detailed dashboard
  const handleSaveInlineTargets = (staffId: string, updates: Partial<StaffRow>) => {
    const updated = rows.map((r) => {
      if (r.id === staffId) {
        return { ...r, ...updates };
      }
      return r;
    });
    setRows(updated);
    localStorage.setItem("staff_list_data", JSON.stringify(updated));
    toast.success("Performance targets updated successfully!");
  };

  const currentDetailedStaff = useMemo(() => {
    if (!selectedStaffIdForDetails) return null;
    return rows.find((r) => r.id === selectedStaffIdForDetails) || null;
  }, [rows, selectedStaffIdForDetails]);

  // If a profile page view is requested, render the detailed dashboard screen in-place
  if (currentDetailedStaff) {
    const t = currentDetailedStaff;
    
    // Compute Financial aggregates
    const pendingCollectionsAmt = t.cashCollections
      ? t.cashCollections.filter((c) => c.status === "Pending").reduce((acc, c) => acc + c.amount, 0)
      : 0;

    const submittedCollectionsAmt = t.cashCollections
      ? t.cashCollections.filter((c) => c.status === "Submitted").reduce((acc, c) => acc + c.amount, 0)
      : 0;

    const salesTotalAmt = t.salesDeals
      ? t.salesDeals.reduce((acc, d) => acc + d.value, 0)
      : 0;

    const salesCommissionAmt = Math.round(salesTotalAmt * 0.03); // 3% commission

    // Custom Grouping Logic for Payment Submissions Tab (Day-wise, Weekly, Monthly)
    const groupedSubmissions = (() => {
      const collections = t.cashCollections || [];
      const groups: Record<string, { id: string; period: string; collected: number; submitted: number; due: number }> = {};

      collections.forEach((c: CashCollection) => {
        let key = c.date; // default to day-wise
        if (submissionPeriod === "week") {
          const date = new Date(c.date);
          const startOfWeek = new Date(date);
          startOfWeek.setDate(date.getDate() - date.getDay());
          key = `Week starting ${startOfWeek.toISOString().split("T")[0]}`;
        } else if (submissionPeriod === "month") {
          const date = new Date(c.date);
          key = date.toLocaleString("default", { month: "long", year: "numeric" });
        }

        if (!groups[key]) {
          groups[key] = {
            id: key,
            period: key,
            collected: 0,
            submitted: 0,
            due: 0
          };
        }

        groups[key].collected += c.amount;
        if (c.status === "Submitted") {
          groups[key].submitted += c.amount;
        } else {
          groups[key].due += c.amount;
        }
      });

      return Object.values(groups);
    })();

    return (
      <AppShell
        title={`${t.name} — Profile Dashboard`}
        subtitle={`Designation-specific statistics, payrolls, verified ID, and logs ledger`}
        actions={
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setFormName(t.name);
                setFormPhone(t.phone);
                setFormEmail(t.email);
                setFormDesignation(t.designation);
                setFormZone(t.zone);
                setFormSkills(t.skills);
                setFormStatus(t.status);
                setFormJoinDate(t.joinDate || "");
                setFormBaseSalary(t.baseSalary || 22000);
                setFormShiftStart(t.shiftStart || "");
                setFormShiftEnd(t.shiftEnd || "");
                setFormWorkingHours(t.workingHours ? String(t.workingHours) : "");
                setFormWeekOffs(t.weekOffs ? String(t.weekOffs) : "");
                setFormInstallationTarget(t.installationTarget ? String(t.installationTarget) : "");
                setFormAmcTarget(t.amcTarget ? String(t.amcTarget) : "");
                setFormNewLeadsTarget(t.newLeadsTarget ? String(t.newLeadsTarget) : "");
                setFormSalesTarget(t.salesTarget ? String(t.salesTarget) : "");
                setFormDocs(t.documents || []);
                setEditingRowId(t.id);
                setIsOpen(true);
              }}
              className="h-9 gap-1.5 cursor-pointer text-xs"
            >
              <Pencil className="h-4 w-4" /> Edit Profile Details
            </Button>
            <Button 
              onClick={() => setSelectedStaffIdForDetails(null)}
              className="h-9 gap-1.5 cursor-pointer bg-slate-900 text-white hover:bg-slate-800 text-xs"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Staff Roster
            </Button>
          </div>
        }
      >
        {/* Profile Info Banner */}
        <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-elegant)] relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-5">
            <Avatar className="h-20 w-20 border-2 border-primary/20">
              <AvatarFallback className="bg-primary/10 text-primary text-2xl font-black">
                {t.name.split(" ").map((n) => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1.5">
              <div className="text-xl font-black text-slate-850 leading-tight flex items-center gap-2">
                {t.name}
                <StatusBadge tone={statusToneMap[t.status]}>{t.status}</StatusBadge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={cn("text-[11px] font-bold px-3 py-0.5 rounded-full border shadow-2xs", getDesignationBadgeClass(t.designation))}>
                  {t.designation}
                </Badge>
                <span className="text-xs text-muted-foreground font-mono">ID: {t.id}</span>
              </div>
              <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1"><PhoneCall className="h-3.5 w-3.5" />{t.phone}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{t.zone}</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Joined: {formatDate(t.joinDate)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-row md:flex-col justify-between md:items-end gap-2 border-t md:border-t-0 pt-4 md:pt-0">
            <div className="text-left md:text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total Assigned Calls</span>
              <div className="text-2xl font-black text-slate-900">{t.jobs}</div>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400">SLA Performance</span>
              <div className="text-xl font-bold text-emerald-600">{t.sla}%</div>
            </div>
          </div>
        </div>

        {/* Tab Controls - Renders using standard Radix UI tabs */}
        <Tabs 
          value={activeProfileTab} 
          onValueChange={(val) => setActiveProfileTab(val as any)} 
          className="w-full mt-6"
        >
          <TabsList className="bg-muted p-1 flex flex-wrap h-auto gap-1">
            <TabsTrigger value="overview">Overview & ID Docs</TabsTrigger>
            
            {t.designation === "Field Service Agent" ? (
              <>
                <TabsTrigger value="duties">Service List</TabsTrigger>
                <TabsTrigger value="performance">Performance & Targets</TabsTrigger>
              </>
            ) : (
              <>
                {t.designation === "Sales Manager" ? (
                  <TabsTrigger value="performance">Performance & Targets</TabsTrigger>
                ) : (
                  <TabsTrigger value="duties">Administrative Tasks</TabsTrigger>
                )}
              </>
            )}
            
            <TabsTrigger value="attendance">Attendance & Logs</TabsTrigger>
            <TabsTrigger value="finances">Payroll & Allowances</TabsTrigger>
            
            {t.designation === "Field Service Agent" && (
              <TabsTrigger value="submissions">Payment Submission</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Card className="md:col-span-2 shadow-sm">
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-bold text-sm text-slate-800 border-b pb-2">Profile & Contact Information</h3>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Full Name</span>
                      <div className="font-semibold text-slate-800 mt-0.5">{t.name}</div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Primary Mobile</span>
                      <div className="font-semibold text-slate-800 mt-0.5">{t.phone}</div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Corporate Email</span>
                      <div className="font-semibold text-slate-800 mt-0.5">{t.email}</div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Service Location Office</span>
                      <div className="font-semibold text-slate-800 mt-0.5">{t.zone}</div>
                    </div>
                  </div>

                  <h3 className="font-bold text-sm text-slate-800 border-b pb-2 mt-6 flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" /> Shift Timings & Working Roster
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Shift Timings</span>
                      <div className="font-semibold text-slate-800 mt-0.5">
                        {t.shiftStart && t.shiftEnd ? `${t.shiftStart} - ${t.shiftEnd}` : "Not Declared (Flexible)"}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Daily Working Hours</span>
                      <div className="font-semibold text-slate-800 mt-0.5">
                        {t.workingHours ? `${t.workingHours} Hours / day` : "Not Declared"}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Monthly Week Offs</span>
                      <div className="font-semibold text-slate-800 mt-0.5">
                        {t.weekOffs ? `${t.weekOffs} Days / month` : "Not Declared"}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Base Salary (Gross Base)</span>
                      <div className="font-semibold text-slate-800 mt-0.5 font-mono">
                        ₹{t.baseSalary?.toLocaleString() || "Not Declared"}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Expertise Skills Checklist</span>
                    <div className="flex flex-wrap gap-1.5">
                      {t.skills.map((s) => (
                        <span key={s} className="px-3 py-1 rounded bg-slate-100 text-slate-700 font-bold border text-[10px]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-bold text-sm text-slate-800 border-b pb-2">Verified Government ID Proofs</h3>
                  {t.documents && t.documents.length > 0 ? (
                    <div className="space-y-2">
                      {t.documents.map((doc, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-muted/20 border rounded-lg p-2.5 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-800 block text-[11px] leading-tight truncate">{doc.type}</span>
                              <span className="text-[10px] text-muted-foreground truncate block">{doc.name}</span>
                            </div>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setViewingDoc({ doc, staffName: t.name })}
                            className="h-7 text-[10px] text-primary hover:text-primary/80 font-bold cursor-pointer shrink-0 border"
                          >
                            Verify View
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-muted-foreground text-xs italic p-4 text-center bg-slate-50 border rounded-lg">
                      No verification documents attached.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="duties" className="mt-4">
            <div className="space-y-5">
              {/* FIELD SERVICE AGENT - Tab 1: Service List (Completed/Assigned/Cancelled with Filters & Timeline Reports) */}
              {t.designation === "Field Service Agent" && (
                <Card className="shadow-sm">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3">
                      <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                        <Wrench className="h-4 w-4 text-primary" /> Service Call Roster List
                      </h3>
                      
                      {/* Date preset selector + Custom Date Pickers */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <select
                          value={servicePresetFilter}
                          onChange={(e) => {
                            setServicePresetFilter(e.target.value as any);
                            if (e.target.value !== "custom") {
                              setServiceStartDate("");
                              setServiceEndDate("");
                            }
                          }}
                          className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                        >
                          <option value="overall">Overall Period</option>
                          <option value="today">Today (8th Aug)</option>
                          <option value="prev_day">Previous Day (7th Aug)</option>
                          <option value="custom">Custom Date Range</option>
                        </select>

                        {servicePresetFilter === "custom" && (
                          <div className="flex items-center gap-2 animate-in fade-in duration-200">
                            <Input
                              type="date"
                              value={serviceStartDate}
                              onChange={(e) => setServiceStartDate(e.target.value)}
                              className="h-9 text-xs w-32 bg-background border shadow-xs"
                            />
                            <span className="text-slate-400 font-bold text-[10px]">TO</span>
                            <Input
                              type="date"
                              value={serviceEndDate}
                              onChange={(e) => setServiceEndDate(e.target.value)}
                              className="h-9 text-xs w-32 bg-background border shadow-xs"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Filtered Services Output */}
                    {(() => {
                      const list = t.fieldServices || [];
                      const todayStr = "2026-08-08";
                      const prevDayStr = "2026-08-07";
                      
                      const filteredList = list.filter((s) => {
                        if (servicePresetFilter === "today") return s.date === todayStr;
                        if (servicePresetFilter === "prev_day") return s.date === prevDayStr;
                        if (servicePresetFilter === "custom") {
                          if (serviceStartDate && s.date < serviceStartDate) return false;
                          if (serviceEndDate && s.date > serviceEndDate) return false;
                          return true;
                        }
                        return true;
                      });

                      // Counts
                      const completedCount = filteredList.filter((s) => s.status === "Completed").length;
                      const assignedCount = filteredList.filter((s) => s.status === "Assigned").length;
                      const cancelledCount = filteredList.filter((s) => s.status === "Cancelled").length;

                      const serviceColumns: Column<FieldService>[] = [
                        {
                          key: "id",
                          header: "Call Ref",
                          cell: (svc: FieldService) => <span className="font-mono text-slate-500">{svc.id}</span>
                        },
                        {
                          key: "customerName",
                          header: "Customer",
                          cell: (svc: FieldService) => <span className="font-bold text-slate-800">{svc.customerName}</span>
                        },
                        {
                          key: "serviceType",
                          header: "Service Type",
                          cell: (svc: FieldService) => <span className="text-muted-foreground">{svc.serviceType}</span>
                        },
                        {
                          key: "status",
                          header: "Status",
                          cell: (svc: FieldService) => (
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-[9px] font-extrabold px-2 py-0.5 border rounded-full uppercase",
                                svc.status === "Completed" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                                svc.status === "Assigned" && "bg-blue-50 text-blue-700 border-blue-200",
                                svc.status === "Cancelled" && "bg-rose-50 text-rose-700 border-rose-200"
                              )}
                            >
                              {svc.status}
                            </Badge>
                          )
                        },
                        {
                          key: "date",
                          header: "Date",
                          cell: (svc: FieldService) => <span className="text-slate-500 font-mono text-[11px]">{formatDate(svc.date)}</span>
                        },
                        {
                          key: "action",
                          header: "Job Report",
                          align: "right",
                          cell: (svc: FieldService) => (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setActiveDetailedService(svc)}
                              className="h-7 text-[10px] font-bold border cursor-pointer hover:bg-primary/5 text-primary"
                            >
                              {svc.status === "Completed" ? "View Job Report" : "Inspect Status"}
                            </Button>
                          )
                        }
                      ];

                      return (
                        <div className="space-y-4">
                          {/* Mini counters */}
                          <div className="grid grid-cols-3 gap-3 text-center text-xs">
                            <div className="p-2 border rounded-lg bg-emerald-50/50 border-emerald-100">
                              <span className="text-[9px] uppercase font-bold text-emerald-600 block">Completed Calls ({completedCount})</span>
                              <span className="font-extrabold text-slate-800 text-sm">{completedCount}</span>
                            </div>
                            <div className="p-2 border rounded-lg bg-blue-50/50 border-blue-100">
                              <span className="text-[9px] uppercase font-bold text-blue-600 block">Assigned / Queue</span>
                              <span className="font-extrabold text-slate-800 text-sm">{assignedCount}</span>
                            </div>
                            <div className="p-2 border rounded-lg bg-rose-50/50 border-rose-100">
                              <span className="text-[9px] uppercase font-bold text-rose-600 block">Cancelled calls</span>
                              <span className="font-extrabold text-slate-800 text-sm">{cancelledCount}</span>
                            </div>
                          </div>

                          {/* paginated DataTable */}
                          <DataTable
                            rows={filteredList}
                            hideCheckbox={true}
                            showSlNo={true}
                            columns={serviceColumns}
                            empty={
                              <div className="text-center text-muted-foreground py-6 text-xs italic">
                                No service calls found for this date range selection.
                              </div>
                            }
                          />
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              )}

              {/* OFFICE STAFF / SUPPORT - Checklist Duties */}
              {(t.designation === "Office Staff" || t.designation === "Office Boy" || t.designation === "Support Specialist") && (
                <Card className="shadow-sm">
                  <CardContent className="p-5 space-y-4">
                    <h3 className="font-bold text-sm text-slate-800 border-b pb-2 flex items-center gap-1.5">
                      <CheckSquare className="h-4 w-4 text-primary" /> Administrative Task Board
                    </h3>
                    
                    {t.adminTasks && t.adminTasks.length > 0 ? (
                      (() => {
                        const taskColumns: Column<AdminTask>[] = [
                          {
                            key: "id",
                            header: "Task ID",
                            cell: (task: AdminTask) => <span className="font-mono text-slate-505">{task.id}</span>
                          },
                          {
                            key: "title",
                            header: "Task Title",
                            cell: (task: AdminTask) => <span className="font-semibold text-slate-750">{task.title}</span>
                          },
                          {
                            key: "status",
                            header: "Execution Status",
                            align: "right",
                            cell: (task: AdminTask) => (
                              <Badge 
                                variant="outline" 
                                className={cn(
                                  "text-[10px] font-bold px-2.5 py-0.5 border rounded-full uppercase",
                                  task.status === "Completed" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                                  task.status === "In Progress" && "bg-blue-50 text-blue-700 border-blue-200",
                                  task.status === "Pending" && "bg-amber-50 text-amber-700 border-amber-200"
                                )}
                              >
                                {task.status}
                              </Badge>
                            )
                          }
                        ];

                        return (
                          <DataTable
                            rows={t.adminTasks}
                            hideCheckbox={true}
                            showSlNo={true}
                            columns={taskColumns}
                          />
                        );
                      })()
                    ) : (
                      <div className="text-muted-foreground text-xs italic text-center p-4">No tasks assigned on the checklist.</div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Tab 3: Performance & Targets (Field Service Agent / Sales Manager) */}
          {(t.designation === "Field Service Agent" || t.designation === "Sales Manager") && (
            <TabsContent value="performance" className="mt-4">
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <Card className="md:col-span-1 shadow-sm border-primary/20 bg-primary/5">
                    <CardContent className="p-5 space-y-4">
                      <h3 className="font-bold text-sm text-slate-800 border-b pb-2 flex items-center gap-1.5">
                        <TrendingUp className="h-4 w-4 text-primary" /> Roster Targets Setup
                      </h3>

                      {/* Inline Targets Editor Form */}
                      <div className="space-y-3 text-xs">
                        {t.designation === "Field Service Agent" ? (
                          <>
                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-550 block mb-1">Installation Target (Jobs)</span>
                              <div className="flex gap-2">
                                <Input
                                  type="number"
                                  placeholder="30"
                                  defaultValue={t.installationTarget || ""}
                                  onBlur={(e) => handleSaveInlineTargets(t.id, { installationTarget: Number(e.target.value) || undefined })}
                                  className="h-9 text-xs bg-background"
                                />
                              </div>
                            </div>

                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-550 block mb-1">AMC Renewals Target</span>
                              <div className="flex gap-2">
                                <Input
                                  type="number"
                                  placeholder="15"
                                  defaultValue={t.amcTarget || ""}
                                  onBlur={(e) => handleSaveInlineTargets(t.id, { amcTarget: Number(e.target.value) || undefined })}
                                  className="h-9 text-xs bg-background"
                                />
                              </div>
                            </div>

                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-550 block mb-1">New Referrals / Leads Quota</span>
                              <div className="flex gap-2">
                                <Input
                                  type="number"
                                  placeholder="10"
                                  defaultValue={t.newLeadsTarget || ""}
                                  onBlur={(e) => handleSaveInlineTargets(t.id, { newLeadsTarget: Number(e.target.value) || undefined })}
                                  className="h-9 text-xs bg-background"
                                />
                              </div>
                            </div>
                          </>
                        ) : (
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-550 block mb-1">Sales Quota Quoted (₹)</span>
                            <div className="flex gap-2">
                              <Input
                                type="number"
                                placeholder="500000"
                                defaultValue={t.salesTarget || ""}
                                onBlur={(e) => handleSaveInlineTargets(t.id, { salesTarget: Number(e.target.value) || undefined })}
                                className="h-9 text-xs bg-background"
                              />
                            </div>
                          </div>
                        )}
                        
                        <div className="text-[9px] text-slate-400 italic font-semibold leading-tight pt-1">
                          * Targets are saved instantly on input blur.
                        </div>

                        <div className="pt-2 border-t">
                          <Button 
                            onClick={() => {
                              toast.success("Roster performance targets saved successfully!");
                            }}
                            className="w-full h-8 text-[11px] font-bold cursor-pointer"
                          >
                            Set Targets
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Target Achievements Roster Graph/Indicator */}
                  <Card className="md:col-span-2 shadow-sm">
                    <CardContent className="p-5 space-y-4">
                      <h3 className="font-bold text-sm text-slate-800 border-b pb-2">Target Metrics Achievement Report</h3>
                      <div className="space-y-4 pt-1">
                        {t.designation === "Field Service Agent" ? (
                          <div className="space-y-3.5 text-xs">
                            <div>
                              <div className="flex justify-between font-semibold mb-1">
                                <span>Solar / RO System Installations</span>
                                <span>{t.jobs} Completed / {t.installationTarget || 30} Target</span>
                              </div>
                              <Progress value={(t.jobs / (t.installationTarget || 30)) * 100} className="h-2" />
                            </div>

                            <div>
                              <div className="flex justify-between font-semibold mb-1">
                                <span>AMC Contracts Renewed</span>
                                <span>9 Renewed / {t.amcTarget || 15} Target</span>
                              </div>
                              <Progress value={(9 / (t.amcTarget || 15)) * 100} className="h-2 bg-slate-100" />
                            </div>

                            <div>
                              <div className="flex justify-between font-semibold mb-1">
                                <span>New Sales Leads Generated</span>
                                <span>6 Leads / {t.newLeadsTarget || 10} Target</span>
                              </div>
                              <Progress value={(6 / (t.newLeadsTarget || 10)) * 100} className="h-2 bg-slate-100" />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3.5 text-xs">
                            <div>
                              <div className="flex justify-between font-semibold mb-1">
                                <span>Monthly Quota Performance</span>
                                <span>₹{salesTotalAmt.toLocaleString()} Achieved / ₹{(t.salesTarget || 500000).toLocaleString()} Target</span>
                              </div>
                              <Progress value={(salesTotalAmt / (t.salesTarget || 500000)) * 100} className="h-2" />
                            </div>

                            <div className="p-3 border rounded-lg bg-emerald-50 border-emerald-100 text-center font-bold text-emerald-800">
                              Commission accrued this month: ₹{salesCommissionAmt.toLocaleString()}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* SALES MANAGER - Closed Deals list table */}
                {t.designation === "Sales Manager" && t.salesDeals && t.salesDeals.length > 0 && (
                  <Card className="shadow-sm">
                    <CardContent className="p-5 space-y-4">
                      <h3 className="font-bold text-sm text-slate-800 border-b pb-2">Closed Deals Ledger</h3>
                      {(() => {
                        const salesDealColumns: Column<SalesDeal>[] = [
                          {
                            key: "id",
                            header: "Deal Ref",
                            cell: (deal: SalesDeal) => <span className="font-mono text-slate-505">{deal.id}</span>
                          },
                          {
                            key: "client",
                            header: "Client Name",
                            cell: (deal: SalesDeal) => <span className="font-bold text-slate-805">{deal.client}</span>
                          },
                          {
                            key: "value",
                            header: "Deal Value",
                            cell: (deal: SalesDeal) => <span className="font-semibold text-slate-800">₹{deal.value.toLocaleString()}</span>
                          },
                          {
                            key: "date",
                            header: "Date Closed",
                            align: "right",
                            cell: (deal: SalesDeal) => <span className="text-slate-500 font-mono text-[11px]">{formatDate(deal.date)}</span>
                          }
                        ];

                        return (
                          <DataTable
                            rows={t.salesDeals}
                            hideCheckbox={true}
                            showSlNo={true}
                            columns={salesDealColumns}
                          />
                        );
                      })()}
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          )}

          <TabsContent value="attendance" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Card className="md:col-span-1 shadow-sm">
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-bold text-sm text-slate-800 border-b pb-2 flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-primary" /> Roster Attendance Ratio
                  </h3>
                  <div className="text-center pt-2 text-xs space-y-3">
                    <div className="text-3xl font-black text-slate-800">22 / 26 Days</div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Attendance Rate: 84.6%</span>
                    <Progress value={84.6} className="h-2.5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-2 shadow-sm">
                <CardContent className="p-5 space-y-4">
                  <div className="flex justify-between items-center border-b pb-2">
                    <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-primary" /> Daily Activity / Check-in Check-out Logs
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsLeaveModalOpen(true)}
                      className="h-8 gap-1.5 text-xs font-bold border cursor-pointer hover:bg-slate-50 shadow-sm"
                    >
                      <Calendar className="h-3.5 w-3.5 text-primary" /> Apply Leave
                    </Button>
                  </div>
                  {(() => {
                    const baseLogs = [
                      { id: "A-01", date: "2026-08-08", in: t.shiftStart ? `${t.shiftStart} AM` : "08:42 AM", out: t.shiftEnd ? `${t.shiftEnd} PM` : "06:12 PM", status: "On Time" },
                      { id: "A-02", date: "2026-08-07", in: "08:50 AM", out: "06:05 PM", status: "On Time" },
                      { id: "A-03", date: "2026-08-06", in: "09:05 AM", out: "06:15 PM", status: "Late Check-in" },
                      { id: "A-04", date: "2026-08-05", in: "08:44 AM", out: "06:10 PM", status: "On Time" },
                      { id: "A-05", date: "2026-08-04", in: "08:48 AM", out: "06:00 PM", status: "On Time" },
                    ];

                    const appliedLeaves = t.leaves || [];
                    const leaveLogs = appliedLeaves.map((l: any, i: number) => ({
                      id: `L-${i}`,
                      date: l.date,
                      in: "-",
                      out: "-",
                      status: l.type
                    }));

                    const attendanceLogs = [...leaveLogs, ...baseLogs];

                    const attendanceColumns: Column<typeof attendanceLogs[0]>[] = [
                      {
                        key: "date",
                        header: "Date",
                        cell: (log) => <span className="font-semibold text-slate-700">{formatDate(log.date)}</span>
                      },
                      {
                        key: "in",
                        header: "Login Time",
                        cell: (log) => <span className="font-mono">{log.in}</span>
                      },
                      {
                        key: "out",
                        header: "Logout Time",
                        cell: (log) => <span className="font-mono">{log.out}</span>
                      },
                      {
                        key: "status",
                        header: "Status Check",
                        align: "right",
                        cell: (log) => (
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold",
                            log.status === "On Time" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                          )}>
                            {log.status}
                          </span>
                        )
                      }
                    ];

                    return (
                      <DataTable
                        rows={attendanceLogs}
                        hideCheckbox={true}
                        showSlNo={true}
                        columns={attendanceColumns}
                      />
                    );
                  })()}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="finances" className="mt-4">
            <div className="space-y-5">
              {/* FIELD SERVICE AGENT - Invoices Collections & TA/DA */}
              {t.designation === "Field Service Agent" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <Card className="lg:col-span-2 shadow-sm">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex justify-between items-center border-b pb-2">
                        <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                          <HandCoins className="h-4 w-4 text-primary" /> Daily Cash Collections Ledger
                        </h3>
                        <span className="text-[10px] text-muted-foreground italic font-semibold">Click badge to toggle Submission</span>
                      </div>
                      
                      {(() => {
                        const collectionColumns: Column<CashCollection>[] = [
                          {
                            key: "id",
                            header: "Collection Ref",
                            cell: (col: CashCollection) => <span className="font-mono text-slate-500">{col.id}</span>
                          },
                          {
                            key: "customer",
                            header: "Billed Customer",
                            cell: (col: CashCollection) => <span className="font-bold text-slate-800">{col.customer}</span>
                          },
                          {
                            key: "purpose",
                            header: "Service Purpose",
                            cell: (col: CashCollection) => <span className="text-muted-foreground">{col.purpose}</span>
                          },
                          {
                            key: "amount",
                            header: "Amt Collected",
                            cell: (col: CashCollection) => <span className="font-semibold text-slate-800">₹{col.amount.toLocaleString()}</span>
                          },
                          {
                            key: "status",
                            header: "Office Submission",
                            align: "right",
                            cell: (col: CashCollection) => (
                              <Badge 
                                onClick={() => handleToggleCollectionStatus(t.id, col.id)}
                                className={cn(
                                  "font-extrabold text-[10px] px-2.5 py-0.5 border-0 cursor-pointer shadow-xs hover:scale-105 transition-transform",
                                  col.status === "Submitted" 
                                    ? "bg-emerald-500 text-white hover:bg-emerald-600" 
                                    : "bg-rose-500 text-white hover:bg-rose-600 animate-pulse"
                                )}
                              >
                                {col.status === "Submitted" ? "Submitted" : "Pending Submission"}
                              </Badge>
                            )
                          }
                        ];

                        return (
                          <DataTable
                            rows={t.cashCollections || []}
                            hideCheckbox={true}
                            showSlNo={true}
                            columns={collectionColumns}
                            empty={
                              <div className="text-center text-muted-foreground py-4 text-xs italic">
                                No cash collections recorded.
                              </div>
                            }
                          />
                        );
                      })()}
                    </CardContent>
                  </Card>

                  <div className="space-y-4">
                    <Card className="shadow-sm border-amber-200 bg-amber-50/10">
                      <CardContent className="p-5 space-y-3 text-xs">
                        <h4 className="font-bold text-amber-800 uppercase text-[10px] tracking-wider flex items-center gap-1">
                          <Wallet className="h-4 w-4" /> Submission Summary
                        </h4>
                        <div className="space-y-2 pt-1">
                          <div className="flex justify-between font-medium">
                            <span className="text-slate-600">Pending Office Submission:</span>
                            <span className="font-bold text-rose-600">₹{pendingCollectionsAmt.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-medium">
                            <span className="text-slate-600">Submitted & Reconciled:</span>
                            <span className="font-bold text-emerald-600">₹{submittedCollectionsAmt.toLocaleString()}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="shadow-sm">
                      <CardContent className="p-5 space-y-4">
                        <h3 className="font-bold text-sm text-slate-800 border-b pb-2">Travel & Daily Allowance (TA/DA)</h3>
                        <div className="text-xs space-y-2 pt-1">
                          <div className="flex justify-between border-b pb-1.5">
                            <span className="text-muted-foreground">Traveling Allowance (TA):</span>
                            <span className="font-bold text-slate-800">₹{t.taRate} / day</span>
                          </div>
                          <div className="flex justify-between border-b pb-1.5">
                            <span className="text-muted-foreground">Daily Allowance (DA):</span>
                            <span className="font-bold text-slate-800">₹{t.daRate} / day</span>
                          </div>
                          <div className="flex justify-between font-semibold pt-1 text-slate-900">
                            <span>Allowance Earned (22 Days):</span>
                            <span>₹{((t.taRate || 0) + (t.daRate || 0)) * 22}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="shadow-sm bg-primary/5 border-primary/20">
                      <CardContent className="p-5 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] uppercase font-black text-slate-400 block">Total Roster Salary Payout</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsPaymentModalOpen(true)}
                            className="h-7 gap-1 text-[10px] font-bold border cursor-pointer bg-background hover:bg-slate-50 shadow-sm text-primary"
                          >
                            <Wallet className="h-3.5 w-3.5" /> Record Payout
                          </Button>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between text-muted-foreground">
                            <span>Base Salary:</span>
                            <span>₹{t.baseSalary.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-muted-foreground">
                            <span>Allowance:</span>
                            <span>₹{((t.taRate || 0) + (t.daRate || 0)) * 22}</span>
                          </div>
                          <div className="flex justify-between font-black text-sm text-primary pt-2 border-t">
                            <span>Gross Payout:</span>
                            <span>₹{(t.baseSalary + ((t.taRate || 0) + (t.daRate || 0)) * 22).toLocaleString()}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {/* SALES MANAGER - Salary Breakdown */}
              {t.designation === "Sales Manager" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Card className="shadow-sm">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex justify-between items-center border-b pb-2">
                        <h3 className="font-bold text-sm text-slate-800">Sales Manager Salary Breakdown</h3>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsPaymentModalOpen(true)}
                          className="h-7 gap-1 text-[10px] font-bold border cursor-pointer bg-background hover:bg-slate-50 shadow-sm text-primary"
                        >
                          <Wallet className="h-3.5 w-3.5" /> Record Payout
                        </Button>
                      </div>
                      <div className="text-xs space-y-3 pt-1">
                        <div className="flex justify-between border-b pb-1.5">
                          <span className="text-slate-600">Base Salary:</span>
                          <span className="font-bold text-slate-850">₹{t.baseSalary.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between border-b pb-1.5">
                          <span className="text-slate-600">Referred deals Sales (₹{salesTotalAmt.toLocaleString()}):</span>
                          <span className="font-bold text-slate-850">3% Commission</span>
                        </div>
                        <div className="flex justify-between border-b pb-1.5">
                          <span className="text-slate-600">Commission Earned:</span>
                          <span className="font-bold text-emerald-600">₹{salesCommissionAmt.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between font-black text-sm text-primary pt-2">
                          <span>Total Monthly Payout:</span>
                          <span>₹{(t.baseSalary + salesCommissionAmt).toLocaleString()}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* OFFICE STAFF / SUPPORT - Salary Breakdown */}
              {(t.designation === "Office Staff" || t.designation === "Office Boy" || t.designation === "Support Specialist") && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Card className="shadow-sm">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex justify-between items-center border-b pb-2">
                        <h3 className="font-bold text-sm text-slate-800">Administrative Salary Details</h3>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsPaymentModalOpen(true)}
                          className="h-7 gap-1 text-[10px] font-bold border cursor-pointer bg-background hover:bg-slate-50 shadow-sm text-primary"
                        >
                          <Wallet className="h-3.5 w-3.5" /> Record Payout
                        </Button>
                      </div>
                      <div className="text-xs space-y-3 pt-1">
                        <div className="flex justify-between border-b pb-1.5">
                          <span className="text-slate-600">Base Salary:</span>
                          <span className="font-bold text-slate-850">₹{t.baseSalary.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between border-b pb-1.5">
                          <span className="text-slate-600">TA/DA Allowances:</span>
                          <span className="text-muted-foreground font-semibold italic">Not applicable (In-office Role)</span>
                        </div>
                        <div className="flex justify-between font-black text-sm text-primary pt-2">
                          <span>Total Monthly Payout:</span>
                          <span>₹{t.baseSalary.toLocaleString()}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Recent Payment Transactions Ledger */}
              {t.payments && t.payments.length > 0 && (
                <Card className="shadow-sm border-border/70 mt-4">
                  <CardContent className="p-5 space-y-3">
                    <h4 className="font-bold text-sm text-slate-805">Recent Payment Transactions</h4>
                    {(() => {
                      const payoutColumns = [
                        {
                          key: "id",
                          header: "TXN ID",
                          cell: (p: any) => <span className="font-mono text-slate-500">{p.id}</span>
                        },
                        {
                          key: "date",
                          header: "Date Paid",
                          cell: (p: any) => <span className="font-mono text-[11px]">{formatDate(p.date)}</span>
                        },
                        {
                          key: "type",
                          header: "Type",
                          cell: (p: any) => <span className="font-semibold text-slate-700">{p.type}</span>
                        },
                        {
                          key: "amount",
                          header: "Amount Paid",
                          cell: (p: any) => <span className="font-semibold text-slate-800">₹{p.amount.toLocaleString()}</span>
                        },
                        {
                          key: "mode",
                          header: "Payment Mode",
                          align: "right" as const,
                          cell: (p: any) => <span className="text-muted-foreground">{p.mode}</span>
                        }
                      ];

                      return (
                        <DataTable
                          rows={t.payments}
                          hideCheckbox={true}
                          showSlNo={true}
                          columns={payoutColumns}
                        />
                      );
                    })()}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Tab 6: Payment Submission (Field Service Agent only) */}
          {t.designation === "Field Service Agent" && (
            <TabsContent value="submissions" className="mt-4">
              <div className="space-y-5">
                <Card className="shadow-sm">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3">
                      <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                        <HandCoins className="h-4 w-4 text-primary" /> Invoice Cash Submission Ledger
                      </h3>
                      
                      {/* Period Filter (Day-wise / Weekly / Monthly) */}
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-400 uppercase text-[9px]">Grouping period:</span>
                        <select
                          value={submissionPeriod}
                          onChange={(e) => setSubmissionPeriod(e.target.value as any)}
                          className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs font-semibold text-slate-755 cursor-pointer shadow-xs focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                          <option value="day">Day-wise Grouping</option>
                          <option value="week">Weekly-wise Grouping</option>
                          <option value="month">Monthly-wise Grouping</option>
                        </select>
                      </div>
                    </div>

                    {/* Financial Summary aggregates */}
                    <div className="grid grid-cols-3 gap-4 text-center text-xs">
                      <div className="p-3 border rounded-lg bg-slate-50/50">
                        <span className="text-[9px] uppercase font-bold text-slate-500 block">Total Cash Collected</span>
                        <span className="font-extrabold text-slate-800 text-sm">₹{(pendingCollectionsAmt + submittedCollectionsAmt).toLocaleString()}</span>
                      </div>
                      <div className="p-3 border rounded-lg bg-emerald-50/50 border-emerald-100">
                        <span className="text-[9px] uppercase font-bold text-emerald-600 block">Total Submitted to Office</span>
                        <span className="font-extrabold text-emerald-700 text-sm">₹{submittedCollectionsAmt.toLocaleString()}</span>
                      </div>
                      <div className="p-3 border rounded-lg bg-rose-50/50 border-rose-100">
                        <span className="text-[9px] uppercase font-bold text-rose-600 block">Total Due / Pending</span>
                        <span className="font-extrabold text-rose-700 text-sm">₹{pendingCollectionsAmt.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Grouped Ledger table */}
                    {groupedSubmissions.length > 0 ? (
                      (() => {
                        const submissionColumns = [
                          {
                            key: "period",
                            header: submissionPeriod === "day" ? "Date" : (submissionPeriod === "week" ? "Week Period" : "Month"),
                            cell: (row: any) => <span className="font-semibold text-slate-750">{submissionPeriod === "day" ? formatDate(row.period) : row.period}</span>
                          },
                          {
                            key: "collected",
                            header: "Billed Cash Collected",
                            cell: (row: any) => <span className="font-semibold text-slate-800">₹{row.collected.toLocaleString()}</span>
                          },
                          {
                            key: "submitted",
                            header: "Submitted to Office",
                            cell: (row: any) => <span className="font-semibold text-emerald-605">₹{row.submitted.toLocaleString()}</span>
                          },
                          {
                            key: "due",
                            header: "Pending Submission (Due)",
                            align: "right" as const,
                            cell: (row: any) => (
                              <span className={cn("font-bold font-mono", row.due > 0 ? "text-rose-600 animate-pulse" : "text-slate-400")}>
                                ₹{row.due.toLocaleString()}
                              </span>
                            )
                          }
                        ];

                        return (
                          <DataTable
                            rows={groupedSubmissions}
                            hideCheckbox={true}
                            showSlNo={true}
                            columns={submissionColumns}
                          />
                        );
                      })()
                    ) : (
                      <div className="text-muted-foreground text-xs italic text-center py-6 bg-slate-50 border rounded-lg">
                        No cash collections ledger data available.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}
        </Tabs>

        {/* Apply / Request Leave Dialog Form */}
        <Dialog open={isLeaveModalOpen} onOpenChange={setIsLeaveModalOpen}>
          <DialogContent className="sm:max-w-md bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-sm font-bold">Apply Leave / Update Attendance Status</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 p-4">
              <Field label="Leave Date" required>
                <Input
                  type="date"
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="h-10"
                />
              </Field>
              <Field label="Leave Category" required>
                <Select value={leaveType} onValueChange={setLeaveType}>
                  <SelectTrigger className="h-10 bg-background border shadow-sm">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sick Leave">Sick Leave</SelectItem>
                    <SelectItem value="Casual Leave">Casual Leave</SelectItem>
                    <SelectItem value="Earned Leave">Earned Leave</SelectItem>
                    <SelectItem value="Weekly Off">Weekly Off</SelectItem>
                    <SelectItem value="On Leave">Unpaid Leave</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Reason / Notes">
                <Input
                  placeholder="Reason for applying leave"
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                />
              </Field>
            </div>
            <div className="sticky bottom-0 mt-auto flex items-center justify-end gap-2 border-t bg-background p-4">
              <Button variant="outline" onClick={() => setIsLeaveModalOpen(false)}>Cancel</Button>
              <Button onClick={() => {
                if (!leaveDate) {
                  toast.error("Please select a date for the leave");
                  return;
                }
                const updated = rows.map((r) => {
                  if (r.id === t.id) {
                    const currentLeaves = r.leaves || [];
                    return {
                      ...r,
                      status: "On Leave" as const,
                      leaves: [...currentLeaves, { date: leaveDate, type: leaveType, reason: leaveReason, status: "Approved" }]
                    };
                  }
                  return r;
                });
                setRows(updated);
                localStorage.setItem("staff_list_data", JSON.stringify(updated));
                toast.success("Leave marked and attendance log updated!");
                setIsLeaveModalOpen(false);
                setLeaveDate("");
                setLeaveReason("");
              }}>Submit Leave</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Record Payroll Payout Dialog Form */}
        <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
          <DialogContent className="sm:max-w-md bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-sm font-bold">Record Payroll / Allowance Payment</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 p-4">
              <Field label="Payment Type" required>
                <Select value={paymentType} onValueChange={setPaymentType}>
                  <SelectTrigger className="h-10 bg-background border shadow-sm">
                    <SelectValue placeholder="Select Payment Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Salary">Monthly Base Salary</SelectItem>
                    <SelectItem value="Allowance">TA/DA Allowances</SelectItem>
                    <SelectItem value="Bonus">Performance Target Bonus</SelectItem>
                    <SelectItem value="Advance">Salary Advance Payout</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Amount to Pay (₹)" required>
                <Input
                  type="number"
                  placeholder="Amount in Rupees"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="h-10"
                />
              </Field>
              <Field label="Payment Mode" required>
                <Select value={paymentMode} onValueChange={setPaymentMode}>
                  <SelectTrigger className="h-10 bg-background border shadow-sm">
                    <SelectValue placeholder="Select Payment Mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bank Transfer">Direct Bank Transfer IMPS/NEFT</SelectItem>
                    <SelectItem value="UPI Transfer">Corporate UPI Transfer (GPay/PhonePe)</SelectItem>
                    <SelectItem value="Cash">Petty Cash Handover</SelectItem>
                    <SelectItem value="Cheque">Bank Cheque</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Transaction Reference / Notes">
                <Input
                  placeholder="TXN ID / Reference notes"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                />
              </Field>
            </div>
            <div className="sticky bottom-0 mt-auto flex items-center justify-end gap-2 border-t bg-background p-4">
              <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)}>Cancel</Button>
              <Button onClick={() => {
                if (!paymentAmount) {
                  toast.error("Please enter a payment amount");
                  return;
                }
                const updated = rows.map((r) => {
                  if (r.id === t.id) {
                    const currentPayments = r.payments || [];
                    return {
                      ...r,
                      payments: [...currentPayments, {
                        id: `TXN-${String(currentPayments.length + 1).padStart(3, "0")}`,
                        date: new Date().toISOString().split("T")[0],
                        type: paymentType,
                        amount: Number(paymentAmount),
                        mode: paymentMode,
                        notes: paymentNotes
                      }]
                    };
                  }
                  return r;
                });
                setRows(updated);
                localStorage.setItem("staff_list_data", JSON.stringify(updated));
                toast.success("Payment transaction recorded successfully!");
                setIsPaymentModalOpen(false);
                setPaymentAmount("");
                setPaymentNotes("");
              }}>Record Payment</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detailed Service Call Timeline & Spares Report Modal */}
        {activeDetailedService && (
          <Dialog open={true} onOpenChange={(open) => !open && setActiveDetailedService(null)}>
            <DialogContent className="sm:max-w-lg bg-card border-border overflow-hidden p-0">
              <DialogHeader className="p-4 border-b">
                <DialogTitle className="text-sm font-bold text-foreground flex items-center justify-between">
                  <span>Service Call Report: {activeDetailedService.id}</span>
                  <Badge 
                    className={cn(
                      "text-[9px] font-extrabold px-2 py-0.5",
                      activeDetailedService.status === "Completed" ? "bg-emerald-500 text-white" : "bg-blue-500 text-white"
                    )}
                  >
                    {activeDetailedService.status}
                  </Badge>
                </DialogTitle>
              </DialogHeader>

              <div className="p-5 space-y-4 max-h-[460px] overflow-y-auto">
                {/* Customer Details Block */}
                <div className="space-y-1 bg-muted/20 border p-3 rounded-lg text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-650">Billed Customer:</span>
                    <span className="font-bold text-slate-850">{activeDetailedService.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-650">Phone Number:</span>
                    <span className="font-medium text-slate-850">{activeDetailedService.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-650">Service Address:</span>
                    <span className="font-medium text-slate-850 text-right truncate max-w-[200px]" title={activeDetailedService.location}>
                      {activeDetailedService.location}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-1.5 mt-1">
                    <span className="font-semibold text-slate-650">Service Call Type:</span>
                    <span className="font-bold text-primary">{activeDetailedService.serviceType}</span>
                  </div>
                </div>

                {/* Service Timeline Audit */}
                <div className="space-y-2.5">
                  <h4 className="font-bold text-[10px] uppercase text-slate-400 tracking-wider">Service Timeline History</h4>
                  
                  <div className="space-y-3 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 pl-7 text-xs">
                    {/* Assigned */}
                    <div className="relative">
                      <div className="absolute -left-7 top-0.5 bg-blue-100 text-blue-700 h-5 w-5 rounded-full flex items-center justify-center border font-bold text-[9px]">
                        1
                      </div>
                      <div>
                        <span className="font-bold text-slate-800">Job Assigned to Agent</span>
                        <span className="text-[10px] text-muted-foreground block">Time: {activeDetailedService.assignedAt || "Not Logged"}</span>
                      </div>
                    </div>

                    {/* Started */}
                    <div className="relative">
                      <div className="absolute -left-7 top-0.5 bg-blue-100 text-blue-700 h-5 w-5 rounded-full flex items-center justify-center border font-bold text-[9px]">
                        2
                      </div>
                      <div>
                        <span className="font-bold text-slate-800">Agent Shift Travel Started</span>
                        <span className="text-[10px] text-muted-foreground block">Time: {activeDetailedService.startedAt || "Not Logged (Flexible)"}</span>
                      </div>
                    </div>

                    {/* Reached */}
                    <div className="relative">
                      <div className="absolute -left-7 top-0.5 bg-blue-100 text-blue-700 h-5 w-5 rounded-full flex items-center justify-center border font-bold text-[9px]">
                        3
                      </div>
                      <div>
                        <span className="font-bold text-slate-800">Reached Customer Site (GPS Location Verified)</span>
                        <span className="text-[10px] text-muted-foreground block">Time: {activeDetailedService.reachedAt || "Not Logged"}</span>
                      </div>
                    </div>

                    {/* Completed */}
                    <div className="relative">
                      <div className="absolute -left-7 top-0.5 bg-emerald-100 text-emerald-700 h-5 w-5 rounded-full flex items-center justify-center border font-bold text-[9px]">
                        4
                      </div>
                      <div>
                        <span className="font-bold text-slate-800">Service Task Completed</span>
                        <span className="text-[10px] text-muted-foreground block">Time: {activeDetailedService.completedAt || "Not Logged"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Uploaded Images & Spares Installed Block */}
                {activeDetailedService.status === "Completed" && (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {/* Media Image */}
                    <div className="space-y-1">
                      <span className="font-bold text-[9px] uppercase text-slate-400 block">Job Attachment</span>
                      <div className="h-28 border rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden relative group">
                        <FileCheck className="h-8 w-8 text-emerald-500 mb-1" />
                        <span className="absolute bottom-1 bg-black/60 text-white font-bold text-[8px] px-1 rounded">Before/After Image</span>
                      </div>
                    </div>

                    {/* Spares List */}
                    <div className="space-y-1 flex flex-col">
                      <span className="font-bold text-[9px] uppercase text-slate-400 block">Spares / Parts Installed</span>
                      <div className="border rounded-lg bg-slate-50 p-2 flex-grow overflow-y-auto space-y-1">
                        {activeDetailedService.sparesInstalled && activeDetailedService.sparesInstalled.length > 0 ? (
                          activeDetailedService.sparesInstalled.map((spare, index) => (
                            <div key={index} className="flex justify-between items-center border-b last:border-0 pb-1 text-[10px]">
                              <span className="truncate max-w-[80px] font-medium" title={spare.part}>{spare.part}</span>
                              <span className="font-bold text-slate-800">₹{spare.cost}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-muted-foreground text-[9px] italic text-center mt-3">No spare parts billed</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Payments & Office submissions */}
                <div className="space-y-1.5 border-t pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-650">Total Billing Amount:</span>
                    <span className="font-bold text-slate-800">₹{activeDetailedService.billingAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-650">Cash Collected by Agent:</span>
                    <span className="font-bold text-slate-800">₹{(activeDetailedService.cashCollected || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1.5">
                    <span className="font-bold text-slate-800">Office Submission Status:</span>
                    <span className={cn(
                      "font-extrabold text-[10px]",
                      activeDetailedService.submissionDate ? "text-emerald-600" : "text-rose-600"
                    )}>
                      {activeDetailedService.submissionDate 
                        ? `Submitted (${activeDetailedService.submissionDate})` 
                        : "Pending Office Submission"
                      }
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 border-t flex justify-end bg-muted/10">
                <Button size="sm" onClick={() => setActiveDetailedService(null)} className="cursor-pointer">
                  Dismiss
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Staff List"
      subtitle="Manage field technicians, sales managers, office boy and administrative staff profiles"
      actions={
        <AddDrawer
          title={editingRowId ? "Edit Staff Profile" : "Add Staff Member"}
          open={isOpen}
          onOpenChange={setIsOpen}
          onSave={handleSaveStaff}
          onCancel={handleCancelStaff}
          trigger={
            <Button 
              size="sm" 
              onClick={() => {
                // Clear fields for add scenario
                setFormName("");
                setFormPhone("");
                setFormEmail("");
                setFormDesignation("Field Service Agent");
                setFormZone("Bengaluru South");
                setFormSkills([]);
                setFormStatus("Available");
                setFormJoinDate("");
                setFormBaseSalary(25000);
                setFormShiftStart("");
                setFormShiftEnd("");
                setFormWorkingHours("");
                setFormWeekOffs("");
                setFormInstallationTarget("");
                setFormAmcTarget("");
                setFormNewLeadsTarget("");
                setFormDocs([]);
                setNewSkillText("");
                setEditingRowId(null);
                setIsOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Staff Member
            </Button>
          }
        >
          <Field label="Staff Member Name" required>
            <Input 
              placeholder="Full name" 
              value={formName} 
              onChange={(e) => setFormName(e.target.value)} 
            />
          </Field>
          
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone" required>
              <Input 
                placeholder="+91 98xxx xxxxx" 
                value={formPhone} 
                onChange={(e) => setFormPhone(e.target.value)} 
              />
            </Field>
            
            <Field label="Email Address">
              <Input 
                placeholder="name@company.com" 
                value={formEmail} 
                onChange={(e) => setFormEmail(e.target.value)} 
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Staff Type" required>
              <Select value={formStaffType} onValueChange={(val) => setFormStaffType(val as any)}>
                <SelectTrigger className="h-10 bg-background border shadow-sm">
                  <SelectValue placeholder="Select Staff Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Field Agent">Field Agent</SelectItem>
                  <SelectItem value="Office Staff">Office Staff</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Joining Date" required>
              <Input 
                type="date"
                value={formJoinDate}
                onChange={(e) => setFormJoinDate(e.target.value)}
                className="h-10"
              />
            </Field>
          </div>

          <div className="mt-3">
            <Field label="Designation" required>
              <Input 
                placeholder="e.g. Senior Field Engineer, Sales Manager" 
                value={formDesignation}
                onChange={(e) => setFormDesignation(e.target.value)}
                className="h-10"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-3">
            <Field label="Service Zone / Office Location" required>
              <Select value={formZone} onValueChange={setFormZone}>
                <SelectTrigger className="h-10 bg-background border shadow-sm">
                  <SelectValue placeholder="Select Location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bengaluru South">Bengaluru South</SelectItem>
                  <SelectItem value="Bengaluru North">Bengaluru North</SelectItem>
                  <SelectItem value="Hyderabad">Hyderabad</SelectItem>
                  <SelectItem value="Chennai">Chennai</SelectItem>
                  <SelectItem value="Kochi">Kochi</SelectItem>
                  <SelectItem value="Pune">Pune</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            {/* Display availability status ONLY in the edit scenario */}
            {editingRowId ? (
              <Field label="Availability Status" required>
                <Select value={formStatus} onValueChange={(val) => setFormStatus(val as any)}>
                  <SelectTrigger className="h-10 bg-background border shadow-sm">
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Available">Available</SelectItem>
                    <SelectItem value="Working">Working</SelectItem>
                    <SelectItem value="On Duty">On Duty</SelectItem>
                    <SelectItem value="Break">Break</SelectItem>
                    <SelectItem value="On Leave">On Leave</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3 mt-3">
            <Field label="Emergency Phone Number">
              <Input 
                placeholder="e.g. +91 99000 12345" 
                value={formEmergencyPhone} 
                onChange={(e) => setFormEmergencyPhone(e.target.value)} 
                className="h-10 text-xs bg-background"
              />
            </Field>

            <Field label="Address">
              <Input 
                placeholder="e.g. Indiranagar, Bengaluru" 
                value={formAddress} 
                onChange={(e) => setFormAddress(e.target.value)} 
                className="h-10 text-xs bg-background"
              />
            </Field>
          </div>

          {/* Shift Timings & Working Roster (Optional Section) */}
          <div className="space-y-3 p-4 border border-dashed rounded-lg bg-muted/10 border-primary/20 mt-3">
            <span className="font-bold text-slate-705 text-xs flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" /> Shift Timings & Working Roster
            </span>
            
            <div className="grid grid-cols-2 gap-3">
              <Field label="Shift Start Time (Optional)">
                <Input 
                  type="time" 
                  value={formShiftStart} 
                  onChange={(e) => setFormShiftStart(e.target.value)} 
                  className="h-9 text-xs"
                />
              </Field>
              
              <Field label="Shift End Time (Optional)">
                <Input 
                  type="time" 
                  value={formShiftEnd} 
                  onChange={(e) => setFormShiftEnd(e.target.value)} 
                  className="h-9 text-xs"
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Daily Working Hours (Optional)">
                <Input 
                  type="number" 
                  placeholder="e.g. 8" 
                  value={formWorkingHours} 
                  onChange={(e) => setFormWorkingHours(e.target.value)} 
                  className="h-9 text-xs"
                />
              </Field>
              
              <Field label="Monthly Week Offs (Optional)">
                <Input 
                  type="number" 
                  placeholder="e.g. 4" 
                  value={formWeekOffs} 
                  onChange={(e) => setFormWeekOffs(e.target.value)} 
                  className="h-9 text-xs"
                />
              </Field>
            </div>
          </div>


          
          {/* Redesigned Chipset-style Skills Input Field */}
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-slate-700 block">Expertise Skills Check (Chipset Input)</span>
            
            <div className="flex gap-2">
              <Input
                placeholder="Type skill & press Enter or click Add"
                value={newSkillText}
                onChange={(e) => setNewSkillText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSkillText();
                  }
                }}
                className="h-9 text-xs"
              />
              <Button
                type="button"
                onClick={handleAddSkillText}
                className="h-9 px-3 text-xs cursor-pointer bg-primary text-white"
              >
                Add
              </Button>
            </div>

            {/* Render selected skills as deletable badges (chips) */}
            {formSkills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-lg border bg-muted/15 min-h-[44px]">
                {formSkills.map((s) => (
                  <Badge key={s} className="bg-primary text-primary-foreground gap-1 pr-1 font-bold text-xs shadow-xs border-0">
                    {s}
                    <button
                      type="button"
                      onClick={() => setFormSkills(prev => prev.filter(x => x !== s))}
                      className="hover:bg-primary-foreground/20 rounded-full h-3.5 w-3.5 flex items-center justify-center font-bold text-[9px] cursor-pointer"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground text-xs italic p-2 border rounded-lg bg-slate-50">No expertise skills added yet.</div>
            )}
          </div>

          {/* Document Verification & Dropzone Uploader */}
          <div className="space-y-3 p-4 border-2 border-dashed rounded-xl bg-muted/10 border-primary/20 hover:border-primary/45 transition-colors">
            <span className="font-bold text-slate-750 text-xs flex items-center gap-1.5">
              <FileUp className="h-4 w-4 text-primary" />
              Verified ID Proof Attachments
            </span>

            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2">
                <Field label="Step 1: Select ID Document Type first" required>
                  <Select value={docTypeInput} onValueChange={setDocTypeInput}>
                    <SelectTrigger className="h-10 bg-background">
                      <SelectValue placeholder="Select Document Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Aadhaar Card">Aadhaar Card (UIDAI)</SelectItem>
                      <SelectItem value="PAN Card">PAN Card (Income Tax)</SelectItem>
                      <SelectItem value="Driving License">Driving License</SelectItem>
                      <SelectItem value="Corporate ID Card">Corporate ID Card</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="pt-1">
                <span className="text-[11px] font-medium text-slate-500 block mb-1">Step 2: Choose one or more files to attach</span>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-primary/20 rounded-lg py-5 px-4 bg-background hover:bg-primary/5 cursor-pointer transition-all duration-200 text-center group relative">
                  <FileUp className="h-7 w-7 text-primary/60 group-hover:text-primary mb-2 transition-colors" />
                  <span className="font-bold text-xs text-slate-800">Click to Select ID Documents</span>
                  <span className="text-[10px] text-muted-foreground mt-1 font-semibold">Supports multiple file selection (Aadhaar, PAN, DL, etc.)</span>
                  <input
                    type="file"
                    multiple
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        const newDocs: UploadedDoc[] = [];
                        for (let i = 0; i < e.target.files.length; i++) {
                          const file = e.target.files[i];
                          const sizeStr = file.size > 1024 * 1024 
                            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                            : `${Math.round(file.size / 1024)} KB`;
                          
                          newDocs.push({
                            type: docTypeInput,
                            name: file.name,
                            size: sizeStr
                          });
                        }
                        setFormDocs(prev => [...prev, ...newDocs]);
                        toast.success(`Attached ${e.target.files.length} document(s) successfully!`);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* List of uploaded documents */}
            {formDocs.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] uppercase font-extrabold text-slate-450 tracking-wider">Attached Documents ({formDocs.length})</span>
                  <button 
                    type="button" 
                    onClick={() => { setFormDocs([]); toast.success("All attachments cleared"); }}
                    className="text-[10px] text-rose-500 hover:text-rose-700 font-bold hover:underline"
                  >
                    Clear All
                  </button>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {formDocs.map((doc, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-background border rounded-lg p-2 text-xs shadow-2xs hover:shadow-xs transition-shadow">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 block text-[11px] leading-tight">{doc.type}</span>
                          <span className="text-[10px] text-muted-foreground truncate block">{doc.name}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-slate-400 font-mono bg-slate-50 px-1.5 py-0.5 rounded border">{doc.size}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(idx)}
                          className="text-rose-500 hover:text-rose-700 font-bold text-lg h-7 w-7 flex items-center justify-center rounded-full hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove attachment"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </AddDrawer>
      }
    >
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Staff Members" value={String(rows.length)} hint="Across branches" icon={Users} tone="primary" />
        <StatCard label="On Field Roster" value={String(rows.filter(r => r.designation === "Field Service Agent").length)} hint="Service agents" icon={Wrench} tone="info" />
        <StatCard label="SLA Compliance" value="94.6%" hint="Field performance" icon={CheckCircle2} tone="success" />
        <StatCard label="Overall CSAT" value="4.7 / 5" hint="Direct reviews" icon={Star} tone="warning" />
      </div>

      {/* Staff Category Tabs */}
      <div className="mt-5 inline-flex items-center gap-1 p-1 rounded-lg border bg-muted/40 shadow-2xs">
        <button
          onClick={() => setStaffCategoryFilter("all")}
          className={cn(
            "rounded-md px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer border-0",
            staffCategoryFilter === "all" 
              ? "bg-background text-slate-800 shadow-xs" 
              : "text-muted-foreground hover:text-slate-700 bg-transparent"
          )}
        >
          All Staff
        </button>
        <button
          onClick={() => setStaffCategoryFilter("field")}
          className={cn(
            "rounded-md px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer border-0",
            staffCategoryFilter === "field" 
              ? "bg-background text-slate-800 shadow-xs" 
              : "text-muted-foreground hover:text-slate-700 bg-transparent"
          )}
        >
          Field Agents
        </button>
        <button
          onClick={() => setStaffCategoryFilter("office")}
          className={cn(
            "rounded-md px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer border-0",
            staffCategoryFilter === "office" 
              ? "bg-background text-slate-800 shadow-xs" 
              : "text-muted-foreground hover:text-slate-700 bg-transparent"
          )}
        >
          Office / Sales / Manager
        </button>
      </div>

      {/* Filter bar */}
      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-2 min-w-[280px]">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, designation, skills, zone…"
                className="h-10 border-border/70 pl-9 text-xs bg-background"
              />
            </div>
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
          </div>

          <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
            <button
              onClick={() => setView("table")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                view === "table" ? "bg-primary text-primary-foreground font-bold" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              onClick={() => setView("grid")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                view === "grid" ? "bg-primary text-primary-foreground font-bold" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={() => {
            setStatusFilter("all");
            setDesignationFilter("all");
          }}
          cols={2}
        >
          <FilterField label="Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full border-border bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="working">Working</SelectItem>
                <SelectItem value="on duty">On Duty</SelectItem>
                <SelectItem value="break">Break</SelectItem>
                <SelectItem value="on leave">On Leave</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Role / Designation">
            <Select value={designationFilter} onValueChange={setDesignationFilter}>
              <SelectTrigger className="h-9 w-full border-border bg-background text-xs">
                <SelectValue placeholder="All Designations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Designations</SelectItem>
                {designations.map((d) => (
                  <SelectItem key={d} value={d.toLowerCase()}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* View content */}
      {view === "table" ? (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 w-12 font-semibold">SL.No.</th>
                  <th className="px-4 py-3 font-semibold">STAFF</th>
                  <th className="px-4 py-3 font-semibold">STAFF TYPE</th>
                  <th className="px-4 py-3 font-semibold">DESIGNATION</th>
                  <th className="px-4 py-3 font-semibold">JOINED DATE</th>
                  <th className="px-4 py-3 font-semibold">SHIFT</th>
                  <th className="px-4 py-3 font-semibold">STATUS</th>
                  <th className="px-4 py-3 text-right font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {paginatedStaff.map((t, idx) => {
                  const displayId = "STF-" + (1000 + parseInt(t.id.split("-")[1] || "1"));
                  
                  // Map staff type
                  const staffType = t.designation === "Field Service Agent" ? "Field Agent" : "Office Staff";
                  
                  // Map designation and department
                  let dispDesignation: string = t.designation;
                  let dispDepartment = "Operations";
                  
                  if (t.designation === "Field Service Agent") {
                    dispDepartment = "Service";
                    if (t.name === "Arjun Reddy") {
                      dispDesignation = "Senior Field Engineer";
                    } else if (t.name === "Fatima Sheikh") {
                      dispDesignation = "Field Engineer";
                    } else {
                      dispDesignation = "Field Technician";
                    }
                  } else if (t.designation === "Sales Manager") {
                    dispDesignation = "Sales Executive";
                    dispDepartment = "Sales";
                  } else if (t.designation === "Office Staff") {
                    if (t.name === "Rahul Menon") {
                      dispDesignation = "Branch Manager";
                      dispDepartment = "Management";
                    } else {
                      dispDesignation = "Service Coordinator";
                      dispDepartment = "Operations";
                    }
                  } else if (t.designation === "Support Specialist") {
                    dispDesignation = "Service Coordinator";
                    dispDepartment = "Operations";
                  }
                  
                  // Shift timings
                  const formatTime = (timeStr?: string) => {
                    if (!timeStr) return "";
                    const [h, m] = timeStr.split(":");
                    const hour = parseInt(h);
                    const ampm = hour >= 12 ? "PM" : "AM";
                    const dispHour = hour % 12 || 12;
                    const padHour = String(dispHour).padStart(2, "0");
                    return `${padHour}:${m} ${ampm}`;
                  };
                  
                  const shiftTimings = t.shiftStart && t.shiftEnd 
                    ? `${formatTime(t.shiftStart)} – ${formatTime(t.shiftEnd)}` 
                    : "09:00 AM – 06:00 PM";
                    
                  // Status mapping
                  const displayStatus = t.status === "On Leave" ? "On Leave" : "Active";
                  const statusTone: StatusTone = t.status === "On Leave" ? "warning" : "success";

                  return (
                    <tr key={t.id} className="border-b last:border-0 align-middle hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4 w-12 text-muted-foreground font-mono text-xs">
                        {String(startIndex + idx + 1).padStart(2, "0")}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                              {t.name.split(" ").map((n) => n[0]).join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-slate-800">{t.name}</div>
                            <div className="text-xs text-muted-foreground font-medium">
                              {displayId} • {t.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={cn(
                          "inline-block px-2.5 py-0.5 rounded font-semibold border text-[10px] uppercase shadow-2xs",
                          staffType === "Field Agent"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-purple-50 text-purple-700 border-purple-200"
                        )}>
                          {staffType}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div>
                          <div className="font-semibold text-slate-800">{dispDesignation}</div>
                          <div className="text-xs text-slate-600 font-medium">{dispDepartment}</div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-600 font-medium whitespace-nowrap">
                        {formatDate(t.joinDate)}
                      </td>
                      <td className="px-4 py-4 text-slate-600 font-medium whitespace-nowrap">
                        {shiftTimings}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge tone={statusTone}>{t.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                           <Button 
                             variant="outline" 
                             size="sm" 
                             asChild
                             className="h-8 cursor-pointer font-bold text-xs border rounded-lg text-slate-700 hover:bg-slate-50"
                           >
                             <Link to="/staff-list/$staffId" params={{ staffId: t.id }}>
                               View Profile
                             </Link>
                           </Button>
                          <Button 
                            variant="ghost"
                            size="icon" 
                            onClick={() => {
                              setFormName(t.name);
                              setFormPhone(t.phone);
                              setFormEmail(t.email);
                              setFormDesignation(t.designation);
                              setFormStaffType(t.staffType || (t.designation === "Field Service Agent" ? "Field Agent" : "Office Staff"));
                              setFormZone(t.zone);
                              setFormSkills(t.skills);
                              setFormStatus(t.status);
                              setFormJoinDate(t.joinDate || "");
                              setFormBaseSalary(t.baseSalary || 20000);
                              setFormShiftStart(t.shiftStart || "");
                              setFormShiftEnd(t.shiftEnd || "");
                              setFormWorkingHours(t.workingHours ? String(t.workingHours) : "");
                              setFormWeekOffs(t.weekOffs ? String(t.weekOffs) : "");
                              setFormInstallationTarget(t.installationTarget ? String(t.installationTarget) : "");
                              setFormAmcTarget(t.amcTarget ? String(t.amcTarget) : "");
                              setFormNewLeadsTarget(t.newLeadsTarget ? String(t.newLeadsTarget) : "");
                              setFormSalesTarget(t.salesTarget ? String(t.salesTarget) : "");
                              setFormDocs(t.documents || []);
                              setEditingRowId(t.id);
                              setIsOpen(true);
                            }}
                            className="h-8 w-8 text-slate-500 hover:text-primary cursor-pointer"
                            title="Edit Staff Member"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {paginatedStaff.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-muted-foreground">
                      No staff members found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paginatedStaff.map((t) => (
            <Card key={t.id} className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-[var(--shadow-glow)] transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-11 w-11">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {t.name.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 justify-between">
                      <div className="truncate font-semibold text-sm">{t.name}</div>
                      <StatusBadge tone={statusToneMap[t.status]}>
                        {t.status}
                      </StatusBadge>
                    </div>
                    <div className="mt-1">
                      <Badge variant="outline" className={cn("font-bold text-[9px] px-2 py-0.5 rounded-full border shadow-2xs", getDesignationBadgeClass(t.designation))}>
                        {t.designation}
                      </Badge>
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0" />{t.zone}</span>
                      <span className="inline-flex items-center gap-1.5"><PhoneCall className="h-3.5 w-3.5 shrink-0" />{t.phone}</span>
                      <span className="inline-flex items-center gap-1.5 text-slate-500"><Clock className="h-3.5 w-3.5 shrink-0" />Joined: {formatDate(t.joinDate)}</span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {t.skills.map((s) => (
                        <span key={s} className="rounded border bg-slate-105 px-1.5 py-0.5 text-[10px] font-medium text-slate-750">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-md border bg-muted/20 p-2.5 text-center text-xs flex justify-between items-center px-4">
                  <span className="text-[10px] uppercase font-bold text-slate-500">Verified ID Proofs:</span>
                  <span className="font-extrabold text-slate-800">{t.documents ? t.documents.length : 0} Uploaded</span>
                </div>

                <div className="mt-4 flex gap-2 items-center">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    asChild
                    className="flex-grow h-8 text-xs font-semibold cursor-pointer"
                  >
                    <Link to="/staff-list/$staffId" params={{ staffId: t.id }}>
                      View Details
                    </Link>
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => {
                      setFormName(t.name);
                      setFormPhone(t.phone);
                      setFormEmail(t.email);
                      setFormDesignation(t.designation);
                      setFormStaffType(t.staffType || (t.designation === "Field Service Agent" ? "Field Agent" : "Office Staff"));
                      setFormZone(t.zone);
                      setFormSkills(t.skills);
                      setFormStatus(t.status);
                      setFormJoinDate(t.joinDate || "");
                      setFormBaseSalary(t.baseSalary || 20000);
                      setFormShiftStart(t.shiftStart || "");
                      setFormShiftEnd(t.shiftEnd || "");
                      setFormWorkingHours(t.workingHours ? String(t.workingHours) : "");
                      setFormWeekOffs(t.weekOffs ? String(t.weekOffs) : "");
                      setFormInstallationTarget(t.installationTarget ? String(t.installationTarget) : "");
                      setFormAmcTarget(t.amcTarget ? String(t.amcTarget) : "");
                      setFormNewLeadsTarget(t.newLeadsTarget ? String(t.newLeadsTarget) : "");
                      setFormSalesTarget(t.salesTarget ? String(t.salesTarget) : "");
                      setFormDocs(t.documents || []);
                      setEditingRowId(t.id);
                      setIsOpen(true);
                    }}
                    className="h-8 w-8 text-slate-505 hover:text-primary cursor-pointer shrink-0 border rounded-md"
                    title="Edit Staff Member"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {paginatedStaff.length === 0 && (
            <div className="col-span-full p-10 text-center text-muted-foreground border rounded-lg">
              No staff members found
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-lg">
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

      {/* Document Live Preview Dialog Viewer */}
      {viewingDoc && (
        <DocumentLivePreviewDialog
          doc={viewingDoc.doc}
          staffName={viewingDoc.staffName}
          onClose={() => setViewingDoc(null)}
        />
      )}
    </AppShell>
  );
}

interface DocumentPreviewProps {
  doc: UploadedDoc;
  staffName: string;
  onClose: () => void;
}

function DocumentLivePreviewDialog({ doc, staffName, onClose }: DocumentPreviewProps) {
  return (
    <Dialog open={true} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md bg-card border-border overflow-hidden p-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="text-sm font-bold text-foreground">
            Document Viewer: {doc.type}
          </DialogTitle>
        </DialogHeader>
        <div className="p-6 bg-muted/20 flex flex-col items-center justify-center space-y-4 select-none">
          {doc.type === "Aadhaar Card" ? (
            /* Indian Aadhaar Card Template */
            <div className="w-[340px] h-[200px] rounded-lg border-2 border-emerald-600 bg-white p-3 shadow-md flex flex-col justify-between text-slate-800 font-sans relative overflow-hidden">
              {/* Header */}
              <div className="flex justify-between items-start border-b border-emerald-500 pb-1">
                <div className="text-[7px] text-emerald-850 font-bold leading-tight uppercase">
                  Government of India<br />
                  <span className="text-[5px] text-slate-505 font-medium leading-none">Unique Identification Authority of India</span>
                </div>
                <div className="text-[8px] font-black text-rose-600 tracking-wider">AADHAAR</div>
              </div>
              
              {/* Content */}
              <div className="flex gap-3 my-2 items-center flex-1">
                <div className="h-16 w-14 bg-slate-100 border border-slate-200 rounded flex flex-col items-center justify-center text-slate-400 relative overflow-hidden">
                  <UserCheck className="h-8 w-8 text-slate-350" />
                  <span className="text-[4px] text-center font-bold">VERIFIED</span>
                </div>
                <div className="text-[8px] space-y-1">
                  <div><strong className="text-slate-500 uppercase text-[6px]">Name:</strong> <span className="font-bold">{staffName}</span></div>
                  <div><strong className="text-slate-500 uppercase text-[6px]">DOB:</strong> <span className="font-medium">15/08/1992</span></div>
                  <div><strong className="text-slate-500 uppercase text-[6px]">Gender:</strong> <span className="font-medium">Male</span></div>
                </div>
              </div>

              {/* Number and Footer */}
              <div className="text-center border-t border-red-500 pt-1.5 flex flex-col items-center justify-center">
                <span className="font-mono text-base font-black tracking-widest text-slate-909 leading-none">
                  5291 8820 4019
                </span>
                <span className="text-[6px] font-bold text-emerald-700 mt-1 uppercase">AADHAAR - A common man's identity</span>
              </div>
            </div>
          ) : doc.type === "PAN Card" ? (
            /* Indian PAN Card Template */
            <div className="w-[340px] h-[200px] rounded-lg border-2 border-sky-700 bg-sky-50/50 p-3 shadow-md flex flex-col justify-between text-slate-800 font-sans relative overflow-hidden">
              {/* Header */}
              <div className="flex justify-between items-start border-b border-sky-600 pb-1.5">
                <div className="text-[8px] text-sky-900 font-bold leading-tight uppercase">
                  Income Tax Department<br />
                  <span className="text-[5px] text-slate-550 font-medium">Govt. of India</span>
                </div>
                <div className="text-[8px] font-black text-sky-855 tracking-wider">PAN CARD</div>
              </div>

              {/* Content */}
              <div className="flex gap-4 my-2 items-center flex-1">
                <div className="h-16 w-14 bg-slate-100 border border-slate-200 rounded flex flex-col items-center justify-center text-slate-400 relative overflow-hidden">
                  <ShieldCheck className="h-8 w-8 text-sky-600" />
                  <span className="text-[4px] text-center font-bold">VERIFIED</span>
                </div>
                <div className="text-[8px] space-y-1 flex-1">
                  <div><strong className="text-slate-500 uppercase text-[6px]">Full Name:</strong> <span className="font-bold uppercase">{staffName}</span></div>
                  <div><strong className="text-slate-500 uppercase text-[6px]">Father's Name:</strong> <span className="font-medium uppercase">K. Reddy</span></div>
                  <div><strong className="text-slate-505 uppercase text-[6px]">Date of Birth:</strong> <span className="font-medium">15/08/1992</span></div>
                </div>
              </div>

              {/* Card number & Signature */}
              <div className="flex justify-between items-center border-t border-sky-600 pt-1">
                <div className="space-y-0.5">
                  <span className="text-[6px] text-slate-555 block uppercase">Permanent Account Number</span>
                  <span className="font-mono text-sm font-black tracking-widest text-sky-909 leading-none">
                    BPARS9021A
                  </span>
                </div>
                <div className="h-6 w-16 bg-white border border-slate-250 flex items-center justify-center text-[5px] font-serif italic text-slate-655">
                  Signature Verified
                </div>
              </div>
            </div>
          ) : (
            /* Corporate ID Badge Template */
            <div className="w-[180px] h-[260px] rounded-xl border-2 border-primary bg-white p-4 shadow-md flex flex-col justify-between items-center text-slate-800 font-sans relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-10 bg-primary flex items-center justify-center">
                <span className="text-white text-xs font-black tracking-widest uppercase">NEXUS ERP</span>
              </div>
              <div className="mt-8 flex flex-col items-center text-center space-y-2">
                <div className="h-16 w-16 rounded-full border-2 border-slate-105 bg-slate-50 flex items-center justify-center overflow-hidden">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-primary/5 text-primary text-xl font-bold">
                      {staffName.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div>
                  <h3 className="font-bold text-xs text-slate-905">{staffName}</h3>
                  <span className="text-[9px] text-slate-550 font-bold block mt-0.5">{doc.type}</span>
                </div>
              </div>
              <div className="border-t w-full text-center pt-2 space-y-0.5 text-[8px] text-slate-555">
                <div>ATTACHMENT REF</div>
                <div className="font-bold text-slate-700 truncate">{doc.name}</div>
              </div>
            </div>
          )}
        </div>
        <div className="p-3 border-t flex justify-end gap-2 bg-muted/10">
          <Button size="sm" onClick={onClose} className="cursor-pointer">Close Document</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
