import React, { useState, useEffect, useCallback } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  securityRolesService,
  type SecurityRoleOption,
} from "../services/security-roles.service";
import { toast } from "sonner";
import { Check, Key, Loader2, Mail } from "lucide-react";

export type EditUserAccessStatus = "Active" | "Suspended";

export interface EditUserTarget {
  id: string;
  name: string;
  email: string;
  securityRoleId: string;
  status: EditUserAccessStatus;
}

export interface EditUserInput {
  id: string;
  name: string;
  email: string;
  securityRoleId: string;
  isActive: boolean;
}

export interface EditUserDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: EditUserTarget | null;
  onSave: (input: EditUserInput) => Promise<void> | void;
  onRequestResetPassword?: (user: EditUserTarget) => void;
}

/**
 * Side drawer for editing an existing user's profile, security role, and
 * active status, matching the grouped-card layout of RegisterUserDrawer.
 */
export function EditUserDrawer({
  open,
  onOpenChange,
  user,
  onSave,
  onRequestResetPassword,
}: EditUserDrawerProps) {
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formSecurityRoleId, setFormSecurityRoleId] = useState("");
  const [formStatus, setFormStatus] = useState<EditUserAccessStatus>("Active");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [roleOptions, setRoleOptions] = useState<SecurityRoleOption[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);

  const loadRoleOptions = useCallback(async () => {
    try {
      setLoadingRoles(true);
      const options = await securityRolesService.getOptions();
      setRoleOptions(options);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load security roles");
    } finally {
      setLoadingRoles(false);
    }
  }, []);

  useEffect(() => {
    if (open && user) {
      setFormName(user.name);
      setFormEmail(user.email);
      setFormSecurityRoleId(user.securityRoleId);
      setFormStatus(user.status);
      void loadRoleOptions();
    }
  }, [open, user, loadRoleOptions]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!user) return;
    if (!formName.trim() || !formEmail.trim()) {
      toast.error("Required fields cannot be empty");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        id: user.id,
        name: formName.trim(),
        email: formEmail.trim().toLowerCase(),
        securityRoleId: formSecurityRoleId,
        isActive: formStatus === "Active",
      });
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update user");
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
              Edit · User
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">Edit User</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Update user identity, security role assignment, and account status.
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
                  Saving...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Apply Changes
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Grouped Card Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 overflow-y-auto bg-muted/15">
          {/* Section 1: User Identity */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">User identity</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Display name and login email address
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Name" required>
                <Input
                  name="edit-user-full-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="h-10 bg-background text-sm"
                  autoComplete="off"
                  required
                />
              </Field>

              <Field label="Email Address" required>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    name="edit-user-email-address"
                    type="email"
                    className="pl-9 h-10 bg-background text-sm"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    autoComplete="off"
                    required
                  />
                </div>
              </Field>
            </div>
          </div>

          {/* Section 2: Access & Security Role */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Access &amp; security role</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Assign the RBAC security role and control account activation
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Security Role" required>
                <Select
                  value={formSecurityRoleId}
                  onValueChange={setFormSecurityRoleId}
                  disabled={loadingRoles}
                >
                  <SelectTrigger className="h-10 bg-background text-sm cursor-pointer">
                    <SelectValue placeholder={loadingRoles ? "Loading roles..." : "Select role"} />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Access Status" required>
                <Select
                  value={formStatus}
                  onValueChange={(val: EditUserAccessStatus) => setFormStatus(val)}
                >
                  <SelectTrigger className="h-10 bg-background text-sm cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </div>

          {/* Section 3: Login Administration */}
          {user && onRequestResetPassword && (
            <div className="rounded-xl border border-border/70 bg-card p-5 space-y-3 shadow-2xs">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Login administration</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Force reset this user&apos;s login password
                </p>
              </div>
              <div className="flex items-center justify-between p-3.5 bg-muted/30 rounded-lg border border-border/60 text-sm">
                <div>
                  <div className="font-semibold text-foreground text-xs">Password Control</div>
                  <div className="text-[11px] text-muted-foreground">
                    Set or generate a new password for {user.name}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 h-8 text-xs cursor-pointer"
                  onClick={() => {
                    onOpenChange(false);
                    onRequestResetPassword(user);
                  }}
                >
                  <Key className="h-3.5 w-3.5" />
                  Reset Password
                </Button>
              </div>
            </div>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
