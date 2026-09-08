import React from "react";
import { hasPermission, PermissionKey } from "@/lib/permissions";
import { ShieldAlert } from "lucide-react";

export interface PermissionGuardProps {
  permission: PermissionKey;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGuard({ permission, children, fallback }: PermissionGuardProps) {
  const allowed = hasPermission(permission);

  if (!allowed) {
    if (fallback !== undefined) return <>{fallback}</>;

    return (
      <div className="flex flex-col items-center justify-center p-8 text-center rounded-lg border border-dashed bg-muted/20">
        <ShieldAlert className="h-10 w-10 text-muted-foreground mb-3" />
        <h3 className="text-base font-semibold text-foreground">Access Restricted</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          You do not have permission to access or perform actions in this module (`{permission}`). Contact your system administrator.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
