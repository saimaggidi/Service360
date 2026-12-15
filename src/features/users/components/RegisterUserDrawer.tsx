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
import { staffService } from "@/features/staff/services/staff.service";
import { generateStrongPassword } from "../utils/password-generator";
import {
  securityRolesService,
  type SecurityRoleOption,
} from "../services/security-roles.service";
import type { StaffOption } from "@/types/staff.types";
import { toast } from "sonner";
import { Check, Eye, EyeOff, Loader2, Lock, Mail, RefreshCw } from "lucide-react";

export type UserAccessStatus = "Active" | "Suspended";

export interface RegisterUserInput {
  staffMemberId?: string | null;
  staffPhone?: string | null;
  name: string;
  email: string;
  password?: string;
  securityRoleId: string;
  securityRoleName: string;
  isActive: boolean;
}

export interface RegisterUserDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingEmails?: string[];
  onSave: (input: RegisterUserInput) => Promise<void> | void;
}

function matchSecurityRoleId(
  staffRoleName: string | undefined | null,
  options: SecurityRoleOption[]
): string {
  if (options.length === 0 || !staffRoleName) return "";

  const exact = options.find((r) => r.name.toLowerCase() === staffRoleName.toLowerCase());
  if (exact) return exact.id;

  const lower = staffRoleName.toLowerCase();
  const findByCode = (code: string) => options.find((r) => r.code === code)?.id ?? "";

  if (lower.includes("admin")) return findByCode("ADMINISTRATOR");
  if (lower.includes("manager")) return findByCode("BRANCH_MANAGER");
  if (lower.includes("sales") || lower.includes("consultant")) {
    return findByCode("SALES_EXECUTIVE");
  }
  if (lower.includes("tech") || lower.includes("engineer")) {
    return findByCode("SERVICE_TECHNICIAN");
  }
  if (lower.includes("account") || lower.includes("audit") || lower.includes("controller")) {
    return findByCode("ACCOUNTS");
  }
  return findByCode("SUPPORT_AGENT");
}

/**
 * Side drawer for registering a new system user, matching the grouped-card
 * layout of LeadFormDrawer and CatalogFormDrawer. Fetches active Office / Sales
 * Staff options from GET /api/staff/options and Security Role options from
 * GET /api/security-roles/options.
 */
