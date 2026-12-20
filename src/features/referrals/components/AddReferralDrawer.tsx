import React, { useEffect, useState } from "react";
import { StatusBadge } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { isValidTenDigitPhone, sanitizePhoneInput } from "@/lib/phone";
import type {
  CreateReferralInput,
  ReferralDto,
  ReferralStatus,
} from "@/types/referral.types";

const REFERRAL_CATEGORIES = [
  { value: "Customer", label: "Customer" },
  { value: "Technician", label: "Technician" },
  { value: "Employee", label: "Employee" },
  { value: "Channel Partner", label: "Channel Partner" },
  { value: "Agency", label: "Agency" },
  { value: "Dealer", label: "Dealer" },
  { value: "Other", label: "Other" },
] as const;

export interface AddReferralDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialReferral?: ReferralDto | null;
  onSubmit: (
    input: CreateReferralInput,
    editId?: string,
  ) => Promise<void> | void;
}

export function AddReferralDrawer({
  open,
  onOpenChange,
  initialReferral,
  onSubmit,
}: AddReferralDrawerProps) {
  const isEdit = Boolean(initialReferral?.id);

  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [referralCategory, setReferralCategory] = useState("Channel Partner");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [status, setStatus] = useState<ReferralStatus>("Active");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialReferral) {
      setName(initialReferral.name || "");
      setCompanyName(initialReferral.companyName || "");
      setReferralCategory(
        initialReferral.referralCategory || "Channel Partner",
      );
      setPhone(initialReferral.phone || "");
      setEmail(initialReferral.email || "");
      setAddress(initialReferral.address || "");
      setCity(initialReferral.city || "");
      setState(initialReferral.state || "");
      setStatus(initialReferral.status || "Active");
      setRemarks(initialReferral.remarks || "");
    } else {
      setName("");
      setCompanyName("");
      setReferralCategory("Channel Partner");
      setPhone("");
      setEmail("");
      setAddress("");
      setCity("");
      setState("");
      setStatus("Active");
      setRemarks("");
    }
  }, [open, initialReferral]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Referral / Contact Person name is required.");
      return;
    }
    const trimmedPhone = phone.trim();
    if (!isValidTenDigitPhone(trimmedPhone)) {
      toast.error("Mobile number must be exactly 10 digits.");
      return;
    }
    if (!referralCategory.trim()) {
      toast.error("Please select a referral category.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(
        {
          name: trimmedName,
          companyName: companyName.trim() || null,
          referralCategory: referralCategory.trim(),
          phone: trimmedPhone,
          email: email.trim() || null,
          address: address.trim() || null,
          city: city.trim() || null,
          state: state.trim() || null,
          status,
          remarks: remarks.trim() || null,
        },
        initialReferral?.id,
      );
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save referral profile.";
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
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {isEdit ? "Edit · Referral Profile" : "New · Referral Profile"}
              </span>
              <StatusBadge tone={status === "Active" ? "success" : "muted"}>
                {status}
              </StatusBadge>
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">
              {isEdit ? "Edit Referral Profile" : "Add Referral Profile"}
            </h2>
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
              type="submit"
              form="referral-profile-form"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs h-8 text-xs px-3.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                "Update Referral"
              ) : (
                "Create Referral"
              )}
            </Button>
          </div>
        </div>

        <form
          id="referral-profile-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-5 bg-muted/15"
        >
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Referral details</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isEdit
                  ? `Updating ${initialReferral?.code || "referral"}`
                  : "Active referrals appear in Lead Source dropdowns across Leads, Customers & Sales."}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ref-name" className="text-xs font-semibold">
                  Referral / Contact Name{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="ref-name"
                  placeholder="e.g. Ramesh Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ref-company" className="text-xs font-semibold">
                  Company / Agency Name
                </Label>
                <Input
                  id="ref-company"
                  placeholder="e.g. ABC Associates"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Referral Category <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={referralCategory}
                  onValueChange={setReferralCategory}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {REFERRAL_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Status</Label>
                <Select
                  value={status}
                  onValueChange={(val) => setStatus(val as ReferralStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ref-phone" className="text-xs font-semibold">
                  Mobile Number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="ref-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ref-email" className="text-xs font-semibold">
                  Email Address
                </Label>
                <Input
                  id="ref-email"
                  type="email"
                  placeholder="partner@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ref-address" className="text-xs font-semibold">
                Address
              </Label>
              <Input
                id="ref-address"
                placeholder="Street, Area, Landmark"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ref-city" className="text-xs font-semibold">
                  City
                </Label>
                <Input
                  id="ref-city"
                  placeholder="e.g. Pune"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ref-state" className="text-xs font-semibold">
                  State
                </Label>
                <Input
                  id="ref-state"
                  placeholder="e.g. Maharashtra"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ref-remarks" className="text-xs font-semibold">
                Remarks
              </Label>
              <Textarea
                id="ref-remarks"
                rows={3}
                placeholder="Commission terms, territory, or internal notes..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
