import { toast } from "sonner";
import type { UserSession } from "@/types/auth.types";

export type PermissionKey =
  // Overview
  | "dashboard:view"
  | "summary:view"
  // Sales & CRM
  | "leads:view"
  | "leads:create"
  | "leads:edit"
  | "leads:convert"
  | "customers:view"
  | "customers:create"
  | "customers:edit"
  | "quotations:view"
  | "quotations:create"
  | "quotations:edit"
  | "quotations:approve_discount"
  | "sales:view"
  | "sales:create"
  | "sales:edit"
  | "referrals:view"
  | "referrals:create"
  | "referrals:edit"
  // Operations
  | "inventory:view"
  | "inventory:create"
  | "inventory:edit"
  | "inventory:view_cost"
  | "inventory:configure"
  | "services:view"
  | "services:create"
  | "services:edit"
  | "services:approve"
  | "services:assign"
  | "services:close"
  // Contracts
  | "amc:view"
  | "amc:create"
  | "amc:edit"
  | "warranty:view"
  | "complaints:view"
  | "complaints:create"
  | "complaints:edit"
  | "remarks:view"
  | "remarks:edit"
  // Finance
  | "billing:view"
  | "billing:create"
  | "billing:edit"
  | "payments:view"
  | "payments:collect"
  | "payments:refund"
  | "expenses:view"
  | "expenses:create"
  | "expenses:edit"
  | "expenses:approve"
  | "purchase:view"
  | "purchase:create"
  | "purchase:edit"
  // Admin
  | "staff:view"
  | "staff:create"
  | "staff:edit"
  | "staff:change_password"
  | "staff_spares:manage"
  | "users:view"
  | "users:create"
  | "users:edit"
  | "roles:manage"
  | "masters:view"
  | "masters:create"
  | "masters:edit"
  | "reports:view"
  | "reports:export"
  | "audit:view"
  | "notifications:view"
  | "settings:manage";

export type { UserSession };

const defaultUser: UserSession = {
  id: "",
  userId: "",
  name: "Guest",
  firstName: "Guest",
  lastName: "",
  email: "",
  role: "Unassigned",
  branch: "",
  organizationName: "",
  securityRole: null,
  permissions: [],
};

export function getActiveUser(): UserSession {
  if (typeof window === "undefined") return defaultUser;
  const savedUser = localStorage.getItem("service360_active_user");
  if (savedUser) {
    try {
      return JSON.parse(savedUser);
    } catch {
      return defaultUser;
    }
  }
  localStorage.setItem("service360_active_user", JSON.stringify(defaultUser));
  return defaultUser;
}

export function setActiveUser(user: UserSession) {
  if (typeof window === "undefined") return;
  localStorage.setItem("service360_active_user", JSON.stringify(user));
  window.dispatchEvent(new Event("storage"));
  window.dispatchEvent(new CustomEvent("rbac-user-changed", { detail: user }));
}

export function isAdministrator(): boolean {
  if (typeof window === "undefined") return false;
  const active = getActiveUser();
  return active.securityRole?.code === "ADMINISTRATOR";
}

export function hasPermission(permission: PermissionKey): boolean {
  if (typeof window === "undefined") return false;
  const activeUser = getActiveUser();

  if (activeUser.securityRole?.code === "ADMINISTRATOR") {
    return true;
  }

  if (Array.isArray(activeUser.permissions)) {
    if (permission === "audit:view") {
      return (
        activeUser.permissions.includes("audit:view") &&
        activeUser.permissions.some((p) => p.endsWith(":edit"))
      );
    }
    return activeUser.permissions.includes(permission);
  }

  return false;
}

export function checkAccess(
  permission: PermissionKey,
  actionName: string = "perform this action"
): boolean {
  const allowed = hasPermission(permission);
  if (!allowed) {
    toast.error(`Access Denied: You do not have permission to ${actionName}.`);
  }
  return allowed;
}
