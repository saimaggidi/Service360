import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { AddDrawer, Field, StatusBadge, StatCard, DataTable } from "@/components/data-primitives";
import { FilterToggleButton, FilterExpandablePanel, FilterField, EntityCell, ActionCell, ActiveFilterChips, type ActiveFilterChipItem } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  Users, 
  ShieldAlert, 
  UserCheck, 
  Key, 
  Plus, 
  Edit3, 
  Trash2, 
  Search, 
  Check, 
  X,
  Shield,
  Activity,
  MapPin,
  Lock,
  Mail,
  Palette,
  UserCog,
  Eye,
  EyeOff
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getActiveUser } from "@/lib/permissions";



type UserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  status: "Active" | "Suspended" | "Pending";
  lastLogin: string;
};

type RoleItem = {
  id: string;
  name: string;
  description: string;
  color: string;
  userCount: number;
  permissions: {
    crm: string[];
    ops: string[];
    finance: string[];
    admin: string[];
  };
};

const initialUsers: UserRow[] = [
  { id: "USR-001", name: "Anand Krishnan", email: "anand.k@service360.in", role: "Administrator", branch: "BLR-Main", status: "Active", lastLogin: "10 mins ago" },
  { id: "USR-002", name: "Rajesh Gupta", email: "rajesh.g@service360.in", role: "Branch Manager", branch: "HYD-Regional", status: "Active", lastLogin: "2 hours ago" },
  { id: "USR-003", name: "Meera Nair", email: "meera.n@service360.in", role: "Sales Executive", branch: "BLR-Main", status: "Active", lastLogin: "1 day ago" },
  { id: "USR-004", name: "Vikram Malhotra", email: "vikram.m@service360.in", role: "Service Technician", branch: "CHN-Regional", status: "Active", lastLogin: "3 days ago" },
  { id: "USR-005", name: "Priya Sharma", email: "priya.s@service360.in", role: "Accounts", branch: "BLR-Main", status: "Active", lastLogin: "5 mins ago" },
  { id: "USR-006", name: "Suresh Pillai", email: "suresh.p@service360.in", role: "Support Agent", branch: "HYD-Regional", status: "Suspended", lastLogin: "1 week ago" },
  { id: "USR-007", name: "Kiran Patil", email: "kiran.p@service360.in", role: "Sales Executive", branch: "Van-01", status: "Pending", lastLogin: "Never" },
];

const initialRoles: RoleItem[] = [
  {
    id: "ROL-01",
    name: "Administrator",
    description: "Unrestricted master access to all ERP modules, branch configuration, settings, and staff audit trails.",
    color: "#EF4444",
    userCount: 1,
    permissions: {
      crm: ["view_leads", "edit_leads", "convert_leads", "approve_discounts"],
      ops: ["view_stock", "edit_stock", "dispatch_techs", "manage_warehouses"],
      finance: ["view_ledger", "approve_expenses", "generate_invoices", "issue_refunds"],
      admin: ["manage_users", "edit_masters", "view_audit_trail", "erp_config"]
    }
  },
  {
    id: "ROL-02",
    name: "Branch Manager",
    description: "End-to-end branch supervisor. Manages local inventory stock level adjustments, service dispatches, and invoicing.",
    color: "#3B82F6",
    userCount: 1,
    permissions: {
      crm: ["view_leads", "edit_leads", "convert_leads"],
      ops: ["view_stock", "edit_stock", "dispatch_techs", "manage_warehouses"],
      finance: ["view_ledger", "approve_expenses", "generate_invoices"],
      admin: ["manage_users", "edit_masters", "view_audit_trail"]
    }
  },
  {
    id: "ROL-03",
    name: "Sales Executive",
    description: "Standard CRM lead capture pipeline, quotation generation, and converting leads to accounts.",
    color: "#10B981",
    userCount: 2,
    permissions: {
      crm: ["view_leads", "edit_leads", "convert_leads"],
      ops: ["view_stock"],
      finance: ["generate_invoices"],
      admin: []
    }
  },
  {
    id: "ROL-04",
    name: "Service Technician",
    description: "Workforce field app logins. View assigned installations, upload service checklist reports, and check parts availability.",
    color: "#F59E0B",
    userCount: 1,
    permissions: {
      crm: [],
      ops: ["view_stock", "dispatch_techs"],
      finance: [],
      admin: []
    }
  },
  {
    id: "ROL-05",
    name: "Accounts",
    description: "Core billing audits, payment approvals, tracking business expenses, and compiling tax invoices.",
    color: "#8B5CF6",
    userCount: 1,
    permissions: {
      crm: [],
      ops: ["view_stock"],
      finance: ["view_ledger", "approve_expenses", "generate_invoices", "issue_refunds"],
      admin: []
    }
  },
  {
    id: "ROL-06",
    name: "Support Agent",
    description: "Customer service desk logins. Handle client complaints, schedule preventive visits, and check AMC coverage.",
    color: "#EC4899",
    userCount: 1,
    permissions: {
      crm: ["view_leads"],
      ops: ["view_stock", "dispatch_techs"],
      finance: [],
      admin: []
    }
  }
];

