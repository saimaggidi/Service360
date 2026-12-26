import { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, DataTable } from "@/components/data-primitives";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  EntityCell,
  ActionCell,
  ActiveFilterChips,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Plus,
  Edit3,
  Trash2,
  Search,
  Shield,
  Lock,
  Key,
  Loader2,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { hasPermission, getActiveUser } from "@/lib/permissions";
import { authService } from "@/features/auth/services/auth.service";
import { usersService, type ApiUserDto } from "../services/users.service";
import {
  securityRolesService,
  type PermissionCatalogItem,
  type SecurityRoleItem,
} from "../services/security-roles.service";
import { RegisterUserDrawer, type RegisterUserInput } from "./RegisterUserDrawer";
import { EditUserDrawer, type EditUserInput } from "./EditUserDrawer";
import { ResetPasswordDrawer } from "./ResetPasswordDrawer";
import { AddRoleDrawer, type AddRoleInput } from "./AddRoleDrawer";
import {
  ShareCredentialsDialog,
  type ShareCredentialsData,
} from "./ShareCredentialsDialog";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  securityRoleId: string;
  securityRoleCode: string;
  roleColor: string;
  staffCode: string | null;
  status: "Active" | "Suspended";
  lastLogin: string;
};

const MODULE_META: Array<{ key: string; label: string; dotClass: string }> = [
  { key: "overview", label: "Overview & Dashboard", dotClass: "bg-slate-500" },
  { key: "crm_sales", label: "CRM & Sales Modules", dotClass: "bg-primary" },
  { key: "operations", label: "Operations & Stock Matrix", dotClass: "bg-info" },
  { key: "contracts", label: "Contracts & Support", dotClass: "bg-amber-500" },
  { key: "finance", label: "Billing & Finance Ledger", dotClass: "bg-success" },
  { key: "admin", label: "Administration & Security", dotClass: "bg-destructive" },
  { key: "roles", label: "Security Roles (RBAC)", dotClass: "bg-purple-500" },
  { key: "users", label: "User Accounts & Access", dotClass: "bg-indigo-500" },
];

function formatLastLogin(epochSeconds: number | null): string {
  if (!epochSeconds) return "Never";
  try {
    return new Date(epochSeconds * 1000).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Never";
  }
}

function mapApiUser(u: ApiUserDto): UserRow {
  return {
    id: u.userId || u.id,
    name: u.fullName,
    email: u.email,
    role: u.securityRole?.name ?? "Unassigned",
    securityRoleId: u.securityRoleId ?? u.securityRole?.id ?? "",
    securityRoleCode: u.securityRole?.code ?? "",
    roleColor: u.securityRole?.color ?? "#6B7280",
    staffCode: u.staffCode,
    status: u.isActive ? "Active" : "Suspended",
    lastLogin: formatLastLogin(u.lastLoginDate),
  };
}

