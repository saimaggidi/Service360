import { Link, useRouter, useParams } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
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
  PhoneCall,
  Mail,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/lib/permissions";
import { usersService } from "../services/users.service";
import {
  securityRolesService,
  type PermissionCatalogItem,
  type SecurityRoleItem,
} from "../services/security-roles.service";

interface OfficeStaffOption {
  id: string;
  name: string;
  designation?: string;
  email?: string;
  phone?: string;
  branch?: string;
  status?: string;
  joinedOn?: string;
  joinedDate?: string;
  staffType?: string;
}

interface UserListStorageItem {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  status: UserRecord["status"];
}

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
  icon: React.ComponentType<{ className?: string }>;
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

export function UserDetailPage() {
  const params = useParams({ strict: false }) as { id?: string } | undefined;
  const id = params?.id || "";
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
  const [selectedStaffId, setSelectedStaffId] = useState("");

  const officeStaffMembers: OfficeStaffOption[] = useMemo(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem("staff_list_data");
    if (!saved) return [
      { id: "STF-101", name: "Anand Krishnan", designation: "Administrator", email: "anand.k@service360.in" },
      { id: "STF-102", name: "Priya Sharma", designation: "Accounts Executive", email: "priya.s@service360.in" },
      { id: "STF-103", name: "Meera Nair", designation: "Operations Lead", email: "meera.n@service360.in" }
    ];
    try {
      const rows = JSON.parse(saved) as OfficeStaffOption[];
      return rows.filter((r) => {
        const isField = r.designation === "Field Service Agent" || r.staffType === "Field Agent";
        return !isField;
      });
    } catch {
      return [];
    }
  }, []);

  const handleStaffSelect = (staffId: string) => {
    setSelectedStaffId(staffId);
    const sObj = officeStaffMembers.find((s) => s.id === staffId);
    if (sObj) {
      setFormName(sObj.name);
      setFormEmail(sObj.email || "");
      setFormPhone(sObj.phone || "");
      setFormDesignation(sObj.designation || "");
      setFormJoinedDate(sObj.joinedOn || sObj.joinedDate || "2024-03-15");
      if (sObj.branch) {
        const bName = sObj.branch;
        if (bName.includes("BLR") || bName.includes("HQ") || bName.includes("Bengaluru")) {
          setFormBranch("BLR-Main");
        } else if (bName.includes("HYD") || bName.includes("Hyderabad")) {
          setFormBranch("HYD-Regional");
        } else if (bName.includes("CHN") || bName.includes("Chennai")) {
          setFormBranch("CHN-Regional");
        } else {
          setFormBranch("BLR-Main");
        }
      }
      if (sObj.status) {
        setFormStatus(sObj.status === "Active" ? "Active" : sObj.status === "Pending" ? "Pending" : "Suspended");
      }
      const descLower = (sObj.designation || "").toLowerCase();
      if (descLower.includes("admin")) {
        setFormRole("Administrator");
      } else if (descLower.includes("manager")) {
        setFormRole("Branch Manager");
      } else if (descLower.includes("sales") || descLower.includes("consultant")) {
        setFormRole("Sales Executive");
      } else if (descLower.includes("tech") || descLower.includes("engineer")) {
        setFormRole("Service Technician");
      } else if (descLower.includes("account") || descLower.includes("audit") || descLower.includes("controller")) {
        setFormRole("Accounts");
      } else {
        setFormRole("Support Agent");
      }
    }
  };
  const handleStartEdit = () => {
    const matchingStaff = officeStaffMembers.find((s) => s.name === staff.name || s.email === staff.email);
    setSelectedStaffId(matchingStaff?.id || "");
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
        const usersList: UserListStorageItem[] = JSON.parse(savedUsersStr);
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
    toast.success("User profile updated successfully!");
  };

  const handleUpdateStatus = (newStatus: string) => {
    const updatedStatus = newStatus as UserRecord["status"];
    const updated: UserRecord = {
      ...staff,
      status: updatedStatus
    };
    setStaff(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`staff_profile_${id}`, JSON.stringify(updated));
      try {
        const savedUsers = localStorage.getItem("service360_users");
        if (savedUsers) {
          const parsed: UserListStorageItem[] = JSON.parse(savedUsers);
          const updatedUsers = parsed.map((u) => u.id === id ? { ...u, status: updatedStatus } : u);
          localStorage.setItem("service360_users", JSON.stringify(updatedUsers));
        }
      } catch (err) {
        console.error("Error syncing status update", err);
      }
    }
    toast.success(`User status updated to ${newStatus}`);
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

  // Backend RBAC state for the user's assigned security role
  const canManageUsers = hasPermission("users:manage");
  const canManageRoles = hasPermission("roles:manage");
  const [securityRoleId, setSecurityRoleId] = useState<string>("");
  const [securityRoles, setSecurityRoles] = useState<SecurityRoleItem[]>([]);
  const [permissionsCatalog, setPermissionsCatalog] = useState<PermissionCatalogItem[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [savingPermission, setSavingPermission] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadRbac = async () => {
      try {
        const [apiUser, rolesList, catalogList] = await Promise.all([
          usersService.getById(id).catch(() => null),
          securityRolesService.list().catch(() => []),
          securityRolesService.getPermissionsCatalog().catch(() => []),
        ]);
        if (cancelled) return;

        setSecurityRoles(rolesList);
        setPermissionsCatalog(catalogList);

        const matchedRole =
          rolesList.find((r) => r.id === apiUser?.securityRoleId) ??
          rolesList.find((r) => r.name.toLowerCase() === staff.role.toLowerCase()) ??
          null;

        if (matchedRole) {
          setSecurityRoleId(matchedRole.id);
          setPermissions(matchedRole.permissions);
        }
        if (apiUser) {
          setStaff((prev) => ({
            ...prev,
            name: apiUser.fullName || prev.name,
            email: apiUser.email || prev.email,
            role: apiUser.securityRole?.name || prev.role,
            status: apiUser.isActive ? "Active" : "Suspended",
            phone: apiUser.staffPhone || apiUser.mobileNumber || prev.phone,
          }));
        }
      } catch {
        // Fallback silently if user is a legacy mock ID
      }
    };
    void loadRbac();
    return () => {
      cancelled = true;
    };
  }, [id, staff.role]);

  const activeSecurityRole = useMemo(
    () => securityRoles.find((r) => r.id === securityRoleId) ?? null,
    [securityRoles, securityRoleId]
  );

  const handleTogglePermission = async (permCode: string) => {
    if (!canManageRoles) {
      toast.error("Access Denied: You do not have permission to modify security roles.");
      return;
    }
    if (!activeSecurityRole) {
      toast.error("No backend security role is linked to this user.");
      return;
    }

    const previous = permissions;
    const updated = previous.includes(permCode)
      ? previous.filter((p) => p !== permCode)
      : [...previous, permCode];

    setPermissions(updated);
    try {
      setSavingPermission(true);
      const saved = await securityRolesService.updatePermissions(activeSecurityRole.id, updated);
      setPermissions(saved.permissions);
      setSecurityRoles((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
      toast.success(`Updated permissions for ${activeSecurityRole.name}.`);
    } catch (err: unknown) {
      setPermissions(previous);
      toast.error(err instanceof Error ? err.message : "Failed to update permissions");
    } finally {
      setSavingPermission(false);
    }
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
    <AppShell>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <BackButton fallbackTo="/users" variant="link" label="Back to users & roles" />
      </div>

      {/* hero */}
      <Card className="mb-4 border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="flex flex-col sm:flex-row items-center gap-4 p-5 text-center sm:text-left">
          <Avatar className="h-16 w-16 shrink-0">
            <AvatarFallback className="bg-primary/10 text-lg font-bold text-primary">
              {staff.name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 w-full">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-bold tracking-tight text-foreground">{staff.name}</h2>
              <Badge variant="outline" className="font-mono text-xs px-2 py-0.5 bg-slate-50 border-slate-300 dark:bg-slate-900 font-bold">
                {staff.id}
              </Badge>
              <StatusBadge tone="primary">
                {staff.role}
              </StatusBadge>
              <Select
                value={staff.status}
                onValueChange={handleUpdateStatus}
                disabled={!canManageUsers}
              >
                <SelectTrigger className="h-7 w-[105px] cursor-pointer text-xs border-slate-200 bg-slate-50 font-semibold px-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {staff.designation} · {staff.role} · {staff.id}
            </div>
            <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <PhoneCall className="h-3.5 w-3.5 text-primary" />
                +91 {staff.phone}
              </span>
              {staff.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  {staff.email}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                Branch: {staff.branch}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                Joined: {staff.joinedDate}
              </span>
            </div>
          </div>
          {canManageUsers && (
            <div className="flex gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleStartEdit}
                className="cursor-pointer gap-1.5 h-8 text-xs font-semibold"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </Button>
            </div>
          )}
        </CardContent>
      </Card>


      {/* Tab Panels */}
      <Tabs defaultValue="permissions" className="mt-4">
        <TabsList className="w-full shrink-0">
          <TabsTrigger value="permissions" className="gap-2 text-xs font-semibold px-3">
            <Shield className="h-4 w-4" />
            Security & Access Permissions
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-2 text-xs font-semibold px-3">
            <FileText className="h-4 w-4" />
            Audit Log
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: SECURITY PERMISSIONS */}
        <TabsContent value="permissions" className="space-y-0 mt-4">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3.5">
              <div>
                <h3 className="font-bold text-sm text-foreground">
                  Role-Based System Access ({activeSecurityRole?.name ?? staff.role})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Permissions are managed at the security role level and persisted to the backend RBAC matrix.
                </p>
              </div>
              <Badge variant="secondary" className="text-xs font-semibold">
                {permissions.length} / {permissionsCatalog.length} Active
              </Badge>
            </div>

            {permissionsCatalog.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No backend permissions catalog loaded.
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {[
                  { key: "overview", label: "Overview & Dashboard", colorClass: "text-slate-600 dark:text-slate-300" },
                  { key: "crm_sales", label: "CRM & Sales", colorClass: "text-primary" },
                  { key: "operations", label: "Operations & Inventory", colorClass: "text-emerald-600 dark:text-emerald-400" },
                  { key: "contracts", label: "Contracts & Support", colorClass: "text-sky-600 dark:text-sky-400" },
                  { key: "finance", label: "Finance & Claims", colorClass: "text-amber-600 dark:text-amber-400" },
                  { key: "admin", label: "System Administration", colorClass: "text-purple-600 dark:text-purple-400" },
                ].map((mod) => {
                  const modPerms = permissionsCatalog.filter((p) => p.module === mod.key);
                  if (modPerms.length === 0) return null;
                  return (
                    <div key={mod.key} className="space-y-3">
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${mod.colorClass}`}>
                        {mod.label}
                      </h4>
                      <div className="space-y-2">
                        {modPerms.map((perm) => (
                          <div
                            key={perm.code}
                            className="flex items-center justify-between p-3 rounded-lg border bg-muted/10"
                          >
                            <div className="space-y-0.5 pr-2">
                              <span className="text-xs font-semibold text-foreground/90 block">
                                {perm.name}
                              </span>
                              {perm.description && (
                                <span className="text-[11px] text-muted-foreground block">
                                  {perm.description}
                                </span>
                              )}
                            </div>
                            <Switch
                              checked={permissions.includes(perm.code)}
                              disabled={!canManageRoles || !activeSecurityRole || savingPermission}
                              onCheckedChange={() => void handleTogglePermission(perm.code)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </TabsContent>
        {/* TAB 2: AUDIT LOG */}
        <TabsContent value="audit" className="space-y-0 mt-4">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card overflow-hidden">
            <div className="p-4 border-b bg-muted/30">
              <h3 className="font-bold text-sm text-foreground">User Audit Trail Logs</h3>
              <p className="text-xs text-muted-foreground">List of ERP system operations, sessions, and data updates logged for {staff.name}.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5">Date & Time</th>
                    <th className="px-4 py-2.5">Action Event</th>
                    <th className="px-4 py-2.5">Details</th>
                    <th className="px-4 py-2.5 text-right">Access Terminal</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { date: "2026-08-09 10:45 AM", action: "User Login", desc: "Logged into ERP system successfully", source: "Desktop App (IP: 192.168.1.45)" },
                    { date: "2026-08-09 11:20 AM", action: "Update Customer", desc: "Modified billing details for Customer CUST-104", source: "ERP Web Portal" },
                    { date: "2026-08-09 02:15 PM", action: "Edit Service Record", desc: "Updated scheduled slot for Service Ticket SRV-901", source: "ERP Web Portal" },
                    { date: "2026-08-08 06:10 PM", action: "User Logout", desc: "Logged out session safely", source: "Desktop App (IP: 192.168.1.45)" },
                    { date: "2026-08-08 09:02 AM", action: "User Login", desc: "Logged into ERP system successfully", source: "Desktop App (IP: 192.168.1.45)" }
                  ].map((log, idx) => (
                    <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/10">
                      <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{log.date}</td>
                      <td className="px-4 py-2.5 text-xs font-bold text-foreground">
                        <Badge variant="outline" className={cn(
                          "text-[10px] py-0.5 px-2 font-bold",
                          log.action.includes("Login") ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                          log.action.includes("Logout") ? "bg-slate-50 text-slate-700 border-slate-200" :
                          "bg-primary/5 text-primary border-primary/20"
                        )}>
                          {log.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-foreground font-medium">{log.desc}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground text-right font-mono">{log.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Drawer: Edit User Profile Details */}
      <AddDrawer
        title="Edit User Profile"
        description="Modify user account details, branch allocation, system role, and salary parameters."
        open={isEditDrawerOpen}
        onOpenChange={setIsEditDrawerOpen}
        onSave={handleSaveProfile}
        onCancel={() => setIsEditDrawerOpen(false)}
        submitLabel="Save Changes"
      >
        <Field label="Select Office Staff Member" required>
          <Select value={selectedStaffId} onValueChange={handleStaffSelect}>
            <SelectTrigger className="h-10 text-xs cursor-pointer">
              <SelectValue placeholder="Choose Staff Member" />
            </SelectTrigger>
            <SelectContent>
              {officeStaffMembers.map((staffOption) => (
                <SelectItem key={staffOption.id} value={staffOption.id}>
                  {staffOption.name} ({staffOption.designation})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="User Account Name" required>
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
            <Select value={formStatus} onValueChange={(v: UserRecord["status"]) => setFormStatus(v)}>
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
