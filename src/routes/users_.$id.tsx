import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, type StatusTone, AddDrawer, Field } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  ChevronLeft,
  Calendar,
  Shield,
  Briefcase,
  Coins,
  MapPin,
  Clock,
  CheckCircle2,
  FileText,
  UserCheck,
  TrendingUp,
  AlertCircle,
  Truck,
  Download,
  DollarSign,
  Milestone,
  CheckSquare,
  Wrench,
  Percent,
  Package,
  Plus,
  Trash2,
  RotateCcw,
  Edit3,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/users_/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Employee Profile (${params.id}) — Service360` },
      { name: "description", content: "ERP Employee user account, accesses, attendance records, TA/DA, and service statistics." },
    ],
  }),
  component: StaffProfilePage,
});

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  status: "Active" | "Suspended" | "Pending";
  joinedDate: string;
  designation: string;
  phone: string;
  salary: {
    base: number;
    tada: number;
    fuelLiters: number;
    fuelRate: number;
  };
  attendance: {
    present: number;
    leavesTaken: number;
    leavesPending: number;
    medicalLeaves: number;
  };
  stats: {
    completedServices: number;
    transactions: number;
    pendingBills: number;
    pendingCash: number;
  };
}

// Database of mock employee details
const staffDatabase: Record<string, UserRecord> = {
  "USR-001": {
    id: "USR-001",
    name: "Anand Krishnan",
    email: "anand.k@service360.in",
    role: "Administrator",
    branch: "BLR-Main",
    status: "Active",
    joinedDate: "2024-03-15",
    designation: "Lead Systems Architect",
    phone: "9845012345",
    salary: { base: 85000, tada: 4500, fuelLiters: 40, fuelRate: 102 },
    attendance: { present: 22, leavesTaken: 1, leavesPending: 11, medicalLeaves: 2 },
    stats: { completedServices: 0, transactions: 154, pendingBills: 0, pendingCash: 0 }
  },
  "USR-002": {
    id: "USR-002",
    name: "Rajesh Gupta",
    email: "rajesh.g@service360.in",
    role: "Branch Manager",
    branch: "HYD-Regional",
    status: "Active",
    joinedDate: "2024-06-10",
    designation: "Hyderabad Branch Director",
    phone: "9876543211",
    salary: { base: 65000, tada: 8500, fuelLiters: 60, fuelRate: 108 },
    attendance: { present: 21, leavesTaken: 2, leavesPending: 9, medicalLeaves: 1 },
    stats: { completedServices: 18, transactions: 92, pendingBills: 3, pendingCash: 12000 }
  },
  "USR-003": {
    id: "USR-003",
    name: "Meera Nair",
    email: "meera.n@service360.in",
    role: "Sales Executive",
    branch: "BLR-Main",
    status: "Active",
    joinedDate: "2025-01-08",
    designation: "Key Accounts Consultant",
    phone: "9876543212",
    salary: { base: 35000, tada: 12000, fuelLiters: 80, fuelRate: 102 },
    attendance: { present: 23, leavesTaken: 0, leavesPending: 14, medicalLeaves: 0 },
    stats: { completedServices: 0, transactions: 48, pendingBills: 5, pendingCash: 4500 }
  },
  "USR-004": {
    id: "USR-004",
    name: "Vikram Malhotra",
    email: "vikram.m@service360.in",
    role: "Service Technician",
    branch: "CHN-Regional",
    status: "Active",
    joinedDate: "2024-09-01",
    designation: "Senior HVAC Service Engineer",
    phone: "9876543213",
    salary: { base: 28000, tada: 14500, fuelLiters: 110, fuelRate: 104 },
    attendance: { present: 20, leavesTaken: 3, leavesPending: 6, medicalLeaves: 3 },
    stats: { completedServices: 54, transactions: 12, pendingBills: 1, pendingCash: 8500 }
  },
  "USR-005": {
    id: "USR-005",
    name: "Priya Sharma",
    email: "priya.s@service360.in",
    role: "Accounts",
    branch: "BLR-Main",
    status: "Active",
    joinedDate: "2024-11-20",
    designation: "Senior Controller of Audits",
    phone: "9876543214",
    salary: { base: 45000, tada: 2500, fuelLiters: 30, fuelRate: 102 },
    attendance: { present: 22, leavesTaken: 1, leavesPending: 12, medicalLeaves: 1 },
    stats: { completedServices: 0, transactions: 280, pendingBills: 0, pendingCash: 0 }
  },
  "USR-006": {
    id: "USR-006",
    name: "Suresh Pillai",
    email: "suresh.p@service360.in",
    role: "Support Agent",
    branch: "HYD-Regional",
    status: "Suspended",
    joinedDate: "2024-02-18",
    designation: "Customer Desk Representative",
    phone: "9876543215",
    salary: { base: 24000, tada: 1200, fuelLiters: 20, fuelRate: 108 },
    attendance: { present: 0, leavesTaken: 15, leavesPending: 3, medicalLeaves: 5 },
    stats: { completedServices: 0, transactions: 0, pendingBills: 0, pendingCash: 0 }
  },
  "USR-007": {
    id: "USR-007",
    name: "Kiran Patil",
    email: "kiran.p@service360.in",
    role: "Sales Executive",
    branch: "Van-01",
    status: "Pending",
    joinedDate: "2026-07-01",
    designation: "Junior CRM Specialist",
    phone: "9876543216",
    salary: { base: 22000, tada: 3500, fuelLiters: 45, fuelRate: 102 },
    attendance: { present: 24, leavesTaken: 0, leavesPending: 15, medicalLeaves: 0 },
    stats: { completedServices: 0, transactions: 2, pendingBills: 1, pendingCash: 1500 }
  }
};

interface ServiceTask {
  id: string;
  customer: string;
  type: string;
  priority: string;
  status: string;
  date: string;
  invoiceId?: string;
  invoiceAmount?: number;
  cashCollected?: number;
  handoverStatus?: "Pending Handover" | "Handover Confirmed" | "N/A";
}

const initialAssignedTasks: ServiceTask[] = [
  { id: "SR-10199", customer: "Acme Manufacturing", type: "HVAC quarterly maintenance", priority: "Medium", status: "Completed", date: "2026-07-28", invoiceId: "INV-8021", invoiceAmount: 4500, cashCollected: 4500, handoverStatus: "Handover Confirmed" },
  { id: "SR-10203", customer: "Green Valley Apts", type: "RO Purifier setup installation", priority: "High", status: "Completed", date: "2026-07-29", invoiceId: "INV-8024", invoiceAmount: 8500, cashCollected: 8500, handoverStatus: "Pending Handover" },
  { id: "SR-10212", customer: "Blue Star Hotels", type: "Compressor leakage fix check", priority: "Critical", status: "Assigned", date: "2026-08-02", invoiceId: "INV-8028", invoiceAmount: 12000, cashCollected: 0, handoverStatus: "N/A" },
  { id: "SR-10218", customer: "Metro Residency", type: "Water filter preventive inspection", priority: "Low", status: "In Transit", date: "2026-08-03", invoiceId: "INV-8031", invoiceAmount: 1500, cashCollected: 0, handoverStatus: "N/A" }
];

// Mock role permissions reference
const rolePermissions: Record<string, string[]> = {
  "Administrator": ["View Leads & Accounts", "Create & Edit CRM Leads", "Convert Leads to Accounts", "Approve Quotation Discounts", "View Inventory & Stock Levels", "Adjust Inventory Quantities", "Schedule Dispatch Calls", "Configure Warehouses", "View Payments & ledger", "Approve Staff Claims", "Generate Tax Invoices", "Issue Payments Refunds", "Manage User Access", "Manage System Masters", "Inspect Audit Trail Logs", "Modify ERP Settings"],
  "Branch Manager": ["View Leads & Accounts", "Create & Edit CRM Leads", "Convert Leads to Accounts", "View Inventory & Stock Levels", "Adjust Inventory Quantities", "Schedule Dispatch Calls", "Configure Warehouses", "View Payments & ledger", "Approve Staff Claims", "Generate Tax Invoices", "Manage User Access", "Manage System Masters"],
  "Sales Executive": ["View Leads & Accounts", "Create & Edit CRM Leads", "Convert Leads to Accounts", "View Inventory & Stock Levels", "Generate Tax Invoices"],
  "Service Technician": ["View Inventory & Stock Levels", "Schedule Dispatch Calls", "Check Parts Availability"],
  "Accounts": ["View Inventory & Stock Levels", "View Payments & ledger", "Approve Staff Claims", "Generate Tax Invoices", "Issue Payments Refunds"],
  "Support Agent": ["View Leads & Accounts", "View Inventory & Stock Levels", "Schedule Dispatch Calls"]
};

// Mock Attendance check-in logs
const mockAttendanceLogs = [
  { date: "2026-07-27", checkIn: "09:12 AM", checkOut: "06:05 PM", hours: "8.8 hrs", status: "Present" },
  { date: "2026-07-28", checkIn: "08:58 AM", checkOut: "06:12 PM", hours: "9.2 hrs", status: "Present" },
  { date: "2026-07-29", checkIn: "09:05 AM", checkOut: "05:55 PM", hours: "8.8 hrs", status: "Present" },
  { date: "2026-07-30", checkIn: "09:15 AM", checkOut: "06:00 PM", hours: "8.7 hrs", status: "Present" },
  { date: "2026-07-31", checkIn: "09:01 AM", checkOut: "06:02 PM", hours: "9.0 hrs", status: "Present" }
];

function StatBlock({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  hint: string;
  icon: any;
  tone?: "primary" | "success" | "warning" | "info" | "destructive";
}) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    destructive: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  };
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground truncate">{label}</div>
            <div className="mt-1 text-2xl font-bold tracking-tight">{value}</div>
            <div className="mt-0.5 text-[10px] text-muted-foreground">{hint}</div>
          </div>
          <div className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", iconTones[tone])}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StaffProfilePage() {
  const { id } = Route.useParams();
  const router = useRouter();

  // Load target staff info with localStorage persistence
  const [staff, setStaff] = useState<UserRecord>(() => {
    if (typeof window === "undefined") {
      return staffDatabase[id] || {
        id: id,
        name: "Staff Employee",
        email: "N/A",
        role: "Support Agent",
        branch: "BLR-Main",
        status: "Active" as const,
        joinedDate: "2024-03-01",
        designation: "ERP Support Assistant",
        phone: "90000 12345",
        salary: { base: 24000, tada: 1500, fuelLiters: 30, fuelRate: 102 },
        attendance: { present: 22, leavesTaken: 1, leavesPending: 10, medicalLeaves: 1 },
        stats: { completedServices: 0, transactions: 0, pendingBills: 0, pendingCash: 0 }
      };
    }
    const saved = localStorage.getItem(`staff_profile_${id}`);
    if (saved) return JSON.parse(saved);
    return staffDatabase[id] || {
      id: id,
      name: "Staff Employee",
      email: "N/A",
      role: "Support Agent",
      branch: "BLR-Main",
      status: "Active" as const,
      joinedDate: "2024-03-01",
      designation: "ERP Support Assistant",
      phone: "90000 12345",
      salary: { base: 24000, tada: 1500, fuelLiters: 30, fuelRate: 102 },
      attendance: { present: 22, leavesTaken: 1, leavesPending: 10, medicalLeaves: 1 },
      stats: { completedServices: 0, transactions: 0, pendingBills: 0, pendingCash: 0 }
    };
  });

  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPassword, setFormPassword] = useState("P@ssword123");
  const [formRole, setFormRole] = useState("");
  const [formBranch, setFormBranch] = useState("");
  const [formStatus, setFormStatus] = useState<UserRecord["status"]>("Active");
  const [formDesignation, setFormDesignation] = useState("");
  const [formJoinedDate, setFormJoinedDate] = useState("");
  const [formSalaryBase, setFormSalaryBase] = useState(0);
  const [formSalaryTada, setFormSalaryTada] = useState(0);
  const [formSalaryFuelLiters, setFormSalaryFuelLiters] = useState(0);
  const [formSalaryFuelRate, setFormSalaryFuelRate] = useState(0);

  const handleStartEdit = () => {
    setFormName(staff.name);
    setFormEmail(staff.email);
    setFormPhone(staff.phone);
    setFormPassword("P@ssword123");
    setFormRole(staff.role);
    setFormBranch(staff.branch);
    setFormStatus(staff.status);
    setFormDesignation(staff.designation);
    setFormJoinedDate(staff.joinedDate);
    setFormSalaryBase(staff.salary.base);
    setFormSalaryTada(staff.salary.tada);
    setFormSalaryFuelLiters(staff.salary.fuelLiters);
    setFormSalaryFuelRate(staff.salary.fuelRate);
    setIsEditDrawerOpen(true);
  };

  const handleSaveProfile = () => {
    if (!formName.trim() || !formEmail.trim() || !formPhone.trim()) {
      toast.error("Name, Email, and Phone are required.");
      return;
    }

    const updatedStaff: UserRecord = {
      ...staff,
      name: formName.trim(),
      email: formEmail.trim(),
      phone: formPhone.trim(),
      role: formRole,
      branch: formBranch,
      status: formStatus,
      designation: formDesignation.trim(),
      joinedDate: formJoinedDate,
      salary: {
        base: Number(formSalaryBase) || 0,
        tada: Number(formSalaryTada) || 0,
        fuelLiters: Number(formSalaryFuelLiters) || 0,
        fuelRate: Number(formSalaryFuelRate) || 0,
      }
    };

    setStaff(updatedStaff);
    localStorage.setItem(`staff_profile_${id}`, JSON.stringify(updatedStaff));

    const savedUsersStr = localStorage.getItem("service360_users");
    if (savedUsersStr) {
      try {
        const usersList: any[] = JSON.parse(savedUsersStr);
        const updatedUsersList = usersList.map((u) => {
          if (u.id === id) {
            return {
              ...u,
              name: formName.trim(),
              email: formEmail.trim(),
              role: formRole,
              branch: formBranch,
              status: formStatus,
            };
          }
          return u;
        });
        localStorage.setItem("service360_users", JSON.stringify(updatedUsersList));
      } catch (err) {
        console.error("Error updating service360_users", err);
      }
    }

    setIsEditDrawerOpen(false);
    toast.success("Staff profile updated successfully!");
  };
  
  // Load tasks list from localStorage
  const [tasks, setTasks] = useState<ServiceTask[]>(() => {
    if (typeof window === "undefined") return initialAssignedTasks;
    const saved = localStorage.getItem(`staff_tasks_${id}`);
    return saved ? JSON.parse(saved) : initialAssignedTasks;
  });

  // Filter states
  const [statusFilter, setStatusFilter] = useState("all"); // "all", "open", "completed"
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const handleConfirmHandover = (taskId: string) => {
    const updated = tasks.map((t) => {
      if (t.id === taskId) {
        return { ...t, handoverStatus: "Handover Confirmed" as const };
      }
      return t;
    });
    setTasks(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`staff_tasks_${id}`, JSON.stringify(updated));
    }
    toast.success(`Cash handover confirmed for ticket ${taskId}!`);
  };

  // Filtered Tasks list
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // 1. Status Filter
      if (statusFilter === "open" && t.status === "Completed") return false;
      if (statusFilter === "completed" && t.status !== "Completed") return false;

      // 2. Date Filter
      if (startDate && new Date(t.date).getTime() < new Date(startDate).getTime()) return false;
      if (endDate && new Date(t.date).getTime() > new Date(endDate).getTime()) return false;

      return true;
    });
  }, [tasks, statusFilter, startDate, endDate]);

  const stats = useMemo(() => {
    const completedCount = tasks.filter(t => t.status === "Completed").length;
    const pendingCashTotal = tasks
      .filter(t => t.handoverStatus === "Pending Handover")
      .reduce((sum, t) => sum + (t.cashCollected || 0), 0);
    return { completedCount, pendingCashTotal };
  }, [tasks]);

  // Load custom permissions from localStorage, falling back to role template
  const [permissions, setPermissions] = useState<string[]>(() => {
    if (typeof window === "undefined") return rolePermissions[staff.role] || [];
    const saved = localStorage.getItem(`staff_permissions_${id}`);
    if (saved) return JSON.parse(saved);
    return rolePermissions[staff.role] || [];
  });

  // Keep permissions synced if the role changes during profile edit
  useEffect(() => {
    const saved = localStorage.getItem(`staff_permissions_${id}`);
    if (!saved) {
      setPermissions(rolePermissions[staff.role] || []);
    }
  }, [staff.role, id]);

  const handleTogglePermission = (perm: string) => {
    setPermissions(prev => {
      const updated = prev.includes(perm)
        ? prev.filter(p => p !== perm)
        : [...prev, perm];
      localStorage.setItem(`staff_permissions_${id}`, JSON.stringify(updated));
      return updated;
    });
    toast.success(`Permission updated.`);
  };

  const handleRestoreDefaultPermissions = () => {
    const defaults = rolePermissions[staff.role] || [];
    setPermissions(defaults);
    localStorage.setItem(`staff_permissions_${id}`, JSON.stringify(defaults));
    toast.info(`Restored default permissions for the ${staff.role} role template.`);
  };

  const fuelTotal = staff.salary.fuelLiters * staff.salary.fuelRate;
  const earningsTotal = staff.salary.base + staff.salary.tada + fuelTotal;

  const statusToneMap: Record<string, StatusTone> = {
    Active: "success",
    Pending: "warning",
    Suspended: "destructive"
  };

  // catalog items reference for assignment drop down
  const catalogItems = [
    { id: "AP-X7", name: "AquaPure RO Purifier X7", sku: "AP-X7" },
    { id: "SM-5K", name: "SolarMax 5kW Panel Kit", sku: "SM-5K" },
    { id: "GE-4MD", name: "GuardEye 4MP Dome Camera", sku: "GE-4MD" },
    { id: "CB-2T", name: "CoolBreeze 2 Ton Split AC", sku: "CB-2T" },
    { id: "MS-USP", name: "MediScan Ultrasound Pro", sku: "MS-USP" },
    { id: "PS-5K", name: "PowerSafe 5KVA UPS", sku: "PS-5K" },
    { id: "AP-MEM-75", name: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75" }
  ];

  // Load/manage spare parts assigned to this staff member
  const [assignedParts, setAssignedParts] = useState<{ id: string; name: string; sku: string; quantity: number }[]>(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem(`staff_parts_${id}`);
    if (saved) return JSON.parse(saved);
    
    // Default initial spare parts for USR-004 (Technician)
    if (id === "USR-004") {
      return [
        { id: "AP-X7", name: "AquaPure RO Purifier X7", sku: "AP-X7", quantity: 3 },
        { id: "GE-4MD", name: "GuardEye 4MP Dome Camera", sku: "GE-4MD", quantity: 8 },
        { id: "AP-MEM-75", name: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75", quantity: 15 }
      ];
    }
    return [];
  });

  const [selectedPartId, setSelectedPartId] = useState("");
  const [assignQty, setAssignQty] = useState<number>(1);

  const handleAssignPart = () => {
    if (!selectedPartId) {
      toast.error("Please select a spare part to assign.");
      return;
    }
    const catalogItem = catalogItems.find(item => item.id === selectedPartId);
    if (!catalogItem) return;

    let updated = [...assignedParts];
    const existingIdx = updated.findIndex(p => p.id === catalogItem.id);
    if (existingIdx >= 0) {
      updated[existingIdx].quantity += Number(assignQty);
    } else {
      updated.push({
        id: catalogItem.id,
        name: catalogItem.name,
        sku: catalogItem.sku,
        quantity: Number(assignQty)
      });
    }

    setAssignedParts(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`staff_parts_${id}`, JSON.stringify(updated));
    }
    setSelectedPartId("");
    setAssignQty(1);
    toast.success(`Assigned ${assignQty}x ${catalogItem.name} to ${staff.name}`);
  };

  const [revertingPart, setRevertingPart] = useState<{ id: string; name: string; sku: string; quantity: number } | null>(null);
  const [revertQty, setRevertQty] = useState<number>(1);

  const handleInitiateRevert = (part: typeof assignedParts[0]) => {
    setRevertingPart(part);
    setRevertQty(1);
  };

  const handleConfirmRevert = () => {
    if (!revertingPart) return;
    if (revertQty <= 0 || revertQty > revertingPart.quantity) {
      toast.error(`Please select a valid quantity between 1 and ${revertingPart.quantity}`);
      return;
    }

    const updated = assignedParts.map(p => {
      if (p.id === revertingPart.id) {
        return { ...p, quantity: p.quantity - revertQty };
      }
      return p;
    }).filter(p => p.quantity > 0);

    setAssignedParts(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`staff_parts_${id}`, JSON.stringify(updated));
    }
    toast.success(`Successfully returned ${revertQty} units of ${revertingPart.name} to office inventory.`);
    setRevertingPart(null);
  };

  const handleUpdatePartQty = (partId: string, newQty: number) => {
    if (newQty <= 0) {
      return;
    }
    const updated = assignedParts.map(p => p.id === partId ? { ...p, quantity: newQty } : p);
    setAssignedParts(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`staff_parts_${id}`, JSON.stringify(updated));
    }
    toast.success("Quantity updated.");
  };

  return (
    <AppShell
      title={`Staff Profile — ${staff.name}`}
      subtitle={`Employee ID: ${staff.id} | System Role: ${staff.role}`}
      actions={
        <Button size="sm" onClick={handleStartEdit} className="cursor-pointer gap-1">
          <Edit3 className="h-4 w-4" />
          Edit Profile
        </Button>
      }
    >
      <Link
        to="/users"
        className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors mb-3 cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" /> Back to Staff Registry
      </Link>
      {/* Header Profile Overview Card */}
      <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-gradient-to-r from-card via-card to-muted/20">
        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-primary/20 shadow-sm">
                <AvatarFallback className="bg-primary/10 text-primary font-extrabold text-xl">
                  {staff.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-foreground">{staff.name}</h1>
                  <StatusBadge tone={statusToneMap[staff.status] || "muted"}>
                    {staff.status}
                  </StatusBadge>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-primary" /> {staff.designation}
                  </span>
                  <span className="flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-primary" /> {staff.role}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" /> Branch: {staff.branch}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground/80 mt-1 flex flex-wrap items-center gap-3">
                  <span>Joined: <span className="font-semibold text-foreground">{staff.joinedDate}</span></span>
                  <span>Contact: <span className="font-semibold text-foreground">+91 {staff.phone}</span></span>
                  <span>Email: <span className="font-semibold text-foreground">{staff.email}</span></span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Stats Block */}
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBlock
          label="Services / Deliveries Completed"
          value={String(stats.completedCount || staff.stats.completedServices)}
          hint="Completed work assignments"
          icon={CheckCircle2}
          tone="success"
        />
        <StatBlock
          label="Billed Pending Collection"
          value={`₹${stats.pendingCashTotal.toLocaleString("en-IN")}`}
          hint={`${tasks.filter(t => t.handoverStatus === "Pending Handover").length} pending cash submissions`}
          icon={FileText}
          tone="warning"
        />
        <StatBlock
          label="Logged Audit Transactions"
          value={String(staff.stats.transactions)}
          hint="Total audit operations logged"
          icon={TrendingUp}
          tone="primary"
        />
        <StatBlock
          label="Pending Cash Submission"
          value={`₹${stats.pendingCashTotal.toLocaleString("en-IN")}`}
          hint="Cash in hand waiting office handover confirmation"
          icon={Coins}
          tone={stats.pendingCashTotal > 0 ? "destructive" : "success"}
        />
      </div>

      {/* Tab Panels */}
      <Tabs defaultValue="permissions" className="mt-4">
        <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none bg-muted/40 border border-border/60">
          <TabsTrigger value="permissions" className="gap-2 text-xs font-semibold px-3">
            <Shield className="h-4 w-4" />
            Security & Access Permissions
          </TabsTrigger>
          <TabsTrigger value="salary" className="gap-2 text-xs font-semibold px-3">
            <DollarSign className="h-4 w-4" />
            Salary & TA/DA Allowance
          </TabsTrigger>
          <TabsTrigger value="attendance" className="gap-2 text-xs font-semibold px-3">
            <Clock className="h-4 w-4" />
            Attendance & Leaves
          </TabsTrigger>
          <TabsTrigger value="services" className="gap-2 text-xs font-semibold px-3">
            <Wrench className="h-4 w-4" />
            Assigned Service Tickets
          </TabsTrigger>
          <TabsTrigger value="spareparts" className="gap-2 text-xs font-semibold px-3">
            <Package className="h-4 w-4" />
            Spare Parts Handheld
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: SECURITY PERMISSIONS */}
        <TabsContent value="permissions" className="space-y-0 mt-4">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3.5">
              <div>
                <h3 className="font-bold text-sm text-foreground">Role-Based System Access (RBAC)</h3>
                <p className="text-xs text-muted-foreground">List of ERP system accesses authorized for this user. Toggles save automatically.</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRestoreDefaultPermissions}
                className="text-xs font-bold gap-1 cursor-pointer"
              >
                Reset to {staff.role} Defaults
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Category 1: CRM & Sales */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider">CRM & Sales</h4>
                <div className="space-y-2">
                  {[
                    "View Leads & Accounts",
                    "Create & Edit CRM Leads",
                    "Convert Leads to Accounts",
                    "Approve Quotation Discounts"
                  ].map((perm) => (
                    <div key={perm} className="flex items-center justify-between p-3 rounded-lg border bg-muted/10">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-semibold text-foreground/90 block">{perm}</span>
                      </div>
                      <Switch
                        checked={permissions.includes(perm)}
                        onCheckedChange={() => handleTogglePermission(perm)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Category 2: Operations & Inventory */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Operations & Inventory</h4>
                <div className="space-y-2">
                  {[
                    "View Inventory & Stock Levels",
                    "Adjust Inventory Quantities",
                    "Schedule Dispatch Calls",
                    "Configure Warehouses",
                    "Check Parts Availability"
                  ].map((perm) => (
                    <div key={perm} className="flex items-center justify-between p-3 rounded-lg border bg-muted/10">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-semibold text-foreground/90 block">{perm}</span>
                      </div>
                      <Switch
                        checked={permissions.includes(perm)}
                        onCheckedChange={() => handleTogglePermission(perm)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Category 3: Finance & Claims */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Finance & Claims</h4>
                <div className="space-y-2">
                  {[
                    "View Payments & ledger",
                    "Approve Staff Claims",
                    "Generate Tax Invoices",
                    "Issue Payments Refunds"
                  ].map((perm) => (
                    <div key={perm} className="flex items-center justify-between p-3 rounded-lg border bg-muted/10">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-semibold text-foreground/90 block">{perm}</span>
                      </div>
                      <Switch
                        checked={permissions.includes(perm)}
                        onCheckedChange={() => handleTogglePermission(perm)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Category 4: System Administration */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">System Administration</h4>
                <div className="space-y-2">
                  {[
                    "Manage User Access",
                    "Manage System Masters",
                    "Inspect Audit Trail Logs",
                    "Modify ERP Settings"
                  ].map((perm) => (
                    <div key={perm} className="flex items-center justify-between p-3 rounded-lg border bg-muted/10">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-semibold text-foreground/90 block">{perm}</span>
                      </div>
                      <Switch
                        checked={permissions.includes(perm)}
                        onCheckedChange={() => handleTogglePermission(perm)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 2: SALARY & TA/DA ALLOWANCE */}
        <TabsContent value="salary" className="space-y-0 mt-4">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-sm text-foreground">Salary Structure & Reimbursements</h3>
                <p className="text-xs text-muted-foreground">Log of monthly base payouts, travel allowances (TA/DA), and fuel details.</p>
              </div>
              <Badge variant="outline" className="text-xs font-bold bg-primary/10 text-primary border-primary/30 py-1 px-3">
                Total Cost-to-Company (CTC): ₹{earningsTotal.toLocaleString("en-IN")}/mo
              </Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {/* Base Salary */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-muted-foreground">
                  <span>BASE PAY</span>
                  <DollarSign className="h-4 w-4 text-primary" />
                </div>
                <div className="text-2xl font-black text-foreground">₹{staff.salary.base.toLocaleString("en-IN")}</div>
                <p className="text-[10px] text-muted-foreground">Billed basic monthly bank payout</p>
              </div>

              {/* Travel Reimbursements */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-muted-foreground">
                  <span>TA / DA PAYOUT</span>
                  <Milestone className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-black text-foreground">₹{staff.salary.tada.toLocaleString("en-IN")}</div>
                <p className="text-[10px] text-muted-foreground">Consolidated local travel/daily allowance</p>
              </div>

              {/* Fuel Allowance */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-muted-foreground">
                  <span>FUEL REIMBURSEMENT</span>
                  <Truck className="h-4 w-4 text-amber-600" />
                </div>
                <div className="text-2xl font-black text-foreground">₹{fuelTotal.toLocaleString("en-IN")}</div>
                <p className="text-[10px] text-muted-foreground">{staff.salary.fuelLiters} liters allocated @ ₹{staff.salary.fuelRate}/ltr</p>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 3: ATTENDANCE & LEAVES */}
        <TabsContent value="attendance" className="space-y-0 mt-4 grid gap-4 md:grid-cols-3">
          {/* Summary stats */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card p-5 space-y-4">
            <div>
              <h3 className="font-bold text-sm text-foreground">Attendance & Leaves</h3>
              <p className="text-xs text-muted-foreground">Current monthly leave balance breakdown.</p>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center border-b pb-1.5">
                <span className="text-muted-foreground">Total Present Days:</span>
                <span className="font-bold text-foreground">{staff.attendance.present} Days</span>
              </div>
              <div className="flex justify-between items-center border-b pb-1.5">
                <span className="text-muted-foreground">Leaves Taken this Month:</span>
                <span className="font-bold text-amber-600">{staff.attendance.leavesTaken} Days</span>
              </div>
              <div className="flex justify-between items-center border-b pb-1.5">
                <span className="text-muted-foreground">Casual Leaves Pending:</span>
                <span className="font-bold text-primary">{staff.attendance.leavesPending} Days</span>
              </div>
              <div className="flex justify-between items-center pb-1.5">
                <span className="text-muted-foreground">Approved Sick/Medical Leaves:</span>
                <span className="font-bold text-foreground">{staff.attendance.medicalLeaves} Days</span>
              </div>
            </div>
          </Card>

          {/* Activity check-in list */}
          <Card className="md:col-span-2 border-border/70 shadow-[var(--shadow-elegant)] bg-card overflow-hidden">
            <div className="p-4 border-b bg-muted/30">
              <h3 className="font-bold text-sm text-foreground">Recent Check-In Activity Logs</h3>
              <p className="text-xs text-muted-foreground">Attendance records and working hours checklist.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Check-In Time</th>
                    <th className="px-4 py-2.5">Check-Out Time</th>
                    <th className="px-4 py-2.5">Total Hours</th>
                    <th className="px-4 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {mockAttendanceLogs.map((log, idx) => (
                    <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/10">
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{log.date}</td>
                      <td className="px-4 py-2.5 text-xs text-foreground font-semibold">{log.checkIn}</td>
                      <td className="px-4 py-2.5 text-xs text-foreground font-semibold">{log.checkOut}</td>
                      <td className="px-4 py-2.5 text-xs text-foreground font-bold">{log.hours}</td>
                      <td className="px-4 py-2.5 text-center">
                        <StatusBadge tone="success">{log.status}</StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 4: ASSIGNED SERVICE TICKETS */}
        <TabsContent value="services" className="space-y-4 mt-4">
          {/* Service Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border bg-muted/20">
            {/* Status Filter Tabs */}
            <div className="flex gap-1 bg-background p-1 rounded-lg border">
              <Button
                variant={statusFilter === "all" ? "secondary" : "ghost"}
                size="sm"
                className="text-xs font-bold h-8 cursor-pointer"
                onClick={() => setStatusFilter("all")}
              >
                All Services
              </Button>
              <Button
                variant={statusFilter === "open" ? "secondary" : "ghost"}
                size="sm"
                className="text-xs font-bold h-8 cursor-pointer"
                onClick={() => setStatusFilter("open")}
              >
                Open / Active
              </Button>
              <Button
                variant={statusFilter === "completed" ? "secondary" : "ghost"}
                size="sm"
                className="text-xs font-bold h-8 cursor-pointer"
                onClick={() => setStatusFilter("completed")}
              >
                Completed
              </Button>
            </div>

            {/* Date Filters */}
            <div className="flex items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground font-semibold">From:</span>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 text-xs w-[130px] bg-background"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground font-semibold">To:</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 text-xs w-[130px] bg-background"
                />
              </div>
              {(startDate || endDate) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-[10px] text-destructive hover:bg-destructive/10 font-bold"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                  }}
                >
                  Clear Date
                </Button>
              )}
            </div>
          </div>

          {/* Service Tickets Grid */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card overflow-hidden">
            <div className="p-4 border-b bg-muted/30">
              <h3 className="font-bold text-sm text-foreground">Assigned Field Service Tickets</h3>
              <p className="text-xs text-muted-foreground">Preventive maintenance, setups, and repairs allocated to this technician.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Service ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Invoice Reference</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Cash Billed</th>
                    <th className="px-4 py-3 text-center">Handover Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map((t, idx) => (
                    <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/10">
                      <td className="px-4 py-3 font-bold text-primary font-mono text-xs">{t.id}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        <div>
                          <span>{t.customer}</span>
                          <span className="text-[10px] text-muted-foreground block font-normal">{t.type}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {t.invoiceId ? (
                          <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 text-slate-700">
                            {t.invoiceId}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{t.date}</td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge
                          tone={
                            t.status === "Completed"
                              ? "success"
                              : t.status === "In Transit"
                              ? "warning"
                              : "info"
                          }
                        >
                          {t.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-800">
                        {t.invoiceAmount ? `₹${t.invoiceAmount.toLocaleString("en-IN")}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {t.handoverStatus === "Handover Confirmed" ? (
                          <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-200 text-[10px] py-0.5 font-bold">
                            Handover Confirmed
                          </Badge>
                        ) : t.handoverStatus === "Pending Handover" ? (
                          <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 border border-rose-200 text-[10px] py-0.5 font-bold animate-pulse">
                            Pending Handover
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {t.handoverStatus === "Pending Handover" ? (
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-2.5 h-7 cursor-pointer"
                            onClick={() => handleConfirmHandover(t.id)}
                          >
                            Confirm Handover
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground font-medium">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredTasks.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-muted-foreground italic">
                        No service tickets found matching filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 5: SPARE PARTS */}
        <TabsContent value="spareparts" className="space-y-0 mt-4 grid gap-4 md:grid-cols-3">
          {/* Assign Spare Part Form Card */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card p-5 space-y-4">
            <div>
              <h3 className="font-bold text-sm text-foreground">Assign Spare Part</h3>
              <p className="text-xs text-muted-foreground">Allocate spare parts inventory to this technician's handheld trunk.</p>
            </div>
            
            <div className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground block uppercase text-[10px] tracking-wider">Select Spare Part</label>
                <Select value={selectedPartId} onValueChange={setSelectedPartId}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="Choose Catalog Part" />
                  </SelectTrigger>
                  <SelectContent>
                    {catalogItems.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground block uppercase text-[10px] tracking-wider font-semibold">Quantity to Assign</label>
                <Input
                  type="number"
                  value={assignQty || ""}
                  onChange={(e) => setAssignQty(Math.max(1, Number(e.target.value)))}
                  className="h-9 text-xs"
                />
              </div>

              <Button size="sm" className="w-full font-bold bg-primary text-white hover:bg-primary/90 mt-2" onClick={handleAssignPart}>
                <Plus className="h-4 w-4 mr-1" /> Assign Stock Part
              </Button>
            </div>
          </Card>

          {/* Current Handheld Inventory Table Card */}
          <Card className="md:col-span-2 border-border/70 shadow-[var(--shadow-elegant)] bg-card overflow-hidden">
            <div className="p-4 border-b bg-muted/30">
               <h3 className="font-bold text-sm text-foreground">Handheld trunk Inventory</h3>
               <p className="text-xs text-muted-foreground">Real-time stock checklist held by {staff.name}.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5">Part Name</th>
                    <th className="px-4 py-2.5">SKU Code</th>
                    <th className="px-4 py-2.5 text-center">Qty Held</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assignedParts.map((p, idx) => (
                    <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/10">
                      <td className="px-4 py-2.5 text-xs font-semibold text-slate-800">{p.name}</td>
                      <td className="px-4 py-2.5 text-xs font-mono text-muted-foreground">{p.sku}</td>
                      <td className="px-4 py-2.5 text-xs text-center font-bold text-primary">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            variant="outline"
                            className="h-6 w-6 p-0 text-foreground font-extrabold"
                            onClick={() => handleUpdatePartQty(p.id, p.quantity - 1)}
                          >
                            -
                          </Button>
                          <span className="w-8 text-center">{p.quantity} units</span>
                          <Button
                            variant="outline"
                            className="h-6 w-6 p-0 text-foreground font-extrabold"
                            onClick={() => handleUpdatePartQty(p.id, p.quantity + 1)}
                          >
                            +
                          </Button>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary hover:bg-primary/10 cursor-pointer"
                          title="Return to office inventory"
                          onClick={() => handleInitiateRevert(p)}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {assignedParts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-10 text-center text-muted-foreground italic">
                        No stock spare parts assigned to this employee trunk.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Return Spare Part Confirmation Dialog */}
      <Dialog open={!!revertingPart} onOpenChange={(open) => !open && setRevertingPart(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Return Spare Part to Office Inventory</DialogTitle>
            <DialogDescription>
              Are you sure you want to return {revertingPart?.name} back to the main office inventory?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4 text-sm">
            <div className="space-y-1.5">
              <label className="font-bold text-muted-foreground block uppercase text-[10px] tracking-wider font-semibold">
                Quantity to Return (Max {revertingPart?.quantity || 1})
              </label>
              <Input
                type="number"
                min={1}
                max={revertingPart?.quantity || 1}
                value={revertQty}
                onChange={(e) => setRevertQty(Math.min(revertingPart?.quantity || 1, Math.max(1, Number(e.target.value))))}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setRevertingPart(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-primary text-white hover:bg-primary/90 font-bold"
              onClick={handleConfirmRevert}
            >
              Confirm Return
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Drawer: Edit Staff Profile Details */}
      <AddDrawer
        title="Edit Staff Member Profile"
        description="Modify staff profile details, branch allocation, system role, and salary parameters."
        open={isEditDrawerOpen}
        onOpenChange={setIsEditDrawerOpen}
        onSave={handleSaveProfile}
        onCancel={() => setIsEditDrawerOpen(false)}
        submitLabel="Save Changes"
      >
        <Field label="Staff Member Name" required>
          <Input value={formName} onChange={e => setFormName(e.target.value)} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Email Address" required>
            <Input value={formEmail} onChange={e => setFormEmail(e.target.value)} />
          </Field>
          <Field label="Password">
            <Input type="password" value={formPassword} onChange={e => setFormPassword(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone Number" required>
            <Input value={formPhone} onChange={e => setFormPhone(e.target.value)} />
          </Field>
          <Field label="Designation Title">
            <Input value={formDesignation} onChange={e => setFormDesignation(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="System Role" required>
            <Select value={formRole} onValueChange={setFormRole}>
              <SelectTrigger>
                <SelectValue placeholder="Select Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Administrator">Administrator</SelectItem>
                <SelectItem value="Branch Manager">Branch Manager</SelectItem>
                <SelectItem value="Sales Executive">Sales Executive</SelectItem>
                <SelectItem value="Service Technician">Service Technician</SelectItem>
                <SelectItem value="Accounts">Accounts</SelectItem>
                <SelectItem value="Support Agent">Support Agent</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Branch / Zone" required>
            <Select value={formBranch} onValueChange={setFormBranch}>
              <SelectTrigger>
                <SelectValue placeholder="Select Branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BLR-Main">BLR-Main</SelectItem>
                <SelectItem value="HYD-Regional">HYD-Regional</SelectItem>
                <SelectItem value="CHN-Regional">CHN-Regional</SelectItem>
                <SelectItem value="Van-01">Van-01</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Joined Date" required>
            <Input type="date" value={formJoinedDate} onChange={e => setFormJoinedDate(e.target.value)} />
          </Field>
          <Field label="Account Status" required>
            <Select value={formStatus} onValueChange={(v: any) => setFormStatus(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Basic Salary (₹)" required>
            <Input type="number" value={formSalaryBase} onChange={e => setFormSalaryBase(Number(e.target.value))} />
          </Field>
          <Field label="TA/DA Allowance (₹)" required>
            <Input type="number" value={formSalaryTada} onChange={e => setFormSalaryTada(Number(e.target.value))} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Fuel Allowance (Liters)" required>
            <Input type="number" value={formSalaryFuelLiters} onChange={e => setFormSalaryFuelLiters(Number(e.target.value))} />
          </Field>
          <Field label="Fuel Rate (₹/Liter)" required>
            <Input type="number" value={formSalaryFuelRate} onChange={e => setFormSalaryFuelRate(Number(e.target.value))} />
          </Field>
        </div>
      </AddDrawer>
    </AppShell>
  );
}