const permissionMeta = {
  crm: [
    { key: "view_leads", label: "View Leads & Accounts", desc: "Read CRM contacts and business leads logs" },
    { key: "edit_leads", label: "Create & Edit CRM Leads", desc: "Add new leads, log updates and status changes" },
    { key: "convert_leads", label: "Convert Leads to Accounts", desc: "Register leads into customer database" },
    { key: "approve_discounts", label: "Approve Quotation Discounts", desc: "Authorize custom discounts above baseline limits" }
  ],
  ops: [
    { key: "view_stock", label: "View Inventory & Stock Levels", desc: "Check stock on hand across warehouses" },
    { key: "edit_stock", label: "Adjust Inventory Quantities", desc: "Issue opening stock edits and adjustments" },
    { key: "dispatch_techs", label: "Schedule Dispatch Calls", desc: "Assign field tickets to technician list" },
    { key: "manage_warehouses", label: "Configure Warehouses", desc: "Add or edit warehouses and branches" }
  ],
  finance: [
    { key: "view_ledger", label: "View Payments & ledger", desc: "Review customer payment logs and ledger accounts" },
    { key: "approve_expenses", label: "Approve Staff Claims", desc: "Authorize employee travel and tool expense requests" },
    { key: "generate_invoices", label: "Generate Tax Invoices", desc: "Compile GST invoices and billing statements" },
    { key: "issue_refunds", label: "Issue Payments Refunds", desc: "Process cancellation payouts or settlements" }
  ],
  admin: [
    { key: "manage_users", label: "Manage User Access", desc: "Deactivate, edit roles or register team members" },
    { key: "edit_masters", label: "Manage System Masters", desc: "Edit core Master category items and variables" },
    { key: "view_audit_trail", label: "Inspect Audit Trail Logs", desc: "Inspect user action timestamps and system security logs" },
    { key: "erp_config", label: "Modify ERP Settings", desc: "Change company parameters, tax codes and APIs" }
  ]
};

