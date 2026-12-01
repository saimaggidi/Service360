import { toast } from "sonner";

export type PermissionKey =
  // crm & sales
  | "view_leads" | "edit_leads" | "convert_leads" | "approve_discounts"
  // ops & stock
  | "view_stock" | "edit_stock" | "dispatch_techs" | "manage_warehouses"
  // finance ledger
  | "view_ledger" | "approve_expenses" | "generate_invoices" | "issue_refunds"
  // administration
  | "manage_users" | "edit_masters" | "view_audit_trail" | "erp_config";

import type { UserSession } from "@/types/auth.types";
export type { UserSession };

const defaultUser: UserSession = {
  id: "USR-001",
  userId: "USR-001",
  name: "Anand Krishnan",
  firstName: "Anand",
  lastName: "Krishnan",
  email: "anand.k@service360.in",
  role: "Administrator",
  branch: "BLR-Main",
  organizationName: "Service360 Systems",
};

export function getActiveUser(): UserSession {
  if (typeof window === "undefined") return defaultUser;
  const savedUser = localStorage.getItem("service360_active_user");
  if (savedUser) {
    try {
      return JSON.parse(savedUser);
    } catch (e) {
      return defaultUser;
    }
  }
  localStorage.setItem("service360_active_user", JSON.stringify(defaultUser));
  return defaultUser;
}

export function setActiveUser(user: UserSession) {
  if (typeof window === "undefined") return;
  localStorage.setItem("service360_active_user", JSON.stringify(user));
  // Dispatch custom storage event to notify all listening components of the role switch
  window.dispatchEvent(new Event("storage"));
  window.dispatchEvent(new CustomEvent("rbac-user-changed", { detail: user }));
}

interface StoredRolePermission {
  name: string;
  permissions?: {
    crm?: PermissionKey[];
    ops?: PermissionKey[];
    finance?: PermissionKey[];
    admin?: PermissionKey[];
  };
}

export function isAdministrator(): boolean {
  if (typeof window === "undefined") return true;
  const role = getActiveUser().role;
  return role === "Administrator" || role === "Admin";
}

export function hasPermission(permission: PermissionKey): boolean {
  if (typeof window === "undefined") return true;
  const activeUser = getActiveUser();

  // Administrator gets unrestricted bypass access
  if (activeUser.role === "Administrator" || activeUser.role === "Admin") return true;

  const savedRoles = localStorage.getItem("service360_roles");
  if (!savedRoles) return false;

  try {
    const roles = JSON.parse(savedRoles) as StoredRolePermission[];
    const userRole = roles.find((r) => r.name === activeUser.role);
    if (!userRole || !userRole.permissions) return false;

    const { permissions } = userRole;
    return Boolean(
      permissions.crm?.includes(permission) ||
        permissions.ops?.includes(permission) ||
        permissions.finance?.includes(permission) ||
        permissions.admin?.includes(permission)
    );
  } catch {
    return false;
  }
}

export function checkAccess(permission: PermissionKey, actionName: string = "perform this action"): boolean {
  const allowed = hasPermission(permission);
  if (!allowed) {
    toast.error(`Access Denied: You do not have permission to ${actionName}.`);
  }
  return allowed;
}
