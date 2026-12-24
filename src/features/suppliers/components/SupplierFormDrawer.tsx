import React, { useState, useEffect, useCallback } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { suppliersService } from "../services/suppliers.service";
import {
  type SupplierRecord,
  type SupplierType,
  SUPPLIER_TYPES,
  type CreateSupplierInput,
  type UpdateSupplierInput,
} from "@/types/supplier.types";
import { toast } from "sonner";
import { isValidTenDigitPhone, sanitizePhoneInput } from "@/lib/phone";
import { Loader2, Palette } from "lucide-react";

export interface SupplierFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (supplierData: Partial<SupplierRecord>) => void | Promise<void>;
  onSuccess?: (supplier: SupplierRecord) => void;
  initialData?: SupplierRecord | null;
  nextSupplierCode?: string;
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="border-border/70 p-4 shadow-[var(--shadow-elegant)]">
      <div className="mb-3">
        <div className="text-sm font-semibold">{title}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div className="space-y-3">{children}</div>
    </Card>
  );
}

function MasterCodeField({ code, isEdit }: { code?: string; isEdit?: boolean }) {
  const hasCode = Boolean(isEdit && code && code !== "Auto-generated");

  return (
    <Field label="Code">
      <div className="relative">
        <Input
          value={hasCode ? code : "Auto-generated"}
          disabled
          className="bg-muted/50 font-mono cursor-not-allowed text-muted-foreground pr-14"
        />
        {!hasCode && (
          <Badge
            variant="secondary"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 pointer-events-none"
          >
            Auto
          </Badge>
        )}
      </div>
    </Field>
  );
}

