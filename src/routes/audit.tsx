import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/data-primitives";
import { Textarea } from "@/components/ui/textarea";
import { getActiveUser, hasPermission } from "@/lib/permissions";
import { 
  History, 
  Search, 
  Calendar, 
  Download, 
  Printer, 
  Info,
  X,
  User,
  ShieldCheck,
  Building2,
  Tv,
  Globe,
  Settings,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UserCog,
  Eye,
  FileSpreadsheet,
  FileText
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Audit Trail — Service360" },
      {
        name: "description",
        content: "Track and audit all application-wide activities, updates, and modifications.",
      },
    ],
  }),
  component: AuditTrailPage,
});

// Seeds matching all required modules & activity states
const mockLogs = [
  {
    id: "LOG-10001",
    timestamp: "2026-08-02 11:24:15",
    userId: "USR-01",
    userName: "Arjun Kapoor",
    role: "Super Admin",
    employeeId: "EMP-001",
    branch: "Hyderabad",
    module: "User Management",
    activity: "Permissions Updated",
    recordRef: "USR-42",
    oldValue: JSON.stringify({ role: "Technician", permissions: ["view_leads"] }, null, 2),
    newValue: JSON.stringify({ role: "Technician", permissions: ["view_leads", "edit_leads", "dispatch_techs"] }, null, 2),
    ip: "103.24.55.12",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    remarks: "Granted technician leads editing and dispatch scheduling permissions."
  },
  {
    id: "LOG-10002",
    timestamp: "2026-08-02 10:15:30",
    userId: "USR-02",
    userName: "Priya Nair",
    role: "Admin",
    employeeId: "EMP-004",
    branch: "Bengaluru",
    module: "Billing",
    activity: "Invoice Created",
    recordRef: "INV-9915",
    oldValue: "—",
    newValue: JSON.stringify({ customer: "Nexus Retail Ltd", amount: 145000, tax: "GST 18%", status: "Draft" }, null, 2),
    ip: "10.42.1.88",
    device: "MacBook Pro",
    browser: "Safari 17.2",
    status: "Success",
    remarks: "Generated monthly billing invoice for Nexus Retail."
  },
  {
    id: "LOG-10003",
    timestamp: "2026-08-02 09:40:11",
    userId: "USR-05",
    userName: "Amit Sharma",
    role: "Technician",
    employeeId: "EMP-018",
    branch: "Nizamabad",
    module: "Service",
    activity: "Spare Part Replaced",
    recordRef: "SR-10284",
    oldValue: JSON.stringify({ part: "None", status: "In Progress" }, null, 2),
    newValue: JSON.stringify({ part: "Cooling Compressor Valve", qty: 1, warranty: "12 Months", status: "Partially Complete" }, null, 2),
    ip: "10.42.3.11",
    device: "Android App",
    browser: "Android WebKit",
    status: "Success",
    remarks: "Replaced faulty compressor valve under initial warranty terms."
  },
  {
    id: "LOG-10004",
    timestamp: "2026-08-02 08:30:00",
    userId: "USR-10",
    userName: "Security-System",
    role: "System",
    employeeId: "EMP-SYS",
    branch: "Hyderabad",
    module: "Authentication",
    activity: "Failed Login",
    recordRef: "anthony@nexus.co",
    oldValue: "—",
    newValue: JSON.stringify({ attempt: 3, user: "anthony@nexus.co", error: "Password mismatch" }, null, 2),
    ip: "185.220.101.42",
    device: "Unknown Desktop",
    browser: "Firefox 120.0",
    status: "Failure",
    remarks: "Three consecutive failed attempts detected from unregistered IP address block."
  },
  {
    id: "LOG-10005",
    timestamp: "2026-08-02 08:12:45",
    userId: "USR-04",
    userName: "Rohan Das",
    role: "Technician",
    employeeId: "EMP-024",
    branch: "Mumbai",
    module: "Authentication",
    activity: "Login",
    recordRef: "USR-04",
    oldValue: "—",
    newValue: JSON.stringify({ loginTime: "2026-08-02 08:12:45", branch: "Mumbai" }, null, 2),
    ip: "10.42.2.89",
    device: "Android App",
    browser: "Android WebKit",
    status: "Success",
    remarks: "Successfully authenticated via OTP verification flow."
  },
  {
    id: "LOG-10006",
    timestamp: "2026-08-01 16:50:22",
    userId: "USR-02",
    userName: "Priya Nair",
    role: "Admin",
    employeeId: "EMP-004",
    branch: "Bengaluru",
    module: "Billing",
    activity: "Invoice Updated",
    recordRef: "INV-9912",
    oldValue: JSON.stringify({ amount: 68000, paid: 0, status: "Sent" }, null, 2),
    newValue: JSON.stringify({ amount: 68000, paid: 34000, status: "Partial", due: "2026-08-01" }, null, 2),
    ip: "10.42.1.88",
    device: "MacBook Pro",
    browser: "Safari 17.2",
    status: "Success",
    remarks: "Adjusted payment status to Partial after cash receipt allocation."
  },
  {
    id: "LOG-10007",
    timestamp: "2026-08-01 15:30:10",
    userId: "USR-03",
    userName: "Manoj Kumar",
    role: "Accountant",
    employeeId: "EMP-008",
    branch: "Chennai",
    module: "Billing",
    activity: "Invoice Deleted",
    recordRef: "INV-9909",
    oldValue: JSON.stringify({ id: "INV-9909", customer: "Metro Builders", amount: 125000 }, null, 2),
    newValue: "—",
    ip: "10.42.4.56",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    remarks: "Cancelled duplicate invoice entry. Approved by finance head."
  },
  {
    id: "LOG-10008",
    timestamp: "2026-08-01 14:15:35",
    userId: "USR-02",
    userName: "Priya Nair",
    role: "Admin",
    employeeId: "EMP-004",
    branch: "Bengaluru",
    module: "Customers",
    activity: "Customer Created",
    recordRef: "CUS-1009",
    oldValue: "—",
    newValue: JSON.stringify({ name: "Apex Commercial Corp", type: "Corporate", city: "Nizamabad", status: "Active" }, null, 2),
    ip: "10.42.1.88",
    device: "MacBook Pro",
    browser: "Safari 17.2",
    status: "Success",
    remarks: "Registered new corporate client with full details."
  },
  {
    id: "LOG-10009",
    timestamp: "2026-08-01 11:20:00",
    userId: "USR-01",
    userName: "Arjun Kapoor",
    role: "Super Admin",
    employeeId: "EMP-001",
    branch: "Hyderabad",
    module: "Inventory",
    activity: "Stock Adjustment",
    recordRef: "PRD-102",
    oldValue: JSON.stringify({ name: "AC Valve", stock: 120 }, null, 2),
    newValue: JSON.stringify({ name: "AC Valve", stock: 145, adjustType: "Physical Reconciliation" }, null, 2),
    ip: "103.24.55.12",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    remarks: "Synced database records to match physical inventory audit counts."
  },
  {
    id: "LOG-10010",
    timestamp: "2026-08-01 09:12:00",
    userId: "USR-06",
    userName: "Vikram Rao",
    role: "Manager",
    employeeId: "EMP-005",
    branch: "Mumbai",
    module: "Sales",
    activity: "Sales Order Approved",
    recordRef: "QT-5506",
    oldValue: JSON.stringify({ id: "QT-5506", status: "Sent" }, null, 2),
    newValue: JSON.stringify({ id: "QT-5506", status: "Approved" }, null, 2),
    ip: "10.42.2.91",
    device: "MacBook Air",
    browser: "Chrome 122.0",
    status: "Success",
    remarks: "Approved high-value sales contract for Prakash Industries."
  },
  {
    id: "LOG-10011",
    timestamp: "2026-07-31 16:30:15",
    userId: "USR-02",
    userName: "Priya Nair",
    role: "Admin",
    employeeId: "EMP-004",
    branch: "Bengaluru",
    module: "User Management",
    activity: "User Created",
    recordRef: "USR-12",
    oldValue: "—",
    newValue: JSON.stringify({ name: "Ketan K.", role: "Accountant", branch: "Nizamabad", status: "Active" }, null, 2),
    ip: "10.42.1.88",
    device: "MacBook Pro",
    browser: "Safari 17.2",
    status: "Success",
    remarks: "Created accountant profile for Nizamabad back-office branch."
  },
  {
    id: "LOG-10012",
    timestamp: "2026-07-31 14:10:00",
    userId: "USR-01",
    userName: "Arjun Kapoor",
    role: "Super Admin",
    employeeId: "EMP-001",
    branch: "Hyderabad",
    module: "Masters",
    activity: "Product Added/Updated",
    recordRef: "PRD-106",
    oldValue: "—",
    newValue: JSON.stringify({ name: "Solar Panels X-Series", brand: "SolarPro", cost: 12500, price: 18000 }, null, 2),
    ip: "103.24.55.12",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    remarks: "Added new high-efficiency solar panel SKU to the catalog."
  },
  {
    id: "LOG-10013",
    timestamp: "2026-07-31 10:45:00",
    userId: "USR-02",
    userName: "Priya Nair",
    role: "Admin",
    employeeId: "EMP-004",
    branch: "Bengaluru",
    module: "Purchase",
    activity: "Purchase Order Created",
    recordRef: "PO-3305",
    oldValue: "—",
    newValue: JSON.stringify({ supplier: "Kent Water Spares", items: 25, amount: 84000 }, null, 2),
    ip: "10.42.1.88",
    device: "MacBook Pro",
    browser: "Safari 17.2",
    status: "Success",
    remarks: "Placed replacement filters restock order."
  }
];

