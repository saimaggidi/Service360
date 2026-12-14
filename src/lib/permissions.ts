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
  | "customers:manage"
  | "quotations:view"
  | "quotations:create"
  | "quotations:approve_discount"
  | "sales:view"
  | "sales:create"
  | "referrals:view"
  | "referrals:manage"
  // Operations
  | "inventory:view"
  | "inventory:adjust"
  | "services:view"
  | "services:create"
  | "services:assign"
  | "services:close"
  // Contracts
  | "amc:view"
  | "amc:manage"
  | "warranty:view"
  | "complaints:view"
  | "complaints:manage"
  // Finance
  | "billing:view"
  | "billing:create"
  | "payments:view"
  | "payments:collect"
  | "payments:refund"
  | "expenses:view"
  | "expenses:approve"
  | "purchase:view"
  | "purchase:manage"
  // Admin
  | "staff:view"
  | "staff:manage"
  | "users:view"
  | "users:manage"
  | "roles:manage"
  | "masters:view"
  | "masters:manage"
  | "reports:view"
  | "audit:view"
  | "settings:manage";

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
  if (typeof window === "undefined") return true;
  const active = getActiveUser();
  return (
    active.securityRole?.code === "ADMINISTRATOR" ||
    active.role === "Administrator" ||
    active.role === "Admin"
  );
}

export function hasPermission(permission: PermissionKey): boolean {
  if (typeof window === "undefined") return true;
  const activeUser = getActiveUser();

  if (
    activeUser.securityRole?.code === "ADMINISTRATOR" ||
    activeUser.role === "Administrator" ||
    activeUser.role === "Admin"
  ) {
    return true;
  }

  if (Array.isArray(activeUser.permissions)) {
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