export function SupplierFormDrawer({
  open,
  onOpenChange,
  onSave,
  onSuccess,
  initialData,
}: SupplierFormDrawerProps) {
  const isEdit = Boolean(initialData?.id || initialData?.supplierId);

  // Form fields matching Master Supplier page & uploaded design
  const [formName, setFormName] = useState("");
  const [formContactPerson, setFormContactPerson] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formSupplierType, setFormSupplierType] = useState<SupplierType>("Distributor");
  const [formGstin, setFormGstin] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(10);
  const [formColor, setFormColor] = useState<string>("#3B82F6");
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ name?: string; phone?: string }>({});

  // Reset form helper
  const resetForm = useCallback(() => {
    setFormName("");
    setFormContactPerson("");
    setFormPhone("");
    setFormEmail("");
    setFormSupplierType("Distributor");
    setFormGstin("");
    setFormAddress("");
    setFormDescription("");
    setFormDisplayOrder(10);
    setFormColor("#3B82F6");
    setFormIsActive(true);
    setValidationErrors({});
  }, []);

  // Sync form when drawer opens or initialData changes
  useEffect(() => {
    if (open) {
      if (initialData) {
        setFormName(initialData.name || "");
        setFormContactPerson(
          initialData.contactPerson ||
            (initialData.contact && initialData.contact !== "N/A" && initialData.contact !== "—"
              ? initialData.contact
              : "")
        );
        setFormPhone(initialData.phone || "");
        setFormEmail(
          initialData.email && initialData.email !== "N/A" && initialData.email !== "—"
            ? initialData.email
            : ""
        );
        const resolvedType =
          initialData.supplierType ||
          (initialData.vendorType as SupplierType) ||
          "Distributor";
        setFormSupplierType(
          SUPPLIER_TYPES.includes(resolvedType as SupplierType)
            ? (resolvedType as SupplierType)
            : "Distributor"
        );
        setFormGstin(
          initialData.gstin ||
            (initialData.gst && initialData.gst !== "N/A" && initialData.gst !== "—"
              ? initialData.gst
              : "")
        );
        setFormAddress(initialData.address || "");
        setFormDescription(initialData.description || initialData.notes || "");
        setFormDisplayOrder(initialData.displayOrder ?? 10);
        setFormColor(initialData.color || "#3B82F6");
        setFormIsActive(initialData.isActive ?? true);
        setValidationErrors({});
      } else {
        resetForm();
      }
    } else {
      resetForm();
    }
  }, [open, initialData, resetForm]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedName = formName.trim();
    const nextErrors: { name?: string; phone?: string } = {};
    if (!trimmedName) {
      nextErrors.name = "Supplier Name is required.";
    }
    if (formPhone.trim() && !isValidTenDigitPhone(formPhone)) {
      nextErrors.phone = "Supplier phone number must be exactly 10 digits.";
    }
    if (nextErrors.name || nextErrors.phone) {
      setValidationErrors(nextErrors);
      toast.error(nextErrors.name || nextErrors.phone || "Please fix the highlighted errors.");
      return;
    }
    setValidationErrors({});

    setIsSubmitting(true);
    try {
      const supplierId = initialData?.id || initialData?.supplierId || "";

      let savedRecord: SupplierRecord;

      if (isEdit && supplierId) {
        const updatePayload: UpdateSupplierInput = {
          name: trimmedName,
          contactPerson: formContactPerson.trim() || null,
          phone: formPhone.trim() || null,
          email: formEmail.trim() || null,
          supplierType: formSupplierType,
          gstin: formGstin.trim().toUpperCase() || null,
          address: formAddress.trim() || null,
          description: formDescription.trim() || null,
          displayOrder: Number(formDisplayOrder) || 10,
          color: formColor.trim() || null,
          isActive: formIsActive,
          isDefault: Boolean(initialData?.isDefault),
        };

        savedRecord = await suppliersService.updateSupplier(supplierId, updatePayload);
        toast.success(`Supplier "${savedRecord.name}" updated successfully!`);
      } else {
        const createPayload: CreateSupplierInput = {
          name: trimmedName,
          contactPerson: formContactPerson.trim() || null,
          phone: formPhone.trim() || null,
          email: formEmail.trim() || null,
          supplierType: formSupplierType,
          gstin: formGstin.trim().toUpperCase() || null,
          address: formAddress.trim() || null,
          description: formDescription.trim() || null,
          displayOrder: Number(formDisplayOrder) || 10,
          color: formColor.trim() || null,
          isActive: formIsActive,
          isDefault: false,
        };

        savedRecord = await suppliersService.createSupplier(createPayload);
        toast.success(`Supplier "${savedRecord.name}" created successfully!`);
      }

      if (onSuccess) {
        onSuccess(savedRecord);
      }
      if (onSave) {
        await onSave(savedRecord);
      }

      onOpenChange(false);
      resetForm();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save supplier";
      toast.error(msg);
      console.error("[SupplierFormDrawer] Error saving supplier:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const codeValue = initialData?.code || initialData?.id;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent hideCloseButton className="w-full sm:max-w-2xl md:max-w-3xl overflow-y-auto p-0 z-50 bg-background border-l shadow-2xl">
        {/* Sticky Header matching Master Supplier */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {isEdit ? "EDIT · SUPPLIER MASTER" : "NEW · SUPPLIER MASTER"}
              </div>
              <h2 className="mt-1 text-lg font-semibold text-foreground">
                {isEdit ? initialData?.name || "Edit Supplier" : "Add Supplier"}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="gap-1.5 font-semibold bg-[#1e293b] text-white hover:bg-[#0f172a] dark:bg-primary dark:text-primary-foreground cursor-pointer shadow-xs"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? "Save Changes" : "Create Supplier"}
              </Button>
            </div>
          </div>
        </div>

        {/* Content matching Master Supplier design */}
        <div className="px-6 py-5 space-y-6">
          <Section title="Supplier Information">
            {/* Row 1: Code (Auto-generated), Supplier Name *, Display Order */}
            <div className="grid grid-cols-3 gap-3">
              <MasterCodeField code={codeValue} isEdit={isEdit} />
              <Field label="Supplier Name" required>
                <Input
                  placeholder="e.g. A-1 Purifier Spares"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (validationErrors.name) setValidationErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className={
                    validationErrors.name
                      ? "bg-background border-destructive focus-visible:ring-destructive"
                      : "bg-background"
                  }
                />
                {validationErrors.name && (
                  <p className="text-[11px] font-medium text-destructive mt-1">{validationErrors.name}</p>
                )}
              </Field>
              <Field label="Display Order">
                <Input
                  type="number"
                  placeholder="10"
                  value={formDisplayOrder}
                  onChange={(e) => setFormDisplayOrder(Number(e.target.value))}
                  className="bg-background"
                />
              </Field>
            </div>

            {/* Row 2: Contact Person, Phone */}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Contact Person">
                <Input
                  value={formContactPerson}
                  onChange={(e) => setFormContactPerson(e.target.value)}
                  placeholder="e.g. Ramesh Sharma"
                  className="bg-background"
                />
              </Field>
              <Field label="Phone">
                <Input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={formPhone}
                  onChange={(e) => {
                    setFormPhone(sanitizePhoneInput(e.target.value));
                    if (validationErrors.phone) setValidationErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="e.g. 9876543210"
                  className={
                    validationErrors.phone
                      ? "bg-background border-destructive focus-visible:ring-destructive"
                      : "bg-background"
                  }
                />
                {validationErrors.phone && (
                  <p className="text-[11px] font-medium text-destructive mt-1">{validationErrors.phone}</p>
                )}
              </Field>
            </div>

            {/* Row 3: Email, Supplier Type */}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Email">
                <Input
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="e.g. contact@supplier.com"
                  className="bg-background"
                />
              </Field>
              <Field label="Supplier Type">
                <Select
                  value={formSupplierType}
                  onValueChange={(val) => setFormSupplierType(val as SupplierType)}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select supplier type..." />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPLIER_TYPES.map((t) => (
                      <SelectItem key={t} value={t} className="cursor-pointer">
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {/* Row 4: GSTIN */}
            <div className="grid grid-cols-2 gap-3">
              <Field label="GSTIN">
                <Input
                  value={formGstin}
                  onChange={(e) => setFormGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 29AAAAA1111A1Z1"
                  className="bg-background uppercase placeholder:normal-case font-mono"
                  maxLength={15}
                />
              </Field>
            </div>

            {/* Row 5: Address */}
            <Field label="Address">
              <Textarea
                rows={2}
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                placeholder="Supplier office/warehouse address"
                className="bg-background resize-none"
              />
            </Field>

            {/* Row 6: Description */}
            <Field label="Description">
              <Textarea
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Supplier notes/remarks"
                className="bg-background resize-none"
              />
            </Field>

            {/* Row 7: Color, Active */}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Color">
                <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
                  <Palette className="h-4 w-4 text-muted-foreground shrink-0" />
                  <input
                    type="color"
                    value={formColor || "#3B82F6"}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="h-6 w-10 cursor-pointer bg-transparent border-0 p-0"
                  />
                  <Input
                    value={formColor || "#3B82F6"}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="h-7 border-0 bg-transparent p-0 text-xs font-mono shadow-none focus-visible:ring-0"
                  />
                </div>
              </Field>

              <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 self-end h-[46px]">
                <div className="text-sm font-medium">Active</div>
                <Switch
                  checked={formIsActive}
                  onCheckedChange={setFormIsActive}
                />
              </div>
            </div>
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