export function UsersPage() {
  const canCreateUsers = hasPermission("users:create");
  const canEditUsers = hasPermission("users:edit");
  const canManageRoles = hasPermission("roles:manage");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<SecurityRoleItem[]>([]);
  const [catalog, setCatalog] = useState<PermissionCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [usersList, rolesList, catalogList] = await Promise.all([
        usersService.list(),
        securityRolesService.list(),
        securityRolesService.getPermissionsCatalog(),
      ]);
      setUsers(usersList.map(mapApiUser));
      setRoles(rolesList);
      setCatalog(catalogList);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load users and security roles";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const [activeTab, setActiveTab] = useState("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [permSearch, setPermSearch] = useState("");
  const [globalEditEnabled, setGlobalEditEnabled] = useState(true);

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

  // Drawers & Modals state
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [selectedRoleForPermissions, setSelectedRoleForPermissions] =
    useState<SecurityRoleItem | null>(null);
  const [isAddingRole, setIsAddingRole] = useState(false);
  const [shareCredentials, setShareCredentials] = useState<ShareCredentialsData | null>(null);

  // Password reset drawer
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetPassUser, setResetPassUser] = useState<UserRow | null>(null);

  // Temporary permissions state during edit
  const [tempPermissions, setTempPermissions] = useState<string[] | null>(null);
  const [savingPermissions, setSavingPermissions] = useState(false);

  // Filtered Users list
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === "All" || u.role === roleFilter;
      const matchesStatus = statusFilter === "All" || u.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleSaveAddUser = async (input: RegisterUserInput) => {
    const created = await usersService.create({
      fullName: input.name,
      email: input.email,
      password: input.password,
      securityRoleId: input.securityRoleId,
      staffMemberId: input.staffMemberId ?? null,
      isActive: input.isActive,
    });

    const mapped = mapApiUser(created);
    setUsers((prev) => [mapped, ...prev]);
    setRoles((prev) =>
      prev.map((r) =>
        r.id === input.securityRoleId ? { ...r, userCount: r.userCount + 1 } : r
      )
    );

    if (input.password) {
      toast.success(`User "${input.name}" registered successfully`);
      setShareCredentials({
        name: input.name,
        email: input.email,
        password: input.password,
        roleName: created.securityRole?.name ?? input.securityRoleName,
        phone: created.staffPhone ?? input.staffPhone ?? null,
      });
    } else {
      toast.success(`ERP access granted to "${input.name}" (uses existing Staff Portal login)`);
    }
  };

  // Handle Edit User
  const handleStartEditUser = (user: UserRow) => {
    setSelectedUser(user);
    setIsEditingUser(true);
  };

  const handleSaveEditUser = async (input: EditUserInput) => {
    if (!selectedUser) return;

    const updated = await usersService.update(input.id, {
      fullName: input.name,
      email: input.email,
      securityRoleId: input.securityRoleId || undefined,
      isActive: input.isActive,
    });
    const mapped = mapApiUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === selectedUser.id ? mapped : u)));

    if (selectedUser.securityRoleId !== mapped.securityRoleId) {
      setRoles((prev) =>
        prev.map((r) => {
          if (r.id === selectedUser.securityRoleId) {
            return { ...r, userCount: Math.max(0, r.userCount - 1) };
          }
          if (r.id === mapped.securityRoleId) {
            return { ...r, userCount: r.userCount + 1 };
          }
          return r;
        })
      );
    }

    setSelectedUser(null);
    toast.success("User profile updated successfully");
  };

  // Delete User (revokes ERP Portal role while keeping Staff Portal access active for linked staff)
  const handleDeleteUser = async (user: UserRow) => {
    const promptMsg = user.staffCode
      ? `Revoke ERP / Admin Portal access for ${user.name}? Their Staff Portal login will remain active.`
      : `Are you sure you want to delete user ${user.name}?`;
    if (!confirm(promptMsg)) return;
    try {
      await usersService.remove(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setRoles((prev) =>
        prev.map((r) =>
          r.id === user.securityRoleId ? { ...r, userCount: Math.max(0, r.userCount - 1) } : r
        )
      );
      toast.success(
        user.staffCode
          ? `ERP Portal access revoked for ${user.name} (Staff Portal login remains active)`
          : `User ${user.name} has been deleted`,
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
    }
  };

  // Start permissions edit
  const handleOpenPermissions = (role: SecurityRoleItem) => {
    setSelectedRoleForPermissions(role);
    setTempPermissions([...role.permissions]);
    const hasAnyEditOrAudit = role.permissions.some(
      (code) => code.endsWith(":edit") || code === "audit:view",
    );
    setGlobalEditEnabled(hasAnyEditOrAudit);
  };

  const handleTogglePermission = (permCode: string) => {
    setTempPermissions((prev) => {
      if (!prev) return prev;
      const isCurrentlyOn = prev.includes(permCode);
      const [prefix, action] = permCode.split(":");

      if (isCurrentlyOn) {
        // Turning OFF `<module>:view` also disables dependent `<module>:*` action permissions
        if (action === "view" && prefix) {
          return prev.filter((p) => !p.startsWith(`${prefix}:`));
        }
        return prev.filter((p) => p !== permCode);
      }

      // Turning ON any action permission automatically enables `<module>:view` if present in catalog
      const next = new Set([...prev, permCode]);
      if (prefix && action && action !== "view") {
        const viewCode = `${prefix}:view`;
        if (catalog.some((c) => c.code === viewCode)) {
          next.add(viewCode);
        }
      }
      return Array.from(next);
    });
  };

  const handleToggleModulePermissions = (items: PermissionCatalogItem[]) => {
    setTempPermissions((prev) => {
      if (!prev) return prev;
      const codes = items
        .filter((i) => globalEditEnabled || (!i.code.endsWith(":edit") && i.code !== "audit:view"))
        .map((i) => i.code);
      const allActive = codes.length > 0 && codes.every((c) => prev.includes(c));
      if (allActive) {
        return prev.filter((c) => !codes.includes(c));
      }
      return Array.from(new Set([...prev, ...codes]));
    });
  };

  const handleSavePermissions = async () => {
    if (!selectedRoleForPermissions || !tempPermissions) return;
    try {
      setSavingPermissions(true);
      const updated = await securityRolesService.updatePermissions(
        selectedRoleForPermissions.id,
        tempPermissions
      );
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (getActiveUser().securityRole?.id === updated.id) {
        await authService.refreshSession(true);
      }
      toast.success(`Permissions matrix updated for ${selectedRoleForPermissions.name}`);
      setSelectedRoleForPermissions(null);
      setTempPermissions(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update permissions");
    } finally {
      setSavingPermissions(false);
    }
  };

  // Reset Password
  const handleOpenResetPassword = (user: UserRow) => {
    setResetPassUser(user);
    setIsResettingPassword(true);
  };

  const handleSaveResetPassword = async (userId: string, password: string) => {
    await usersService.resetPassword(userId, password);
    toast.success(`Password updated successfully for ${resetPassUser?.name ?? "user"}`);
    setResetPassUser(null);
  };

  // Add Custom Role
  const handleSaveAddRole = async (input: AddRoleInput) => {
    const created = await securityRolesService.create({
      name: input.name,
      description: input.description,
      color: input.color,
      permissions: input.permissions,
    });
    setRoles((prev) => [...prev, created]);
    toast.success(`Role "${created.name}" created with ${created.permissions.length} permissions.`);
  };

  const handleDeleteCustomRole = async (role: SecurityRoleItem) => {
    if (role.isPermanent) return;
    if (!confirm(`Delete custom security role "${role.name}"?`)) return;
    try {
      await securityRolesService.remove(role.id);
      setRoles((prev) => prev.filter((r) => r.id !== role.id));
      toast.success(`Role "${role.name}" deleted`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete role");
    }
  };

  return (
    <AppShell
      title="Users & Roles"
      actions={
        <div className="flex items-center gap-2">
          {activeTab === "users" && canCreateUsers && (
            <Button size="sm" onClick={() => setIsAddingUser(true)} className="cursor-pointer">
              <Plus className="h-4 w-4 mr-1.5" />
              Add User
            </Button>
          )}
          {activeTab === "roles" && canManageRoles && (
            <Button size="sm" onClick={() => setIsAddingRole(true)} className="cursor-pointer">
              <Plus className="h-4 w-4 mr-1.5" />
              Add Custom Role
            </Button>
          )}
        </div>
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles &amp; Security (RBAC)</TabsTrigger>
        </TabsList>

        {/* Tab 1: Users */}
        <TabsContent value="users" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  name="users-directory-search"
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute("readOnly")}
                  placeholder="Search user by name or email..."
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
              <FilterField label="Security Role">
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="h-9 bg-background border-border">
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Roles</SelectItem>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.name}>
                        {r.name}
                      </SelectItem>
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
                    <SelectItem value="Suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </FilterExpandablePanel>
          </div>

          <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-muted-foreground gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading users...
            </div>
          ) : (
            <DataTable
              rows={filteredUsers}
              hideCheckbox={true}
              showSlNo={true}
              columns={[
                {
                  key: "name",
                  header: "User",
                  cell: (row: UserRow) => (
                    <EntityCell
                      title={row.name}
                      subtitle={row.staffCode ? `${row.staffCode} · ${row.email}` : row.email}
                      avatarFallback={row.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .substring(0, 2)}
                    />
                  ),
                },
                {
                  key: "role",
                  header: "Security Role",
                  cell: (row: UserRow) => (
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: `${row.roleColor}15`,
                        color: row.roleColor,
                        border: `1px solid ${row.roleColor}25`,
                      }}
                    >
                      <Shield className="h-3 w-3" />
                      {row.role}
                    </span>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  cell: (row: UserRow) => (
                    <StatusBadge tone={row.status === "Active" ? "success" : "destructive"}>
                      {row.status}
                    </StatusBadge>
                  ),
                },
                {
                  key: "lastLogin",
                  header: "Last Login",
                  cell: (row: UserRow) => (
                    <div className="text-muted-foreground text-xs">{row.lastLogin}</div>
                  ),
                },
                {
                  key: "action",
                  header: "Action",
                  cell: (row: UserRow) => {
                    if (!canEditUsers) {
                      return <span className="text-xs text-muted-foreground">—</span>;
                    }
                    const isAdminUser =
                      row.securityRoleCode === "ADMINISTRATOR" || row.role === "Administrator";
                    const actions = isAdminUser
                      ? [
                          {
                            label: "Reset Password",
                            icon: Key,
                            onClick: () => handleOpenResetPassword(row),
                          },
                        ]
                      : [
                          {
                            label: "Edit User",
                            icon: Edit3,
                            onClick: () => handleStartEditUser(row),
                          },
                          {
                            label: "Reset Password",
                            icon: Key,
                            onClick: () => handleOpenResetPassword(row),
                          },
                          {
                            label: "Delete User",
                            icon: Trash2,
                            onClick: () => void handleDeleteUser(row),
                          },
                        ];
                    return <ActionCell actions={actions} />;
                  },
                },
              ]}
            />
          )}
        </TabsContent>

        {/* Tab 2: Roles & Security (RBAC) */}
        <TabsContent value="roles" className="mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-muted-foreground gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading security roles...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roles.map((r) => (
                <Card
                  key={r.id}
                  className="shadow-sm border-border/70 flex flex-col justify-between overflow-hidden relative"
                >
                  <div
                    className="h-1.5 w-full absolute top-0 left-0"
                    style={{ backgroundColor: r.color }}
                  />
                  <CardContent className="p-5 flex-1 flex flex-col justify-between pt-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: `${r.color}15`,
                            color: r.color,
                          }}
                        >
                          <Shield className="h-3.5 w-3.5" />
                          {r.name}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {r.isPermanent && (
                            <Badge variant="outline" className="text-[10px] font-medium">
                              Default
                            </Badge>
                          )}
                          <Badge variant="secondary" className="text-[11px] font-semibold">
                            {r.userCount} {r.userCount === 1 ? "User" : "Users"}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                        {r.description || "Custom security access role."}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-border/60 flex items-center justify-between mt-4 gap-2">
                      <span className="text-[11px] text-muted-foreground font-medium">
                        {r.permissions.length} Active {r.permissions.length === 1 ? "Permission" : "Permissions"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {canManageRoles && !r.isPermanent && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive cursor-pointer"
                            onClick={() => void handleDeleteCustomRole(r)}
                            title="Delete custom role"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canManageRoles && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5 hover:bg-muted font-medium text-xs cursor-pointer"
                            onClick={() => handleOpenPermissions(r)}
                          >
                            <Lock className="h-3 w-3" />
                            Permissions
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Sheet 1: Register New User Drawer */}
      <RegisterUserDrawer
        open={isAddingUser}
        onOpenChange={setIsAddingUser}
        existingEmails={users.map((u) => u.email)}
        onSave={handleSaveAddUser}
      />

      {/* WhatsApp Share Credentials Pop-up */}
      <ShareCredentialsDialog
        open={Boolean(shareCredentials)}
        onOpenChange={(open) => {
          if (!open) setShareCredentials(null);
        }}
        credentials={shareCredentials}
      />

      {/* Sheet 2: User Edit Drawer */}
      <EditUserDrawer
        open={isEditingUser}
        onOpenChange={(open) => {
          setIsEditingUser(open);
          if (!open) setSelectedUser(null);
        }}
        user={selectedUser}
        onSave={handleSaveEditUser}
        onRequestResetPassword={(target) => {
          const found = users.find((u) => u.id === target.id) ?? null;
          if (found) handleOpenResetPassword(found);
        }}
      />

      {/* Sheet 3: Force Password Reset Drawer */}
      <ResetPasswordDrawer
        open={isResettingPassword}
        onOpenChange={(open) => {
          setIsResettingPassword(open);
          if (!open) setResetPassUser(null);
        }}
        user={resetPassUser}
        onSave={handleSaveResetPassword}
      />

      {/* Sheet 4: Micro-Level Access Permissions Drawer */}
      <Sheet
        open={Boolean(selectedRoleForPermissions)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedRoleForPermissions(null);
            setTempPermissions(null);
          }
        }}
      >
        <SheetContent
          hideCloseButton
          className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l shadow-2xl"
        >
          {selectedRoleForPermissions && tempPermissions && (
            <>
              <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
                <div>
                  <div
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: selectedRoleForPermissions.color }}
                  >
                    Security Access Config · {tempPermissions.length}/{catalog.length}
                  </div>
                  <h2 className="text-lg font-bold mt-0.5">
                    Permissions Matrix · {selectedRoleForPermissions.name}
                  </h2>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedRoleForPermissions(null)}
                    disabled={savingPermissions}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void handleSavePermissions()}
                    disabled={savingPermissions}
                  >
                    {savingPermissions ? "Saving..." : "Save Matrix"}
                  </Button>
                </div>
              </div>

              <div className="p-6 space-y-5 flex-1 overflow-y-auto bg-muted/15">
                <p className="text-xs text-muted-foreground">
                  Access modifications apply to all users assigned to{" "}
                  <span className="font-semibold text-foreground">
                    {selectedRoleForPermissions.name}
                  </span>
                  . Toggle switches below to restrict or expand micro-level module and action access.
                </p>

                <div className="flex items-center justify-between rounded-lg border border-border/80 bg-card p-3.5 shadow-2xs">
                  <div className="space-y-0.5 pr-4">
                    <div className="text-sm font-semibold text-foreground">
                      Global Edit Access
                    </div>
                    <div className="text-xs text-muted-foreground">
                      When off, all module Edit permissions and Audit Trail access are disabled for this role. Turn on to configure Edit &amp; Audit access per module.
                    </div>
                  </div>
                  <Switch
                    checked={globalEditEnabled}
                    onCheckedChange={(checked) => {
                      setGlobalEditEnabled(checked);
                      if (!checked) {
                        setTempPermissions((prev) =>
                          prev
                            ? prev.filter((code) => !code.endsWith(":edit") && code !== "audit:view")
                            : prev,
                        );
                      }
                    }}
                  />
                </div>

                <Input
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Search permissions (e.g. payments, leads, service, billing)..."
                  className="h-9 bg-background text-xs"
                />

                {[
                  ...MODULE_META,
                  ...(catalog.some((c) => !MODULE_META.some((m) => m.key === c.module))
                    ? [{ key: "__other__", label: "Other Permissions", dotClass: "bg-slate-400" }]
                    : []),
                ].map((mod) => {
                  const q = permSearch.trim().toLowerCase();
                  const items = catalog
                    .filter(
                      (c) =>
                        (mod.key === "__other__"
                          ? !MODULE_META.some((m) => m.key === c.module)
                          : c.module === mod.key) &&
                        (!q ||
                          c.name.toLowerCase().includes(q) ||
                          c.code.toLowerCase().includes(q) ||
                          (c.description || "").toLowerCase().includes(q)),
                    )
                    .sort((a, b) => a.code.localeCompare(b.code));
                  if (items.length === 0) return null;
                  const allSelected = items.every((i) => tempPermissions.includes(i.code));

                  return (
                    <div key={mod.key} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${mod.dotClass}`} />
                          {mod.label}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleToggleModulePermissions(items)}
                          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {allSelected ? "Unselect module" : "Select all"}
                        </button>
                      </div>
                      <Card className="divide-y border-border/70 overflow-hidden shadow-2xs">
                        {items.map((p) => {
                          const isActive = tempPermissions.includes(p.code);
                          const isEditOrAudit = p.code.endsWith(":edit") || p.code === "audit:view";
                          const disabledByGlobal = isEditOrAudit && !globalEditEnabled;
                          const resourceLabel = p.code.split(":")[0]?.replace(/_/g, " ") || "";
                          return (
                            <div
                              key={p.code}
                              className={`flex items-center justify-between p-3.5 bg-card transition-colors ${
                                disabledByGlobal ? "opacity-50" : "hover:bg-muted/10"
                              }`}
                            >
                              <div className="space-y-0.5 max-w-[80%]">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <div className="text-sm font-semibold text-foreground">
                                    {p.name}
                                  </div>
                                  {resourceLabel && (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] font-medium capitalize px-1.5 py-0 h-4 text-muted-foreground"
                                    >
                                      {resourceLabel}
                                    </Badge>
                                  )}
                                </div>
                                {p.description && (
                                  <div className="text-xs text-muted-foreground leading-relaxed">
                                    {p.description}
                                  </div>
                                )}
                              </div>
                              <Switch
                                checked={isActive}
                                disabled={disabledByGlobal}
                                onCheckedChange={() => handleTogglePermission(p.code)}
                              />
                            </div>
                          );
                        })}
                      </Card>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Sheet 5: Add Custom Security Role Drawer */}
      <AddRoleDrawer
        open={isAddingRole}
        onOpenChange={setIsAddingRole}
        existingRoleNames={roles.map((r) => r.name)}
        onSave={handleSaveAddRole}
      />
    </AppShell>
  );
}
