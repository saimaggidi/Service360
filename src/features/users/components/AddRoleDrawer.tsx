import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/data-primitives";
import {
  securityRolesService,
  type PermissionCatalogItem,
} from "../services/security-roles.service";
import { toast } from "sonner";
import { Check, Loader2, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AddRoleInput {
  name: string;
  description: string;
  color: string;
  permissions: string[];
}

export interface AddRoleDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingRoleNames?: string[];
  onSave: (input: AddRoleInput) => Promise<void> | void;
}

const ROLE_THEME_COLORS = [
  "#EF4444",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
];

const MODULE_LABELS: Record<string, string> = {
  overview: "Overview & Dashboard",
  crm_sales: "Sales & CRM",
  operations: "Operations & Inventory",
  contracts: "Contracts & Support",
  finance: "Billing, Procurement & Finance",
  users: "Users Management",
  roles: "Security Roles & Permissions",
  admin: "Administration & Security",
};

const MODULE_ORDER = [
  "overview",
  "crm_sales",
  "operations",
  "contracts",
  "finance",
  "users",
  "roles",
  "admin",
];

/**
 * Side drawer for creating a custom security role with micro-level permission
 * selection, matching the grouped-card layout of RegisterUserDrawer.
 */
export function AddRoleDrawer({
  open,
  onOpenChange,
  existingRoleNames = [],
  onSave,
}: AddRoleDrawerProps) {
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [roleColor, setRoleColor] = useState("#3B82F6");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<PermissionCatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [permSearch, setPermSearch] = useState("");

  const resetForm = useCallback(() => {
    setRoleName("");
    setRoleDescription("");
    setRoleColor("#3B82F6");
    setSelectedPermissions([]);
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      setLoadingCatalog(true);
      const items = await securityRolesService.getPermissionsCatalog();
      setCatalog(items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load permissions catalog";
      toast.error(msg);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      resetForm();
      void loadCatalog();
    }
  }, [open, resetForm, loadCatalog]);

  const groupedCatalog = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    const groups = new Map<string, PermissionCatalogItem[]>();
    for (const item of catalog) {
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.code.toLowerCase().includes(q) &&
        !(item.description || "").toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = groups.get(item.module) ?? [];
      list.push(item);
      groups.set(item.module, list);
    }
    return MODULE_ORDER.filter((m) => groups.has(m)).map((m) => ({
      module: m,
      label: MODULE_LABELS[m] ?? m,
      items: groups.get(m) ?? [],
    }));
  }, [catalog, permSearch]);

  const togglePermission = (code: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const toggleModuleAll = (items: PermissionCatalogItem[]) => {
    const codes = items.map((i) => i.code);
    const allSelected = codes.every((c) => selectedPermissions.includes(c));
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((c) => !codes.includes(c)));
    } else {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...codes])));
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!roleName.trim()) {
      toast.error("Role Name is required");
      return;
    }

    const normalizedName = roleName.trim().toLowerCase();
    if (existingRoleNames.some((n) => n.toLowerCase() === normalizedName)) {
      toast.error("A role with this name already exists");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        name: roleName.trim(),
        description: roleDescription.trim() || "Custom security access role.",
        color: roleColor,
        permissions: selectedPermissions,
      });
      resetForm();
      onOpenChange(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create security role";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        hideCloseButton
        className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l shadow-2xl"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              New · Role
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">Add Custom Security Role</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define a custom security role and select the exact modules &amp; permissions it can access.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="cursor-pointer h-8 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSubmit()}
              disabled={isSubmitting}
              className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs h-8 text-xs px-3.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Create Security Role
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Grouped Card Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 overflow-y-auto bg-muted/15">
          {/* Section 1: Role Identity */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Role identity</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Name and scope of responsibilities for this security role
              </p>
            </div>

            <Field label="Role Name" required>
              <Input
                placeholder="e.g. Senior Auditor"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                className="h-10 bg-background text-sm"
                required
              />
            </Field>

            <Field label="Role Description">
              <Textarea
                placeholder="Brief scope of responsibilities..."
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
                rows={2}
                className="resize-none text-sm bg-background leading-relaxed"
              />
            </Field>
          </div>

          {/* Section 2: Badge Appearance */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Badge appearance</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Choose a theme color used to identify this role across users and matrices
              </p>
            </div>

            <Field label="Security Badge Theme Color">
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold text-white shadow-xs shrink-0"
                  style={{ backgroundColor: roleColor }}
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>{roleName.trim() || "Role Preview"}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ROLE_THEME_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={cn(
                        "h-7 w-7 rounded-full border transition hover:scale-110 cursor-pointer",
                        roleColor === color && "ring-2 ring-primary ring-offset-2"
                      )}
                      style={{ backgroundColor: color }}
                      onClick={() => setRoleColor(color)}
                      aria-label={`Select color ${color}`}
                    />
                  ))}
                </div>
              </div>
            </Field>
          </div>

          {/* Section 3: Micro-Level Permissions */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Access Permissions ({selectedPermissions.length}/{catalog.length})
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Select which modules and actions users with this role can access
                </p>
              </div>
              {catalog.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs cursor-pointer"
                  onClick={() =>
                    setSelectedPermissions(
                      selectedPermissions.length === catalog.length
                        ? []
                        : catalog.map((c) => c.code)
                    )
                  }
                >
                  {selectedPermissions.length === catalog.length ? "Clear All" : "Select All"}
                </Button>
              )}
            </div>
            <Input
              value={permSearch}
              onChange={(e) => setPermSearch(e.target.value)}
              placeholder="Search permissions (e.g. notification, billing, staff)..."
              className="h-9 bg-background text-xs"
            />

            {loadingCatalog ? (
              <div className="flex items-center gap-2 py-6 justify-center text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading permissions catalog...
              </div>
            ) : (
              <div className="space-y-4">
                {groupedCatalog.map((group) => {
                  const allGroupSelected = group.items.every((i) =>
                    selectedPermissions.includes(i.code)
                  );
                  return (
                    <div
                      key={group.module}
                      className="rounded-lg border border-border/60 overflow-hidden"
                    >
                      <div className="flex items-center justify-between px-3.5 py-2.5 bg-muted/40 border-b border-border/60">
                        <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                          {group.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleModuleAll(group.items)}
                          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {allGroupSelected ? "Unselect module" : "Select all"}
                        </button>
                      </div>
                      <div className="divide-y divide-border/50">
                        {group.items.map((perm) => {
                          const checked = selectedPermissions.includes(perm.code);
                          return (
                            <div
                              key={perm.code}
                              className="flex items-center justify-between px-3.5 py-2.5 bg-background hover:bg-muted/20"
                            >
                              <div className="pr-3">
                                <div className="text-xs font-semibold text-foreground">
                                  {perm.name}
                                </div>
                                {perm.description && (
                                  <div className="text-[11px] text-muted-foreground">
                                    {perm.description}
                                  </div>
                                )}
                              </div>
                              <Switch
                                checked={checked}
                                onCheckedChange={() => togglePermission(perm.code)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