export function RegisterUserDrawer({
  open,
  onOpenChange,
  existingEmails = [],
  onSave,
}: RegisterUserDrawerProps) {
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [selectedStaffPhone, setSelectedStaffPhone] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formSecurityRoleId, setFormSecurityRoleId] = useState("");
  const [formStatus, setFormStatus] = useState<UserAccessStatus>("Active");
  const [selectedHasPortalAccount, setSelectedHasPortalAccount] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [officeStaffOptions, setOfficeStaffOptions] = useState<StaffOption[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [securityRoleOptions, setSecurityRoleOptions] = useState<SecurityRoleOption[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);

  const resetForm = useCallback(() => {
    setSelectedStaffId("");
    setSelectedStaffPhone(null);
    setFormName("");
    setFormEmail("");
    setFormPassword("");
    setShowPassword(false);
    setFormSecurityRoleId("");
    setFormStatus("Active");
  }, []);

  const loadDropdownOptions = useCallback(async () => {
    setLoadingStaff(true);
    setLoadingRoles(true);
    const [staffRes, rolesRes] = await Promise.allSettled([
      staffService.getOfficeSalesStaff({ forErpRegistration: true }),
      securityRolesService.getOptions(),
    ]);

    if (staffRes.status === "fulfilled") {
      setOfficeStaffOptions(staffRes.value);
    } else {
      toast.error(staffRes.reason?.message || "Failed to load office staff");
      setOfficeStaffOptions([]);
    }
    setLoadingStaff(false);

    if (rolesRes.status === "fulfilled") {
      setSecurityRoleOptions(rolesRes.value);
    } else {
      toast.error(rolesRes.reason?.message || "Failed to load security roles");
      setSecurityRoleOptions([]);
    }
    setLoadingRoles(false);
  }, []);

  useEffect(() => {
    if (open) {
      resetForm();
      void loadDropdownOptions();
    }
  }, [open, resetForm, loadDropdownOptions]);

  const handleStaffSelect = (staffId: string) => {
    setSelectedStaffId(staffId);
    const staff = officeStaffOptions.find((s) => s.id === staffId);
    if (!staff) return;

    setFormName(staff.name);
    setSelectedStaffPhone(staff.phone ?? null);
    setSelectedHasPortalAccount(Boolean(staff.hasPortalAccount));
    if (staff.hasPortalAccount) {
      setFormPassword("");
    }
    if (staff.email) {
      setFormEmail(staff.email);
    }
    const matchedRoleId = matchSecurityRoleId(staff.role?.name, securityRoleOptions);
    setFormSecurityRoleId(matchedRoleId);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!formName.trim() || !formEmail.trim() || !formSecurityRoleId) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!selectedStaffId) {
      toast.error("Please select an Office / Sales Staff member");
      return;
    }

    const needsLegacyPassword = !selectedHasPortalAccount;
    if (needsLegacyPassword) {
      if (!formPassword.trim()) {
        toast.error("Please enter or generate an initial password");
        return;
      }
      if (formPassword.trim().length < 6) {
        toast.error("Initial password must be at least 6 characters");
        return;
      }
    }

    const normalizedEmail = formEmail.trim().toLowerCase();
    if (existingEmails.some((email) => email.toLowerCase() === normalizedEmail)) {
      toast.error("A user with this email address already exists");
      return;
    }

    const selectedRole = securityRoleOptions.find((r) => r.id === formSecurityRoleId);

    try {
      setIsSubmitting(true);
      await onSave({
        staffMemberId: selectedStaffId || null,
        staffPhone: selectedStaffPhone,
        name: formName.trim(),
        email: normalizedEmail,
        ...(selectedHasPortalAccount ? {} : { password: formPassword }),
        securityRoleId: formSecurityRoleId,
        securityRoleName: selectedRole?.name ?? "User",
        isActive: formStatus === "Active",
      });
      resetForm();
      onOpenChange(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to register user";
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
        {/* Sticky Header matching LeadFormDrawer & CatalogFormDrawer */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              New · User
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">Register New User</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Fill in user credentials, security role, and account access status.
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
                  Registering...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Register User
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Grouped Card Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 overflow-y-auto bg-muted/15">
          {/* Section 1: Staff & Identity */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Staff &amp; identity</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Link an Office / Sales Staff member and verify user profile details
              </p>
            </div>

            <Field label="Select Office Staff Member">
              <Select
                value={selectedStaffId}
                onValueChange={handleStaffSelect}
                disabled={loadingStaff}
              >
                <SelectTrigger className="h-10 text-sm bg-background cursor-pointer">
                  <SelectValue
                    placeholder={
                      loadingStaff ? "Loading Office / Sales Staff..." : "Choose Staff Member"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {loadingStaff ? (
                    <SelectItem value="__loading" disabled>
                      Loading staff options...
                    </SelectItem>
                  ) : officeStaffOptions.length === 0 ? (
                    <SelectItem value="__empty" disabled>
                      No active Office / Sales Staff found
                    </SelectItem>
                  ) : (
                    officeStaffOptions.map((staff) => (
                      <SelectItem key={staff.id} value={staff.id}>
                        {staff.name}
                        {staff.role?.name
                          ? ` (${staff.role.name})`
                          : staff.code
                            ? ` (${staff.code})`
                            : ""}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Name" required>
                <Input
                  placeholder="e.g. Ramesh Kumar"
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
                    type="email"
                    placeholder="e.g. ramesh@service360.in"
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

          {/* Section 2: Credentials & Access */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Security role &amp; access</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Assign an organization-level security role. Staff members sign in using the
                credentials created during Add New Staff.
              </p>
            </div>

            {!selectedStaffId ? (
              <div className="rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
                Select an Office / Sales Staff member above to assign their organization role.
                They will use their existing Staff Portal login credentials.
              </div>
            ) : selectedHasPortalAccount ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 text-xs text-emerald-900">
                <strong>Existing Staff Portal login:</strong> This staff member already has a
                login ID &amp; password from Staff Creation. No new password is required.
              </div>
            ) : (
              <Field label="Initial Password" required>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Generated login password"
                      className="pl-9 pr-9 h-10 bg-background text-sm font-mono"
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFormPassword(generateStrongPassword());
                      setShowPassword(true);
                    }}
                    className="h-10 gap-1.5 px-3 text-xs font-medium shrink-0 cursor-pointer"
                    title="Generate new password"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Generate
                  </Button>
                </div>
              </Field>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Security Role" required>
                <Select
                  value={formSecurityRoleId}
                  onValueChange={setFormSecurityRoleId}
                  disabled={loadingRoles}
                >
                  <SelectTrigger className="h-10 bg-background text-sm cursor-pointer">
                    <SelectValue
                      placeholder={loadingRoles ? "Loading roles..." : "Select Security Role"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {securityRoleOptions.map((r) => (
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
                  onValueChange={(val: UserAccessStatus) => setFormStatus(val)}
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
        </form>
      </SheetContent>
    </Sheet>
  );
}