const modulesList = [
  "Authentication",
  "Customers",
  "Sales",
  "Billing",
  "Purchase",
  "Inventory",
  "Service",
  "Masters",
  "User Management"
];

const branchesList = [
  "Nizamabad",
  "Hyderabad",
  "Bengaluru",
  "Chennai",
  "Mumbai"
];

const rolesList = [
  "Super Admin",
  "Admin",
  "Manager",
  "Accountant",
  "Technician",
  "System"
];

function AuditTrailPage() {
  const [activeUser, setActiveUser] = useState(() => getActiveUser());

  useEffect(() => {
    const handleUpdate = () => {
      setActiveUser(getActiveUser());
    };
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("rbac-user-changed", handleUpdate);
    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("rbac-user-changed", handleUpdate);
    };
  }, []);

  const isAuthorized = useMemo(() => {
    return activeUser && (
      activeUser.role === "Administrator" || 
      activeUser.role === "Super Admin" || 
      activeUser.role === "Admin" || 
      hasPermission("view_audit_trail")
    );
  }, [activeUser]);

  // Local storage state fallback
  const [logs, setLogs] = useState<any[]>(() => {
    if (typeof window === "undefined") return mockLogs;
    const saved = localStorage.getItem("audit_logs_list");
    return saved ? JSON.parse(saved) : mockLogs;
  });

  // State parameters
  const [activeTab, setActiveTab] = useState("logs");
  const [search, setSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Drawer display states
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Timeline specific filtering state
  const [timelineUser, setTimelineUser] = useState("");
  const [timelineDatePreset, setTimelineDatePreset] = useState("all");
  const [timelineStartDate, setTimelineStartDate] = useState("");
  const [timelineEndDate, setTimelineEndDate] = useState("");

  // Calculate unique users list dynamically
  const uniqueUsers = useMemo(() => {
    const list: string[] = [];
    logs.forEach((log: any) => {
      if (!list.includes(log.userName)) {
        list.push(log.userName);
      }
    });
    return list;
  }, [logs]);

  // Helper to safely parse payload logs
  const deltaTable = useMemo(() => {
    if (!selectedLog) return [];
    
    const parsePayload = (val: string) => {
      if (!val || val === "—") return null;
      try {
        const parsed = JSON.parse(val);
        if (typeof parsed === "object" && parsed !== null) {
          return parsed;
        }
      } catch (e) {}
      return null;
    };

    const oldObj = parsePayload(selectedLog.oldValue);
    const newObj = parsePayload(selectedLog.newValue);
    const rows: Array<{ field: string; oldVal: string; newVal: string }> = [];

    if (oldObj || newObj) {
      const keys = Array.from(new Set([
        ...Object.keys(oldObj || {}),
        ...Object.keys(newObj || {})
      ]));

      keys.forEach(key => {
        const formattedKey = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, str => str.toUpperCase());

        const rawOld = oldObj ? oldObj[key] : undefined;
        const rawNew = newObj ? newObj[key] : undefined;

        const stringifyVal = (v: any) => {
          if (v === undefined) return "—";
          if (v === null) return "None";
          if (Array.isArray(v)) return v.join(", ");
          if (typeof v === "object") return JSON.stringify(v);
          return String(v);
        };

        const oldStr = stringifyVal(rawOld);
        const newStr = stringifyVal(rawNew);

        if (oldStr !== newStr) {
          rows.push({
            field: formattedKey,
            oldVal: oldStr,
            newVal: newStr
          });
        }
      });
    }
    return rows;
  }, [selectedLog]);

  // Filtering rules
  const filteredLogs = useMemo(() => {
    return logs.filter((log: any) => {
      // search
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesSearch = 
          log.userName.toLowerCase().includes(query) ||
          log.activity.toLowerCase().includes(query) ||
          log.recordRef.toLowerCase().includes(query) ||
          log.remarks.toLowerCase().includes(query) ||
          log.ip.includes(query);
        if (!matchesSearch) return false;
      }

      // user
      if (userFilter !== "all" && log.userName !== userFilter) return false;

      // role
      if (roleFilter !== "all" && log.role !== roleFilter) return false;

      // module
      if (moduleFilter !== "all" && log.module !== moduleFilter) return false;

      // branch
      if (branchFilter !== "all" && log.branch !== branchFilter) return false;

      // status
      if (statusFilter !== "all" && log.status !== statusFilter) return false;

      // date
      if (datePreset !== "all") {
        const d = new Date(log.timestamp);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (datePreset === "today") {
          if (d.toDateString() !== today.toDateString()) return false;
        } else if (datePreset === "yesterday") {
          const yesterday = new Date();
          yesterday.setDate(today.getDate() - 1);
          if (d.toDateString() !== yesterday.toDateString()) return false;
        } else if (datePreset === "last-7") {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(today.getDate() - 7);
          if (d < sevenDaysAgo) return false;
        } else if (datePreset === "last-30") {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(today.getDate() - 30);
          if (d < thirtyDaysAgo) return false;
        } else if (datePreset === "custom") {
          if (startDate && d < new Date(startDate)) return false;
          if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            if (d > end) return false;
          }
        }
      }

      return true;
    });
  }, [logs, search, userFilter, roleFilter, moduleFilter, branchFilter, statusFilter, datePreset, startDate, endDate]);

  // Dashboard Stats Calculations
  const stats = useMemo(() => {
    const todayStr = new Date().toDateString();
    
    let todayCount = 0;
    const activeUsersList: string[] = [];
    let successfulLogins = 0;
    let failedLogins = 0;
    let criticalCount = 0;
    let billingModifications = 0;

    logs.forEach((log: any) => {
      const logDate = new Date(log.timestamp);
      
      // today count
      if (logDate.toDateString() === todayStr) {
        todayCount++;
      }

      // unique active users
      if (!activeUsersList.includes(log.userName)) {
        activeUsersList.push(log.userName);
      }

      // logins
      if (log.module === "Authentication" && log.activity === "Login" && log.status === "Success") {
        successfulLogins++;
      }

      // failed logins
      if (log.module === "Authentication" && log.activity === "Failed Login") {
        failedLogins++;
      }

      // critical modifications (deletes, user changes)
      if (
        log.activity.includes("Deleted") || 
        log.activity.includes("Permissions Updated") || 
        log.activity.includes("Role Changed")
      ) {
        criticalCount++;
      }

      // billing edits or deletes
      if (log.module === "Billing" && (log.activity.includes("Updated") || log.activity.includes("Deleted"))) {
        billingModifications++;
      }
    });

    return {
      todayCount,
      activeUsers: activeUsersList.length,
      successfulLogins,
      failedLogins,
      criticalCount,
      billingModifications
    };
  }, [logs]);

  // Timeline grouping for the selected user
  const timelineEvents = useMemo(() => {
    if (!timelineUser) return [];
    
    let result = logs.filter((log: any) => log.userName === timelineUser);

    const isWithinTimelineDateRange = (itemDateStr: string) => {
      if (!itemDateStr) return false;
      const itemDate = new Date(itemDateStr);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (timelineDatePreset === "today") {
        return itemDate.toDateString() === today.toDateString();
      } else if (timelineDatePreset === "yesterday") {
        const yesterday = new Date();
        yesterday.setDate(today.getDate() - 1);
        return itemDate.toDateString() === yesterday.toDateString();
      } else if (timelineDatePreset === "last-7") {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(today.getDate() - 7);
        return itemDate >= sevenDaysAgo;
      } else if (timelineDatePreset === "last-30") {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);
        return itemDate >= thirtyDaysAgo;
      } else if (timelineDatePreset === "custom") {
        if (timelineStartDate) {
          if (itemDate < new Date(timelineStartDate)) return false;
        }
        if (timelineEndDate) {
          const end = new Date(timelineEndDate);
          end.setHours(23, 59, 59, 999);
          if (itemDate > end) return false;
        }
        return true;
      }
      return true; // "all"
    };

    return result
      .filter((log: any) => isWithinTimelineDateRange(log.timestamp))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [logs, timelineUser, timelineDatePreset, timelineStartDate, timelineEndDate]);

  // Export callbacks
  const handleExportCSV = () => {
    let csv = "nexus_audit_trail_export.csv\n";
    csv += "ID,Timestamp,User,Role,Module,Activity,Reference,Branch,IP Address,Status,Remarks\n";
    filteredLogs.forEach((log: any) => {
      csv += `"${log.id}","${log.timestamp}","${log.userName}","${log.role}","${log.module}","${log.activity}","${log.recordRef}","${log.branch}","${log.ip}","${log.status}","${log.remarks.replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Nexus_Audit_Trail_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Audit Trail logs exported as CSV!");
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSelectLog = (log: any) => {
    setSelectedLog(log);
    setIsDrawerOpen(true);
  };

  const handleTriggerTimeline = (uName: string) => {
    setTimelineUser(uName);
    setActiveTab("timeline");
  };

  // Access Denied Shield
  if (!isAuthorized) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[70vh] text-center gap-4 max-w-md mx-auto">
          <div className="p-4 rounded-full bg-destructive/10 text-destructive border border-destructive/20 shadow-sm animate-pulse">
            <AlertTriangle className="h-10 w-10" />
          </div>
          <div>
            <h2 className="text-xl font-black">Audit Trail Access Denied</h2>
            <p className="text-sm text-muted-foreground mt-2">
              For security compliance reasons, only Super Admin and authorized corporate Admin accounts can inspect or export system audit trails.
            </p>
          </div>
          <Button variant="outline" onClick={() => window.history.back()} className="mt-2 h-10">
            Go Back
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6 print:gap-2">
        {/* Header Block (hidden during standard print mode) */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border print:hidden">
          <div>
            <h1 className="text-2xl font-black tracking-tight">System Audit Trail</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Read-only immutable activity logs monitoring authentication, billing, inventories, and user access records.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="h-9 cursor-pointer gap-1.5 shadow-sm">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="h-9 cursor-pointer gap-1.5 shadow-sm">
              <Printer className="h-4 w-4" /> Print
            </Button>
          </div>
        </div>

        {/* Dashboard stats cards grid (hidden during print mode) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6 print:hidden">
          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 flex flex-col justify-between h-full">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Activities Today</span>
              <h3 className="text-xl font-black text-primary mt-1.5">{stats.todayCount}</h3>
              <span className="text-[9px] text-muted-foreground mt-1">Actions since midnight</span>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 flex flex-col justify-between h-full">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Active Users</span>
              <h3 className="text-xl font-black text-emerald-600 mt-1.5">{stats.activeUsers}</h3>
              <span className="text-[9px] text-muted-foreground mt-1">Unique staff posting logs</span>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 flex flex-col justify-between h-full">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Logins Today</span>
              <h3 className="text-xl font-black text-primary mt-1.5">{stats.successfulLogins}</h3>
              <span className="text-[9px] text-muted-foreground mt-1">Auth verification checks</span>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 flex flex-col justify-between h-full border-rose-500/20 bg-rose-500/5">
              <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wide">Login Failures</span>
              <h3 className={`text-xl font-black mt-1.5 ${stats.failedLogins > 0 ? "text-rose-600 animate-pulse" : "text-muted-foreground"}`}>
                {stats.failedLogins}
              </h3>
              <span className="text-[9px] text-rose-700/80 mt-1">Unsuccessful log attempts</span>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 flex flex-col justify-between h-full bg-amber-500/5 border-amber-500/20">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wide">Critical Events</span>
              <h3 className="text-xl font-black text-amber-600 mt-1.5">{stats.criticalCount}</h3>
              <span className="text-[9px] text-amber-700/80 mt-1">Deletes & role modifications</span>
            </CardContent>
          </Card>

          <Card className="border shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 flex flex-col justify-between h-full">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Invoice Adjusts</span>
              <h3 className="text-xl font-black text-primary mt-1.5">{stats.billingModifications}</h3>
              <span className="text-[9px] text-muted-foreground mt-1">Billing edits and cancels</span>
            </CardContent>
          </Card>
        </div>

        {/* Tab lists */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="border bg-background p-1 h-auto flex flex-wrap gap-1 w-fit print:hidden">
            <TabsTrigger value="logs" className="text-xs py-1.5 px-3 flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" /> Activity Logs List
            </TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs py-1.5 px-3 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> User Timeline Audit
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Activity Logs Table */}
          <TabsContent value="logs" className="space-y-4">
            {/* Filter Bar (hidden in printing) */}
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 bg-muted/20 border p-3 rounded-lg print:hidden">
              <div className="md:col-span-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Search Logs</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground/60" />
                  <Input
                    placeholder="Search action, record ref..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 h-9 border bg-background text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">User</label>
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="All Users" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">All Users</SelectItem>
                    {uniqueUsers.map(u => (
                      <SelectItem key={u} value={u}>{u}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Role</label>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">All Roles</SelectItem>
                    {rolesList.map(r => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Module</label>
                <Select value={moduleFilter} onValueChange={setModuleFilter}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="All Modules" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">All Modules</SelectItem>
                    {modulesList.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Branch</label>
                <Select value={branchFilter} onValueChange={setBranchFilter}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="All Branches" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">All Branches</SelectItem>
                    {branchesList.map(b => (
                      <SelectItem key={b} value={b}>{b}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Status</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Success">Success</SelectItem>
                    <SelectItem value="Failure">Failure</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block mb-1">Date Range</label>
                <Select value={datePreset} onValueChange={setDatePreset}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="Preset Selection" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="yesterday">Yesterday</SelectItem>
                    <SelectItem value="last-7">Last 7 Days</SelectItem>
                    <SelectItem value="last-30">Last 30 Days</SelectItem>
                    <SelectItem value="custom">Custom Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {datePreset === "custom" && (
                <div className="sm:col-span-2 md:col-span-4 lg:col-span-8 grid grid-cols-2 gap-3 mt-1.5 border-t pt-2 border-dashed">
                  <div>
                    <label className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Start Date</label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-9 text-xs border"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wide block mb-1">End Date</label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-9 text-xs border"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Logs Table */}
            <Card className="border shadow-[var(--shadow-elegant)] print:border-none print:shadow-none">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Date & Time</th>
                        <th className="px-4 py-3">User Name</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Module</th>
                        <th className="px-4 py-3">Activity</th>
                        <th className="px-4 py-3">Ref ID</th>
                        <th className="px-4 py-3">Branch</th>
                        <th className="px-4 py-3">IP Address</th>
                        <th className="px-4 py-3">Device / Browser</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-center print:hidden">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredLogs.map((log: any) => (
                        <tr key={log.id} className="hover:bg-muted/10">
                          <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground whitespace-nowrap">{log.timestamp}</td>
                          <td className="px-4 py-2.5 font-bold text-foreground">
                            <button 
                              type="button" 
                              onClick={() => handleTriggerTimeline(log.userName)}
                              className="hover:underline text-left cursor-pointer hover:text-primary font-bold focus:outline-none"
                              title="Click to view user timeline sequence"
                            >
                              {log.userName}
                            </button>
                          </td>
                          <td className="px-4 py-2.5 font-medium text-muted-foreground">{log.role}</td>
                          <td className="px-4 py-2.5 font-medium text-foreground">{log.module}</td>
                          <td className="px-4 py-2.5 font-semibold text-foreground">{log.activity}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-muted-foreground">{log.recordRef}</td>
                          <td className="px-4 py-2.5 font-medium">{log.branch}</td>
                          <td className="px-4 py-2.5 font-mono text-muted-foreground">{log.ip}</td>
                          <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[120px]" title={log.device}>{log.device}</td>
                          <td className="px-4 py-2.5 text-center">
                            <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold ${log.status === "Success" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-center print:hidden">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleSelectLog(log)}
                              className="h-7 w-7 text-primary hover:bg-primary/10 cursor-pointer"
                              title="Inspect full activity metadata"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {filteredLogs.length === 0 && (
                        <tr>
                          <td colSpan={11} className="text-center py-8 text-muted-foreground">No audit logs matched the selected filter configuration.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: User Timeline Flow */}
          <TabsContent value="timeline" className="space-y-4">
            <div className="bg-muted/20 border p-4 rounded-lg flex flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-bold text-sm">Chronological User Activity Timeline</h3>
                  <p className="text-xs text-muted-foreground">Select a staff user and date presets to review their timeline.</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="w-[180px]">
                  <Select value={timelineUser} onValueChange={setTimelineUser}>
                    <SelectTrigger className="bg-background h-10 border text-xs">
                      <SelectValue placeholder="Select User Profile" />
                    </SelectTrigger>
                    <SelectContent className="text-xs">
                      {uniqueUsers.map(u => (
                        <SelectItem key={u} value={u}>{u}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-[140px]">
                  <Select value={timelineDatePreset} onValueChange={setTimelineDatePreset}>
                    <SelectTrigger className="bg-background h-10 border text-xs">
                      <SelectValue placeholder="Filter by Date" />
                    </SelectTrigger>
                    <SelectContent className="text-xs">
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="yesterday">Yesterday</SelectItem>
                      <SelectItem value="last-7">Last 7 Days</SelectItem>
                      <SelectItem value="last-30">Last 30 Days</SelectItem>
                      <SelectItem value="custom">Custom Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {timelineDatePreset === "custom" && (
                  <div className="flex items-center gap-2">
                    <Input
                      type="date"
                      value={timelineStartDate}
                      onChange={(e) => setTimelineStartDate(e.target.value)}
                      className="h-10 border bg-background text-xs"
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <Input
                      type="date"
                      value={timelineEndDate}
                      onChange={(e) => setTimelineEndDate(e.target.value)}
                      className="h-10 border bg-background text-xs"
                    />
                  </div>
                )}
              </div>
            </div>

            {timelineUser ? (
              <Card className="border shadow-[var(--shadow-elegant)] p-6">
                <div className="flex justify-between items-center border-b pb-4 mb-6">
                  <div>
                    <h2 className="text-lg font-black text-primary">{timelineUser}</h2>
                    <p className="text-xs text-muted-foreground">Auditing activity sequence across Nijamabad & Hyderabad systems</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handlePrint} className="h-9 cursor-pointer gap-1.5 print:hidden">
                    <Printer className="h-4 w-4" /> Print Timeline
                  </Button>
                </div>

                {/* Timeline flow */}
                <div className="relative pl-6 border-l-2 border-primary/20 space-y-8 ml-2">
                  {timelineEvents.map((event: any, idx) => {
                    const isSuccess = event.status === "Success";
                    return (
                      <div key={idx} className="relative">
                        {/* Timeline point indicator node */}
                        <div className={`absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 bg-background flex items-center justify-center ${isSuccess ? "border-emerald-500 text-emerald-500" : "border-rose-500 text-rose-500"}`}>
                          <div className={`h-1.5 w-1.5 rounded-full ${isSuccess ? "bg-emerald-500" : "bg-rose-500"}`} />
                        </div>

                        {/* Event Content Card */}
                        <div className="space-y-1 bg-muted/10 p-3 rounded-lg border border-border/40 max-w-2xl shadow-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] text-muted-foreground">{event.timestamp}</span>
                            <span className={`text-[9px] px-1 py-0.5 rounded font-black ${isSuccess ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                              {event.status}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-sm">
                            <span className="font-bold text-foreground">{event.activity}</span>
                            <span className="text-xs text-muted-foreground">in</span>
                            <span className="font-semibold text-primary">{event.module}</span>
                            {event.recordRef !== "—" && (
                              <>
                                <span className="text-xs text-muted-foreground">· Ref:</span>
                                <span className="font-mono font-bold text-xs bg-background border px-1 rounded">{event.recordRef}</span>
                              </>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground font-medium pt-1">{event.remarks}</p>
                          
                          {/* context footer */}
                          <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground border-t border-border/30 mt-2 font-mono">
                            <span>Branch: {event.branch}</span>
                            <span>IP: {event.ip}</span>
                            <span>Device: {event.device}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {timelineEvents.length === 0 && (
                    <div className="text-center py-6 text-muted-foreground">No events recorded for this user profiles in selected preset.</div>
                  )}
                </div>
              </Card>
            ) : (
              <div className="text-center py-12 border border-dashed rounded-lg bg-muted/5">
                <Clock className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm font-semibold text-muted-foreground">Please select a user profile above to view their activity sequence.</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Activity Details Slide Drawer Panel */}
      {isDrawerOpen && selectedLog && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity" onClick={() => setIsDrawerOpen(false)} />
          
          {/* Drawer body */}
          <div className="relative w-full max-w-lg bg-background h-full shadow-2xl p-6 overflow-y-auto border-l border-border/80 flex flex-col gap-6 animate-in slide-in-from-right duration-200">
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-foreground">Activity Audit Details</h2>
                <p className="text-[10px] text-muted-foreground font-mono mt-0.5">LOG ID: {selectedLog.id} · status: {selectedLog.status}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsDrawerOpen(false)} className="cursor-pointer hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Info Grid */}
            <div className="space-y-6">
              {/* User Metadata */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b pb-1">User Execution Identity</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground block">User Name</span>
                    <span className="font-bold text-foreground text-sm">{selectedLog.userName}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Role</span>
                    <span className="font-bold text-foreground text-sm">{selectedLog.role}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Employee ID</span>
                    <span className="font-bold text-foreground font-mono">{selectedLog.employeeId}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Branch Location</span>
                    <span className="font-bold text-foreground">{selectedLog.branch}</span>
                  </div>
                </div>
              </div>

              {/* Execution context details */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b pb-1">Context Parameters</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Module Sector</span>
                    <span className="font-bold text-primary">{selectedLog.module}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Activity Performed</span>
                    <span className="font-bold text-foreground">{selectedLog.activity}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Record ID / Ref No</span>
                    <span className="font-bold text-foreground font-mono bg-muted px-1.5 py-0.5 rounded border border-border/80 text-[10px] w-fit block">{selectedLog.recordRef}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Timestamp</span>
                    <span className="font-bold text-foreground font-mono">{selectedLog.timestamp}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">IP Address</span>
                    <span className="font-bold text-foreground font-mono">{selectedLog.ip}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Device OS</span>
                    <span className="font-bold text-foreground">{selectedLog.device}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground block">Browser User-Agent</span>
                    <span className="font-bold text-foreground font-mono">{selectedLog.browser}</span>
                  </div>
                </div>
              </div>

              {/* Remarks block */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b pb-1">Activity Remarks</h3>
                <div className="bg-muted/30 p-3 rounded border text-xs text-foreground font-medium leading-relaxed">
                  {selectedLog.remarks}
                </div>
              </div>

              {/* Payload Delta */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b pb-1">Transaction Payload Delta</h3>
                {deltaTable.length > 0 ? (
                  <div className="overflow-hidden border border-border/70 rounded-lg">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-muted/40 uppercase font-bold text-muted-foreground border-b text-[9px]">
                        <tr>
                          <th className="px-3 py-2">Field</th>
                          <th className="px-3 py-2">Old Value</th>
                          <th className="px-3 py-2">New Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-[11px]">
                        {deltaTable.map((row: any, idx: number) => (
                          <tr key={idx} className="hover:bg-muted/5">
                            <td className="px-3 py-2 font-bold text-foreground truncate max-w-[120px]">{row.field}</td>
                            <td className="px-3 py-2 text-rose-600 line-through bg-rose-50/10 font-mono break-all">{row.oldVal}</td>
                            <td className="px-3 py-2 text-emerald-600 font-bold bg-emerald-50/10 font-mono break-all">{row.newVal}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded bg-rose-500/5 border border-rose-500/10 text-rose-800 break-all">
                      <span className="font-bold text-[9px] uppercase block mb-1">Old State</span>
                      <p className="font-mono">{selectedLog.oldValue}</p>
                    </div>
                    <div className="p-2.5 rounded bg-emerald-500/5 border border-emerald-500/10 text-emerald-800 break-all">
                      <span className="font-bold text-[9px] uppercase block mb-1">New State</span>
                      <p className="font-bold font-mono">{selectedLog.newValue}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 border-t pt-4 mt-auto">
              <Button variant="outline" onClick={() => setIsDrawerOpen(false)} className="flex-1 cursor-pointer h-10 text-xs font-bold">
                Close Inspector
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