export function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[]>(() => {
    let list: UserRow[] = initialUsers;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("service360_users");
      if (saved) {
        try {
          list = JSON.parse(saved);
        } catch {
          list = initialUsers;
        }
      }
      const active = getActiveUser();
      if (active && active.email && !list.some((u) => u.email.toLowerCase() === active.email.toLowerCase())) {
        const newUserRow: UserRow = {
          id: active.userId || active.id || `USR-${Date.now()}`,
          name: active.name,
          email: active.email,
          role: active.role || "Administrator",
          branch: active.branch || "HQ / Main Branch",
          status: "Active",
          lastLogin: "Active Now",
        };
        list = [newUserRow, ...list];
      }
    }
    return list;
  });

  const [roles, setRoles] = useState<RoleItem[]>(() => {
    if (typeof window === "undefined") return initialRoles;
    const saved = localStorage.getItem("service360_roles");
    return saved ? JSON.parse(saved) : initialRoles;
  });

  // Local Storage Sync
  useEffect(() => {
    localStorage.setItem("service360_users", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem("service360_roles", JSON.stringify(roles));
  }, [roles]);

  const [activeTab, setActiveTab] = useState("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (roleFilter !== "All") {
      chips.push({
        id: "roleFilter",
        label: "Role",
        value: roleFilter,
        onRemove: () => setRoleFilter("All"),
      });
    }
    if (statusFilter !== "All") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("All"),
      });
    }
    return chips;
  }, [roleFilter, statusFilter]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (roleFilter !== "All") count++;
    if (statusFilter !== "All") count++;
    return count;
  }, [roleFilter, statusFilter]);

  const handleResetFilters = () => {
    setRoleFilter("All");
    setStatusFilter("All");
    setSearchQuery("");
  };

  // Selection drawers
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [selectedRoleForPermissions, setSelectedRoleForPermissions] = useState<RoleItem | null>(null);
  const [isAddingRole, setIsAddingRole] = useState(false);

  // Password reset drawer
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetPassUser, setResetPassUser] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Form inputs for user add/edit
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formRole, setFormRole] = useState("");
  const [formBranch, setFormBranch] = useState("BLR-Main");
  const [formStatus, setFormStatus] = useState<UserRow["status"]>("Active");
  const [formPassword, setFormPassword] = useState("");

  const [selectedStaffId, setSelectedStaffId] = useState("");

  const officeStaffMembers = useMemo(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem("staff_list_data");
    if (!saved) return [
      { id: "STF-101", name: "Anand Krishnan", designation: "Administrator", email: "anand.k@service360.in" },
      { id: "STF-102", name: "Priya Sharma", designation: "Accounts Executive", email: "priya.s@service360.in" },
      { id: "STF-103", name: "Meera Nair", designation: "Operations Lead", email: "meera.n@service360.in" }
    ];
    try {
      const rows = JSON.parse(saved);
      return rows.filter((r: any) => {
        const isField = r.designation === "Field Service Agent" || r.staffType === "Field Agent";
        return !isField;
      });
    } catch (e) {
      return [];
    }
  }, []);

  const handleStaffSelect = (staffId: string) => {
    setSelectedStaffId(staffId);
    const staff = officeStaffMembers.find((s: any) => s.id === staffId);
    if (staff) {
      setFormName(staff.name);
      setFormEmail(staff.email || "");
      if (staff.branch) {
        const bName = staff.branch;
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
      if (staff.status) {
        setFormStatus(staff.status === "Active" ? "Active" : staff.status === "Pending" ? "Pending" : "Suspended");
      }
      const descLower = (staff.designation || "").toLowerCase();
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

  // Form inputs for role add
  const [roleFormName, setRoleFormName] = useState("");
  const [roleFormDesc, setRoleFormDesc] = useState("");
  const [roleFormColor, setRoleFormColor] = useState("#3B82F6");

  // Temporary permissions state during edit
  const [tempPermissions, setTempPermissions] = useState<RoleItem["permissions"] | null>(null);

  // Derived user statistics
  const activeCount = useMemo(() => users.filter(u => u.status === "Active").length, [users]);
  const pendingCount = useMemo(() => users.filter(u => u.status === "Pending").length, [users]);
  const suspendedCount = useMemo(() => users.filter(u => u.status === "Suspended").length, [users]);

  // Filtered Users list
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch = searchQuery.trim() === "" || 
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        u.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === "All" || u.role === roleFilter;
      const matchesStatus = statusFilter === "All" || u.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  // Handle Add User
  const handleOpenAddUser = () => {
    setSelectedStaffId("");
    setFormName("");
    setFormEmail("");
    setFormRole(roles[0]?.name ?? "Sales Executive");
    setFormBranch("BLR-Main");
    setFormStatus("Active");
    setFormPassword("P@ssword123");
    setIsAddingUser(true);
  };

  const handleSaveAddUser = () => {
    if (!formName.trim() || !formEmail.trim() || !formPassword.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }
    
    // Check duplicates
    if (users.some(u => u.email.toLowerCase() === formEmail.toLowerCase())) {
      toast.error("A user with this email address already exists");
      return;
    }

    const newUser: UserRow = {
      id: `USR-${Math.floor(100 + Math.random() * 900)}`,
      name: formName.trim(),
      email: formEmail.trim(),
      role: formRole,
      branch: formBranch,
      status: formStatus,
      lastLogin: "Never"
    };

    setUsers(prev => [...prev, newUser]);
    
    // Update role counts
    setRoles(prev => prev.map(r => r.name === formRole ? { ...r, userCount: r.userCount + 1 } : r));

    setIsAddingUser(false);
    toast.success(`User "${formName}" created successfully`);
  };

  // Handle Edit User
  const handleStartEditUser = (user: UserRow) => {
    setSelectedUser(user);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormRole(user.role);
    setFormBranch(user.branch);
    setFormStatus(user.status);
    setIsEditingUser(true);
  };

  const handleSaveEditUser = () => {
    if (!selectedUser) return;
    if (!formName.trim() || !formEmail.trim()) {
      toast.error("Required fields cannot be empty");
      return;
    }

    const oldRole = selectedUser.role;
    const newRole = formRole;

    const updatedUser: UserRow = {
      ...selectedUser,
      name: formName.trim(),
      email: formEmail.trim(),
      role: newRole,
      branch: formBranch,
      status: formStatus
    };

    setUsers(prev => prev.map(u => u.id === selectedUser.id ? updatedUser : u));

    // Update role counts if role changed
    if (oldRole !== newRole) {
      setRoles(prev => prev.map(r => {
        if (r.name === oldRole) return { ...r, userCount: Math.max(0, r.userCount - 1) };
        if (r.name === newRole) return { ...r, userCount: r.userCount + 1 };
        return r;
      }));
    }

    setIsEditingUser(false);
    setSelectedUser(null);
    toast.success("User profile updated successfully");
  };

  // Delete User
  const handleDeleteUser = (user: UserRow) => {
    if (confirm(`Are you sure you want to delete user ${user.name}?`)) {
      setUsers(prev => prev.filter(u => u.id !== user.id));
      setRoles(prev => prev.map(r => r.name === user.role ? { ...r, userCount: Math.max(0, r.userCount - 1) } : r));
      toast.success(`User ${user.name} has been deleted`);
    }
  };

  // Start permissions edit
  const handleOpenPermissions = (role: RoleItem) => {
    setSelectedRoleForPermissions(role);
    setTempPermissions({
      crm: [...role.permissions.crm],
      ops: [...role.permissions.ops],
      finance: [...role.permissions.finance],
      admin: [...role.permissions.admin]
    });
  };

  // Toggle dynamic permission nodes
  const handleTogglePermission = (group: keyof RoleItem["permissions"], permKey: string) => {
    if (!tempPermissions) return;
    setTempPermissions(prev => {
      if (!prev) return null;
      const list = prev[group];
      const newList = list.includes(permKey) 
        ? list.filter(item => item !== permKey)
        : [...list, permKey];
      return {
        ...prev,
        [group]: newList
      };
    });
  };

  const handleSavePermissions = () => {
    if (!selectedRoleForPermissions || !tempPermissions) return;

    setRoles(prev => prev.map(r => 
      r.id === selectedRoleForPermissions.id 
        ? { ...r, permissions: tempPermissions }
        : r
    ));

    setSelectedRoleForPermissions(null);
    setTempPermissions(null);
    toast.success(`Access permissions updated for role "${selectedRoleForPermissions.name}"`);
  };

  // Password reset handler
  const handleOpenResetPassword = (user: UserRow) => {
    setResetPassUser(user);
    setNewPassword("");
    setShowPassword(false);
    setIsResettingPassword(true);
  };

  const handleSaveResetPassword = () => {
    if (!newPassword.trim() || newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    setIsResettingPassword(false);
    setResetPassUser(null);
    toast.success(`Password updated successfully for ${resetPassUser?.name}`);
  };

  // Add Custom Role
  const handleSaveAddRole = () => {
    if (!roleFormName.trim()) {
      toast.error("Role Name is required");
      return;
    }

    if (roles.some(r => r.name.toLowerCase() === roleFormName.toLowerCase())) {
      toast.error("A role with this name already exists");
      return;
    }

    const newRole: RoleItem = {
      id: `ROL-${String(roles.length + 1).padStart(2, "0")}`,
      name: roleFormName.trim(),
      description: roleFormDesc.trim() || "Custom security access role.",
      color: roleFormColor,
      userCount: 0,
      permissions: {
        crm: [],
        ops: [],
        finance: [],
        admin: []
      }
    };

    setRoles(prev => [...prev, newRole]);
    setIsAddingRole(false);
    toast.success(`Role "${roleFormName}" added. Set its access permissions below.`);
  };

  return (
    <AppShell
      title="Users & Roles"
      subtitle="Configure enterprise workspace logins, branch operations access, and RBAC permissions matrices"
      actions={
        <div className="flex items-center gap-2">
          {activeTab === "users" ? (
            <Button size="sm" onClick={handleOpenAddUser}>
              <Plus className="h-4 w-4" />
              New User
            </Button>
          ) : (
            <Button size="sm" onClick={() => setIsAddingRole(true)}>
              <Plus className="h-4 w-4" />
              New Role
            </Button>
          )}
        </div>
      }
    >
      {/* Tabs list */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles & Security (RBAC)</TabsTrigger>
        </TabsList>

        {/* Tab 1: Staff Users */}
        <TabsContent value="users" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search staff by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 rounded-full border-border/70 pl-9 text-xs"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <FilterToggleButton
                  isOpen={showFilters}
                  onToggle={() => setShowFilters(!showFilters)}
                  activeCount={activeFilterCount}
                />
              </div>
            </div>

            <FilterExpandablePanel
              isOpen={showFilters}
              activeCount={activeFilterCount}
              onReset={handleResetFilters}
              cols={2}
            >
              <FilterField label="System Role">
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="h-9 bg-background border-border">
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Roles</SelectItem>
                    {roles.map(r => (
                      <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Access Status">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 bg-background border-border">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </FilterExpandablePanel>
          </div>

          <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

          <DataTable
            rows={filteredUsers}
            hideCheckbox={true}
            showSlNo={true}
            columns={[
              {
                key: "name",
                header: "Staff Member",
                cell: (row: UserRow) => (
                  <EntityCell
                    title={row.name}
                    subtitle={row.email}
                    avatarFallback={row.name.split(" ").map(w => w[0]).join("").substring(0, 2)}
                  />
                )
              },
              {
                key: "role",
                header: "System Role",
                cell: (row: UserRow) => {
                  const correspondingRole = roles.find(r => r.name === row.role);
                  const badgeColor = correspondingRole ? correspondingRole.color : "#6B7280";
                  return (
                    <span 
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                      style={{ backgroundColor: `${badgeColor}15`, color: badgeColor, border: `1px solid ${badgeColor}25` }}
                    >
                      <Shield className="h-3 w-3" />
                      {row.role}
                    </span>
                  );
                }
              },
              {
                key: "branch",
                header: "Zone/Branch",
                cell: (row: UserRow) => (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{row.branch}</span>
                  </div>
                )
              },
              {
                key: "status",
                header: "Status",
                cell: (row: UserRow) => {
                  const tone = row.status === "Active" ? "success" : row.status === "Pending" ? "warning" : "destructive";
                  return (
                    <StatusBadge tone={tone}>
                      {row.status}
                    </StatusBadge>
                  );
                }
              },
              {
                key: "lastLogin",
                header: "Last Login",
                cell: (row: UserRow) => (
                  <div className="text-muted-foreground">{row.lastLogin}</div>
                )
              },
              {
                key: "action",
                header: "Action",
                align: "right",
                cell: (row: UserRow) => (
                  <ActionCell
                    onView={() => router.navigate({ to: `/users/${row.id}` })}
                  />
                )
              }
            ]}
            onRowClick={(row: UserRow) => router.navigate({ to: `/users/${row.id}` })}
            empty={
              <div className="text-center py-6 text-muted-foreground">
                No users found matching filters.
              </div>
            }
          />
        </TabsContent>

        {/* Tab 2: Roles and Security Matrix */}
        <TabsContent value="roles" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map(r => {
              const totalPermsCount = Object.values(r.permissions).reduce((acc, cur) => acc + cur.length, 0);
              return (
                <Card key={r.id} className="border-border/70 overflow-hidden shadow-[var(--shadow-elegant)] hover:shadow-lg transition-all duration-300">
                  <div className="h-2 w-full" style={{ backgroundColor: r.color }} />
                  <CardContent className="p-5 flex flex-col justify-between h-full min-h-[220px]">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span 
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                          style={{ backgroundColor: `${r.color}15`, color: r.color }}
                        >
                          <Shield className="h-3.5 w-3.5" />
                          {r.name}
                        </span>
                        <Badge variant="secondary" className="font-normal text-xs">
                          {r.userCount} {r.userCount === 1 ? "User" : "Users"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                        {r.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-border/60 flex items-center justify-between mt-4">
                      <span className="text-[11px] text-muted-foreground font-medium">
                        {totalPermsCount} Active Permissions
                      </span>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-8 gap-1.5 hover:bg-muted font-medium text-xs"
                        onClick={() => handleOpenPermissions(r)}
                      >
                        <Lock className="h-3 w-3" />
                        Permissions
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Sheet 1: User Add Drawer */}
      <AddDrawer
        title="Register New User"
        description="Fill in user credentials, choose branch allocation and role level mappings."
        open={isAddingUser}
        onOpenChange={setIsAddingUser}
        onSave={handleSaveAddUser}
        onCancel={() => setIsAddingUser(false)}
        submitLabel="Register User"
      >
        <Field label="Select Office Staff Member" required>
          <Select value={selectedStaffId} onValueChange={handleStaffSelect}>
            <SelectTrigger className="h-10 text-xs cursor-pointer">
              <SelectValue placeholder="Choose Staff Member" />
            </SelectTrigger>
            <SelectContent>
              {officeStaffMembers.map((staff: any) => (
                <SelectItem key={staff.id} value={staff.id}>
                  {staff.name} ({staff.designation})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Name" required>
          <Input 
            placeholder="e.g. Ramesh Kumar" 
            value={formName}
            onChange={e => setFormName(e.target.value)}
          />
        </Field>
        
        <Field label="Email Address" required>
          <div className="relative">
            <Mail className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              type="email"
              placeholder="e.g. ramesh@service360.in" 
              className="pl-9"
              value={formEmail}
              onChange={e => setFormEmail(e.target.value)}
            />
          </div>
        </Field>

        <Field label="Initial Password" required>
          <div className="relative">
            <Lock className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              type={showPassword ? "text" : "password"}
              placeholder="Default login password" 
              className="pl-9"
              value={formPassword}
              onChange={e => setFormPassword(e.target.value)}
            />
            <button 
              type="button" 
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword(p => !p)}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Security Role" required>
            <Select value={formRole} onValueChange={setFormRole}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {roles.map(r => (
                  <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Branch / Zone" required>
            <Select value={formBranch} onValueChange={setFormBranch}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["BLR-Main", "HYD-Regional", "CHN-Regional", "Van-01", "Regional Office"].map(b => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field label="Access Status" required>
          <Select value={formStatus} onValueChange={(val: any) => setFormStatus(val)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Pending">Pending Invite</SelectItem>
              <SelectItem value="Suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </AddDrawer>

      {/* Sheet 2: User Edit Drawer */}
      <AddDrawer
        title="Edit Staff Member"
        description="Update profile settings, branch configuration and account status."
        open={isEditingUser}
        onOpenChange={setIsEditingUser}
        onSave={handleSaveEditUser}
        onCancel={() => {
          setIsEditingUser(false);
          setSelectedUser(null);
        }}
        submitLabel="Apply Changes"
      >
        <Field label="Name" required>
          <Input 
            value={formName}
            onChange={e => setFormName(e.target.value)}
          />
        </Field>
        
        <Field label="Email Address" required>
          <div className="relative">
            <Mail className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              type="email"
              className="pl-9"
              value={formEmail}
              onChange={e => setFormEmail(e.target.value)}
            />
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Security Role" required>
            <Select value={formRole} onValueChange={setFormRole}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {roles.map(r => (
                  <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Branch / Zone" required>
            <Select value={formBranch} onValueChange={setFormBranch}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["BLR-Main", "HYD-Regional", "CHN-Regional", "Van-01", "Regional Office"].map(b => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field label="Access Status" required>
          <Select value={formStatus} onValueChange={(val: any) => setFormStatus(val)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Pending">Pending Invite</SelectItem>
              <SelectItem value="Suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        {selectedUser && (
          <div className="pt-4 border-t flex flex-col gap-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase">Login Administration</label>
            <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg border text-sm">
              <div>
                <div className="font-semibold text-foreground">Password Control</div>
                <div className="text-xs text-muted-foreground">Force reset this staff account password</div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-1.5"
                onClick={() => {
                  setIsEditingUser(false);
                  handleOpenResetPassword(selectedUser);
                }}
              >
                <Key className="h-3.5 w-3.5" />
                Reset Pass
              </Button>
            </div>
          </div>
        )}
      </AddDrawer>

      {/* Sheet 3: Force Password Reset Drawer */}
      <AddDrawer
        title={`Reset Password: ${resetPassUser?.name}`}
        description="Input the new security password for this staff member."
        open={isResettingPassword}
        onOpenChange={setIsResettingPassword}
        onSave={handleSaveResetPassword}
        onCancel={() => {
          setIsResettingPassword(false);
          setResetPassUser(null);
        }}
        submitLabel="Change Password"
      >
        <Field label="New Security Password" required>
          <div className="relative">
            <Lock className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              type={showPassword ? "text" : "password"}
              placeholder="e.g. Min 6 characters" 
              className="pl-9"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
            />
            <button 
              type="button" 
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword(p => !p)}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
      </AddDrawer>

      {/* Sheet 4: Access Permissions Drawer (RBAC Checkbox Sheet) */}
      <Sheet open={!!selectedRoleForPermissions} onOpenChange={(open) => {
        if (!open) {
          setSelectedRoleForPermissions(null);
          setTempPermissions(null);
        }
      }}>
        <SheetContent hideCloseButton className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l">
          {selectedRoleForPermissions && tempPermissions && (
            <>
              {/* Drawer Header */}
              <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: selectedRoleForPermissions.color }}>
                    Security Access Config
                  </div>
                  <h2 className="text-lg font-bold mt-0.5">Permissions Matrix · {selectedRoleForPermissions.name}</h2>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => setSelectedRoleForPermissions(null)}>Cancel</Button>
                  <Button size="sm" onClick={handleSavePermissions}>Save Matrix</Button>
                </div>
              </div>

              {/* Drawer Body - Permissions Checklist Grid */}
              <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                <p className="text-xs text-muted-foreground">
                  Access modifications apply globally to all team members assigned to this security role. Toggle the switches below to restrict or expand ERP workspace access permissions.
                </p>

                {/* CRM Permissions */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    CRM & Sales Modules
                  </h3>
                  <Card className="divide-y border-border/70 overflow-hidden shadow-sm">
                    {permissionMeta.crm.map(p => {
                      const isActive = tempPermissions.crm.includes(p.key);
                      return (
                        <div key={p.key} className="flex items-center justify-between p-4 bg-card hover:bg-muted/10 transition-colors">
                          <div className="space-y-0.5 max-w-[80%]">
                            <div className="text-sm font-semibold text-foreground">{p.label}</div>
                            <div className="text-xs text-muted-foreground leading-relaxed">{p.desc}</div>
                          </div>
                          <Switch 
                            checked={isActive} 
                            onCheckedChange={() => handleTogglePermission("crm", p.key)} 
                          />
                        </div>
                      );
                    })}
                  </Card>
                </div>

                {/* Operations Permissions */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-info" />
                    Operations & Stock Matrix
                  </h3>
                  <Card className="divide-y border-border/70 overflow-hidden shadow-sm">
                    {permissionMeta.ops.map(p => {
                      const isActive = tempPermissions.ops.includes(p.key);
                      return (
                        <div key={p.key} className="flex items-center justify-between p-4 bg-card hover:bg-muted/10 transition-colors">
                          <div className="space-y-0.5 max-w-[80%]">
                            <div className="text-sm font-semibold text-foreground">{p.label}</div>
                            <div className="text-xs text-muted-foreground leading-relaxed">{p.desc}</div>
                          </div>
                          <Switch 
                            checked={isActive} 
                            onCheckedChange={() => handleTogglePermission("ops", p.key)} 
                          />
                        </div>
                      );
                    })}
                  </Card>
                </div>

                {/* Finance Permissions */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-success" />
                    Billing & Finance Ledger
                  </h3>
                  <Card className="divide-y border-border/70 overflow-hidden shadow-sm">
                    {permissionMeta.finance.map(p => {
                      const isActive = tempPermissions.finance.includes(p.key);
                      return (
                        <div key={p.key} className="flex items-center justify-between p-4 bg-card hover:bg-muted/10 transition-colors">
                          <div className="space-y-0.5 max-w-[80%]">
                            <div className="text-sm font-semibold text-foreground">{p.label}</div>
                            <div className="text-xs text-muted-foreground leading-relaxed">{p.desc}</div>
                          </div>
                          <Switch 
                            checked={isActive} 
                            onCheckedChange={() => handleTogglePermission("finance", p.key)} 
                          />
                        </div>
                      );
                    })}
                  </Card>
                </div>

                {/* Administration Permissions */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-destructive" />
                    ERP Settings & System Audits
                  </h3>
                  <Card className="divide-y border-border/70 overflow-hidden shadow-sm">
                    {permissionMeta.admin.map(p => {
                      const isActive = tempPermissions.admin.includes(p.key);
                      return (
                        <div key={p.key} className="flex items-center justify-between p-4 bg-card hover:bg-muted/10 transition-colors">
                          <div className="space-y-0.5 max-w-[80%]">
                            <div className="text-sm font-semibold text-foreground">{p.label}</div>
                            <div className="text-xs text-muted-foreground leading-relaxed">{p.desc}</div>
                          </div>
                          <Switch 
                            checked={isActive} 
                            onCheckedChange={() => handleTogglePermission("admin", p.key)} 
                          />
                        </div>
                      );
                    })}
                  </Card>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Sheet 5: Add New Role Drawer */}
      <AddDrawer
        title="Add Custom Security Role"
        description="Define a new security context rank and custom badge color styling."
        open={isAddingRole}
        onOpenChange={setIsAddingRole}
        onSave={handleSaveAddRole}
        onCancel={() => setIsAddingRole(false)}
        submitLabel="Create Security Role"
      >
        <Field label="Role Name" required>
          <Input 
            placeholder="e.g. Senior Auditor" 
            value={roleFormName}
            onChange={e => setRoleFormName(e.target.value)}
          />
        </Field>
        
        <Field label="Role Description">
          <Input 
            placeholder="Brief scope of responsibilities..." 
            value={roleFormDesc}
            onChange={e => setRoleFormDesc(e.target.value)}
          />
        </Field>

        <Field label="Security Badge Theme Color">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full border shadow-sm shrink-0" style={{ backgroundColor: roleFormColor }} />
            <div className="flex flex-wrap gap-2">
              {["#EF4444", "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#14B8A6", "#6366F1"].map(c => (
                <button
                  key={c}
                  type="button"
                  className={cn(
                    "h-6 w-6 rounded-full border transition hover:scale-110",
                    roleFormColor === c && "ring-2 ring-primary ring-offset-2"
                  )}
                  style={{ backgroundColor: c }}
                  onClick={() => setRoleFormColor(c)}
                />
              ))}
            </div>
          </div>
        </Field>
      </AddDrawer>
    </AppShell>
  );
}
