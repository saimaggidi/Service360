import React, { useState, useEffect, useCallback } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { sanitizePhoneInput } from "@/lib/phone";
import { mastersService } from "@/features/masters/services/masters.service";
import { staffService } from "@/features/staff/services/staff.service";
import { useAuth } from "@/features/auth";
import { getActiveUser } from "@/lib/permissions";
import type { StaffOption } from "@/types/staff.types";
import type { ExpenseRecord } from "@/types/expense.types";
import { mediaService } from "@/features/media/media.service";
import {
  isMediaUuid,
  uploadSingleMediaDocument,
} from "@/features/media/components/DispatchAttachmentCard";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Download, Check, Loader2, FileText, ChevronsUpDown, Plus, Search } from "lucide-react";

export interface ExpenseClaimInput {
  date: string;
  category: string;
  amount: number;
  submittedBy: string;
  expenseFor: string;
  technician?: string;
  technicianId?: string | null;
  technicianName?: string | null;
  expenseForPersonId?: string | null;
  expenseForPersonName?: string | null;
  expenseForPersonPhone?: string | null;
  expenseForPersonPurpose?: string | null;
  description: string;
  paymentMethod: string;
  paidTo: string;
  receiptAttached: string;
  receiptUrl: string;
  receiptMediaId?: string | null;
}

interface ExpenseForPersonOption {
  id: string;
  name: string;
  phone?: string;
  reasonCategory?: string;
  isActive: boolean;
}

export interface ExpenseClaimDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitClaim: (claim: ExpenseClaimInput, editId?: string) => void | Promise<void>;
  defaultSubmittedBy?: string;
  initialData?: ExpenseRecord | null;
}

function FormSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="border-border/70 p-4 shadow-[var(--shadow-elegant)]">
      <div className="mb-3">
        <div className="text-sm font-semibold text-foreground">{title}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div className="space-y-3">{children}</div>
    </Card>
  );
}

export function ExpenseClaimDrawer({
  open,
  onOpenChange,
  onSubmitClaim,
  defaultSubmittedBy,
  initialData,
}: ExpenseClaimDrawerProps) {
  const isEditMode = Boolean(initialData?.id);
  const { user } = useAuth();
  const loggedInUserName = defaultSubmittedBy || user?.name || getActiveUser()?.name || "Administrator";

  // Option API states
  const [paymentModes, setPaymentModes] = useState<Array<{ id: string; name: string; isDefault?: boolean }>>([]);
  const [loadingPaymentModes, setLoadingPaymentModes] = useState(false);
  const [expenseCategories, setExpenseCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [technicians, setTechnicians] = useState<StaffOption[]>([]);
  const [loadingTechnicians, setLoadingTechnicians] = useState(false);
  const [officeStaff, setOfficeStaff] = useState<StaffOption[]>([]);
  const [loadingOfficeStaff, setLoadingOfficeStaff] = useState(false);
  const [expenseForPersons, setExpenseForPersons] = useState<ExpenseForPersonOption[]>([]);
  const [loadingExpenseForPersons, setLoadingExpenseForPersons] = useState(false);
  const [expenseForPersonsError, setExpenseForPersonsError] = useState<string | null>(null);

  // Operations searchable combobox & manual entry state
  const [opsPopoverOpen, setOpsPopoverOpen] = useState(false);
  const [opsSearch, setOpsSearch] = useState("");
  const [opsMode, setOpsMode] = useState<"master" | "manual">("master");
  const [selectedOpsPersonId, setSelectedOpsPersonId] = useState("");
  const [selectedOpsPersonName, setSelectedOpsPersonName] = useState("");
  const [manualPurpose, setManualPurpose] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");

  // Form states
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);
  const [newCategory, setNewCategory] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newPaymentMethod, setNewPaymentMethod] = useState("");
  const [newExpenseFor, setNewExpenseFor] = useState("Office");
  const [newTechnician, setNewTechnician] = useState("");
  const [newOfficeStaff, setNewOfficeStaff] = useState("");
  const [newPaidTo, setNewPaidTo] = useState("");
  const [paidBy, setPaidBy] = useState(loggedInUserName);
  const [newDescription, setNewDescription] = useState("");
  const [receiptAttached, setReceiptAttached] = useState<File | null>(null);
  const [existingReceiptAttached, setExistingReceiptAttached] = useState("");
  const [existingReceiptUrl, setExistingReceiptUrl] = useState("");
  const [receiptMediaId, setReceiptMediaId] = useState<string | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const resetForm = useCallback(() => {
    setNewDate(new Date().toISOString().split("T")[0]);
    setNewCategory("");
    setNewAmount("");
    setNewPaymentMethod("");
    setNewExpenseFor("Office");
    setNewTechnician("");
    setNewOfficeStaff("");
    setOpsPopoverOpen(false);
    setOpsSearch("");
    setOpsMode("master");
    setSelectedOpsPersonId("");
    setSelectedOpsPersonName("");
    setManualPurpose("");
    setManualName("");
    setManualPhone("");
    setNewPaidTo("");
    setPaidBy(defaultSubmittedBy || user?.name || getActiveUser()?.name || "Administrator");
    setNewDescription("");
    setReceiptAttached(null);
    setExistingReceiptAttached("");
    setExistingReceiptUrl("");
    setReceiptMediaId(null);
  }, [defaultSubmittedBy, user]);

  // Synchronize form values whenever drawer opens in Create or Edit mode
  useEffect(() => {
    if (open) {
      if (initialData) {
        setNewDate(initialData.date || new Date().toISOString().split("T")[0]);
        setNewCategory(initialData.category || "");
        setNewAmount(initialData.amount ? String(initialData.amount) : "");
        setNewPaymentMethod(initialData.paymentMethod || "");
        setNewExpenseFor(initialData.expenseFor || "Office");
        setNewTechnician(initialData.expenseFor === "Technician" ? (initialData.technician || "") : "");
        setNewOfficeStaff(initialData.expenseFor === "Office" ? (initialData.technician || "") : "");
        if (initialData.expenseFor === "Operations") {
          if (initialData.expenseForPersonId) {
            setOpsMode("master");
            setSelectedOpsPersonId(initialData.expenseForPersonId);
            setSelectedOpsPersonName(initialData.expenseForPersonName || "");
            setManualPurpose("");
            setManualName("");
            setManualPhone("");
          } else if (
            initialData.expenseForPersonName ||
            initialData.expenseForPersonPhone ||
            initialData.expenseForPersonPurpose
          ) {
            setOpsMode("manual");
            setSelectedOpsPersonId("");
            setSelectedOpsPersonName("");
            setManualName(initialData.expenseForPersonName || "");
            setManualPhone(initialData.expenseForPersonPhone || "");
            setManualPurpose(initialData.expenseForPersonPurpose || "");
          } else {
            setOpsMode("master");
            setSelectedOpsPersonId("");
            setSelectedOpsPersonName("");
            setManualName("");
            setManualPhone("");
            setManualPurpose("");
          }
        } else {
          setOpsMode("master");
          setSelectedOpsPersonId("");
          setSelectedOpsPersonName("");
          setManualName("");
          setManualPhone("");
          setManualPurpose("");
        }
        setNewPaidTo(initialData.paidTo || "");
        setPaidBy(initialData.submittedBy || loggedInUserName);
        setNewDescription(initialData.description || "");
        setExistingReceiptAttached(initialData.receiptAttached || "");
        setExistingReceiptUrl(initialData.receiptUrl || "");
        setReceiptMediaId(null);
        setReceiptAttached(null);
        if (isMediaUuid(initialData.id)) {
          mediaService
            .list("expense_receipt", initialData.id)
            .then((assets) => {
              const latest = assets[0];
              if (latest) {
                setReceiptMediaId(latest.mediaId);
                setExistingReceiptUrl(latest.url);
                setExistingReceiptAttached(latest.originalName || "Attached Receipt");
              }
            })
            .catch(() => {});
        }
      } else {
        resetForm();
      }
    }
  }, [open, initialData, loggedInUserName, resetForm]);

  // Fetch Option APIs ONLY when drawer is opened (open === true)
  useEffect(() => {
    if (!open) return;

    let isMounted = true;

    async function loadOptions() {
      // 1. Payment Modes
      try {
        setLoadingPaymentModes(true);
        const res = await mastersService.getOptions("payment-modes");
        if (isMounted) {
          const list = Array.isArray(res) ? res : [];
          const mapped = list
            .filter((m) => m.isActive !== false && Boolean(m.name))
            .map((m) => ({
              id: String(m.paymentModeId || m.id || m._id || m.code || m.name),
              name: String(m.name || ""),
              isDefault: Boolean(m.isDefault),
            }));
          setPaymentModes(mapped);
        }
      } catch (err: unknown) {
        console.error("Failed to load payment modes:", err);
      } finally {
        if (isMounted) setLoadingPaymentModes(false);
      }

      // 2. Expense Categories
      try {
        setLoadingCategories(true);
        const res = await mastersService.getOptions("expense-categories");
        if (isMounted) {
          const list = Array.isArray(res) ? res : [];
          const mapped = list
            .filter((c) => c.isActive !== false && Boolean(c.name))
            .map((c) => ({
              id: String(c.expenseCategoryId || c.id || c._id || c.code || c.name),
              name: String(c.name || ""),
            }));
          setExpenseCategories(mapped);
        }
      } catch (err: unknown) {
        console.error("Failed to load expense categories:", err);
      } finally {
        if (isMounted) setLoadingCategories(false);
      }

      // 3. Technicians (Field Agents) & Office / Sales Staff
      try {
        setLoadingTechnicians(true);
        setLoadingOfficeStaff(true);
        const [fieldRes, officeRes] = await Promise.all([
          staffService.getOptions({ staffType: "Field Agent" }).catch(() => []),
          staffService.getOptions({ staffType: "Office / Sales Staff" }).catch(() => []),
        ]);
        const fallbackAll =
          (!fieldRes || fieldRes.length === 0) && (!officeRes || officeRes.length === 0)
            ? await staffService.getOptions().catch(() => [])
            : [];
        if (isMounted) {
          setTechnicians(fieldRes && fieldRes.length > 0 ? fieldRes : fallbackAll);
          setOfficeStaff(officeRes || []);
        }
      } catch (err: unknown) {
        console.error("Failed to load staff options:", err);
      } finally {
        if (isMounted) {
          setLoadingTechnicians(false);
          setLoadingOfficeStaff(false);
        }
      }
      // 4. Expenses For Master (Operations beneficiaries)
      try {
        setLoadingExpenseForPersons(true);
        setExpenseForPersonsError(null);
        const res = await mastersService.getOptions("expense-for-persons");
        if (isMounted) {
          const list = Array.isArray(res) ? res : [];
          setExpenseForPersons(
            list.map((p) => ({
              id: String(p.expenseForPersonId || p.id || p._id || ""),
              name: String(p.name || ""),
              phone: p.phone ? String(p.phone) : undefined,
              reasonCategory: p.reasonCategory ? String(p.reasonCategory) : undefined,
              isActive: p.isActive !== false,
            })).filter((p) => p.id && p.name),
          );
        }
      } catch (err: unknown) {
        if (isMounted) {
          setExpenseForPersonsError(
            err instanceof Error ? err.message : "Failed to load Expenses For options",
          );
        }
      } finally {
        if (isMounted) setLoadingExpenseForPersons(false);
      }
    }

    loadOptions();

    return () => {
      isMounted = false;
    };
  }, [open]);

  // Declarative active dropdown values
  const activePaymentMethod =
    newPaymentMethod ||
    paymentModes.find((m) => m.isDefault)?.name ||
    paymentModes[0]?.name ||
    "Cash";

  const activeCategory =
    newCategory ||
    expenseCategories[0]?.name ||
    (newExpenseFor === "Office" ? "Utilities" : "Travel & Fuel");

  const isStaffExpenseTarget = newExpenseFor === "Technician" || newExpenseFor === "Office";
  const staffOptions = newExpenseFor === "Technician" ? technicians : officeStaff;
  const loadingStaffOptions =
    newExpenseFor === "Technician" ? loadingTechnicians : loadingOfficeStaff;
  const activeStaffSelection =
    newExpenseFor === "Technician"
      ? newTechnician || technicians[0]?.name || ""
      : newExpenseFor === "Office"
        ? newOfficeStaff || officeStaff[0]?.name || ""
        : "";

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!newAmount) {
      toast.error("Please enter a valid expense Amount.");
      return;
    }

    const amt = parseFloat(newAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }

    const resolvedPaymentMethod = newPaymentMethod || activePaymentMethod || "Cash";
    const resolvedCategory = newCategory || activeCategory || "General";
    const resolvedStaffName = isStaffExpenseTarget ? activeStaffSelection : "";
    const selectedStaff = isStaffExpenseTarget
      ? staffOptions.find((s) => s.name === resolvedStaffName)
      : null;
    const resolvedTechnicianId = selectedStaff?.id || null;

    let expenseForPersonId: string | null = null;
    let expenseForPersonName: string | null = null;
    let expenseForPersonPhone: string | null = null;
    let expenseForPersonPurpose: string | null = null;

    if (newExpenseFor === "Operations") {
      if (opsMode === "manual") {
        const cleanPhone = sanitizePhoneInput(manualPhone);
        if (!manualPurpose.trim() || !manualName.trim() || !cleanPhone) {
          toast.error("Please enter Purpose, Name, and Phone Number for manual entry.");
          return;
        }
        if (cleanPhone.length !== 10) {
          toast.error("Please enter a valid 10-digit Phone Number.");
          return;
        }
        expenseForPersonName = manualName.trim();
        expenseForPersonPhone = cleanPhone;
        expenseForPersonPurpose = manualPurpose.trim();
      } else {
        if (!selectedOpsPersonId) {
          toast.error("Please select a person from Expenses For (or choose + Add Manual).");
          return;
        }
        const match = expenseForPersons.find((p) => p.id === selectedOpsPersonId);
        expenseForPersonId = selectedOpsPersonId;
        expenseForPersonName = match?.name || selectedOpsPersonName || null;
        expenseForPersonPhone = match?.phone || null;
        expenseForPersonPurpose = match?.reasonCategory || null;
      }
    }

    const resolvedPaidTo = newExpenseFor === "Technician" ? "" : newPaidTo.trim();
    const resolvedPaidBy = paidBy.trim() || loggedInUserName;

    const finalReceiptName = existingReceiptAttached || receiptAttached?.name || "";
    const finalReceiptUrl = existingReceiptUrl || "";

    onSubmitClaim(
      {
        date: newDate,
        category: resolvedCategory,
        amount: amt,
        submittedBy: resolvedPaidBy,
        expenseFor: newExpenseFor,
        technician: resolvedStaffName,
        technicianId: resolvedTechnicianId,
        technicianName: resolvedStaffName || null,
        expenseForPersonId,
        expenseForPersonName,
        expenseForPersonPhone,
        expenseForPersonPurpose,
        description: newDescription,
        paymentMethod: resolvedPaymentMethod,
        paidTo: resolvedPaidTo,
        receiptAttached: finalReceiptName,
        receiptUrl: finalReceiptUrl,
        receiptMediaId,
      },
      initialData?.id
    );

    onOpenChange(false);
    resetForm();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent hideCloseButton className="w-full sm:max-w-2xl md:max-w-3xl overflow-y-auto p-0 z-50 bg-background border-l shadow-2xl">
        {/* Sticky Header matching SupplierFormDrawer */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {isEditMode ? "EDIT · EXPENSE CLAIM" : "NEW · EXPENSE CLAIM"}
              </div>
              <SheetTitle className="mt-1 text-lg font-semibold text-foreground">
                {isEditMode ? `Edit Expense Claim (${initialData?.code || initialData?.id})` : "New Expense Claim"}
              </SheetTitle>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  resetForm();
                }}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => handleSubmit()}
                className="gap-1.5 font-semibold bg-[#1e293b] text-white hover:bg-[#0f172a] dark:bg-primary dark:text-primary-foreground cursor-pointer shadow-xs"
              >
                {isEditMode ? "Update Claim" : "Submit Claim"}
              </Button>
            </div>
          </div>
        </div>

        {/* Form Content matching SupplierFormDrawer layout */}
        <div className="px-6 py-5 space-y-6">
          <FormSection
            title="Basic Information"
            hint="Expense date, payment method, category and amount"
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expense Date" required>
                <Input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="bg-background"
                />
              </Field>

              <Field label="Payment Mode" required>
                <Select
                  value={activePaymentMethod}
                  onValueChange={setNewPaymentMethod}
                  disabled={loadingPaymentModes && paymentModes.length === 0}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder={loadingPaymentModes ? "Loading modes..." : "Select Payment Mode"} />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingPaymentModes && paymentModes.length === 0 ? (
                      <div className="flex items-center justify-center p-2 text-xs text-muted-foreground gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                        <span>Loading modes...</span>
                      </div>
                    ) : paymentModes.length === 0 ? (
                      <div className="p-2 text-xs text-muted-foreground text-center">No payment modes found</div>
                    ) : (
                      paymentModes.map((mode) => (
                        <SelectItem key={mode.id} value={mode.name}>
                          {mode.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Expense Category" required>
                <Select
                  value={activeCategory}
                  onValueChange={setNewCategory}
                  disabled={loadingCategories && expenseCategories.length === 0}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder={loadingCategories ? "Loading categories..." : "Select Category"} />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingCategories && expenseCategories.length === 0 ? (
                      <div className="flex items-center justify-center p-2 text-xs text-muted-foreground gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                        <span>Loading categories...</span>
                      </div>
                    ) : expenseCategories.length === 0 ? (
                      <div className="p-2 text-xs text-muted-foreground text-center">No categories found</div>
                    ) : (
                      expenseCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Amount (₹)" required>
                <Input
                  type="number"
                  placeholder="0"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="bg-background"
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            title="Allocation & Payout"
            hint="Beneficiary department, technician and payment routing"
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expense For" required>
                <Select value={newExpenseFor} onValueChange={setNewExpenseFor}>
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Office">Office</SelectItem>
                    <SelectItem value="Technician">Technician</SelectItem>
                    <SelectItem value="Operations">Operations</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              {isStaffExpenseTarget ? (
                <Field
                  label={
                    newExpenseFor === "Technician"
                      ? "Select Technician"
                      : "Select Office / Sales Staff"
                  }
                  required
                >
                  <Select
                    value={activeStaffSelection}
                    onValueChange={(val) => {
                      if (newExpenseFor === "Technician") setNewTechnician(val);
                      else setNewOfficeStaff(val);
                    }}
                    disabled={loadingStaffOptions && staffOptions.length === 0}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue
                        placeholder={
                          loadingStaffOptions
                            ? newExpenseFor === "Technician"
                              ? "Loading technicians..."
                              : "Loading office & sales staff..."
                            : newExpenseFor === "Technician"
                              ? "Select Technician"
                              : "Select Office / Sales Staff"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {loadingStaffOptions && staffOptions.length === 0 ? (
                        <div className="flex items-center justify-center p-2 text-xs text-muted-foreground gap-2">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                          <span>
                            {newExpenseFor === "Technician"
                              ? "Loading technicians..."
                              : "Loading office & sales staff..."}
                          </span>
                        </div>
                      ) : staffOptions.length === 0 ? (
                        <div className="p-2 text-xs text-muted-foreground text-center">
                          {newExpenseFor === "Technician"
                            ? "No technicians found"
                            : "No office / sales staff found"}
                        </div>
                      ) : (
                        staffOptions.map((member) => (
                          <SelectItem key={member.id} value={member.name}>
                            <div className="flex items-center justify-between gap-2 w-full">
                              <span>{member.name}</span>
                              {member.code && (
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  {member.code}
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </Field>
              ) : (
                <Field label="Expenses For" required>
                  <Popover open={opsPopoverOpen} onOpenChange={setOpsPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={opsPopoverOpen}
                        className="w-full justify-between font-normal bg-background"
                      >
                        <span className="truncate">
                          {opsMode === "manual"
                            ? manualName.trim()
                              ? `Manual: ${manualName.trim()}`
                              : "+ Add Manual (One-time)"
                            : selectedOpsPersonId
                              ? (() => {
                                  const match = expenseForPersons.find(
                                    (p) => p.id === selectedOpsPersonId,
                                  );
                                  const label = match?.name || selectedOpsPersonName || "Selected";
                                  return match && !match.isActive ? `${label} (Inactive)` : label;
                                })()
                              : loadingExpenseForPersons
                                ? "Loading Expenses For..."
                                : "Select person or + Add Manual"}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[320px] p-0" align="start">
                      <div className="p-2 border-b">
                        <div className="relative">
                          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <Input
                            value={opsSearch}
                            onChange={(e) => setOpsSearch(e.target.value)}
                            placeholder="Search name, phone, reason..."
                            className="h-8 pl-8 text-xs"
                          />
                        </div>
                      </div>
                      <div className="max-h-60 overflow-y-auto p-1">
                        {/* Pinned Top Action: + Add Manual */}
                        <button
                          type="button"
                          onClick={() => {
                            setOpsMode("manual");
                            setSelectedOpsPersonId("");
                            setSelectedOpsPersonName("");
                            setOpsPopoverOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer",
                            opsMode === "manual" && "bg-primary/10",
                          )}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Manual</span>
                        </button>
                        <div className="my-1 border-t" />
                        {loadingExpenseForPersons ? (
                          <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            <span>Loading...</span>
                          </div>
                        ) : expenseForPersonsError ? (
                          <div className="p-3 text-xs text-destructive text-center">
                            {expenseForPersonsError}
                          </div>
                        ) : (() => {
                          const q = opsSearch.trim().toLowerCase();
                          const filtered = expenseForPersons.filter(
                            (p) =>
                              p.isActive &&
                              (!q ||
                                p.name.toLowerCase().includes(q) ||
                                (p.phone || "").toLowerCase().includes(q) ||
                                (p.reasonCategory || "").toLowerCase().includes(q)),
                          );
                          if (filtered.length === 0) {
                            return (
                              <div className="p-3 text-xs text-muted-foreground text-center">
                                No matching Expenses For records
                              </div>
                            );
                          }
                          return filtered.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setOpsMode("master");
                                setSelectedOpsPersonId(p.id);
                                setSelectedOpsPersonName(p.name);
                                setOpsPopoverOpen(false);
                                setOpsSearch("");
                              }}
                              className={cn(
                                "w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-muted cursor-pointer",
                                opsMode === "master" &&
                                  selectedOpsPersonId === p.id &&
                                  "bg-muted font-semibold",
                              )}
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="truncate font-medium text-foreground">{p.name}</span>
                                  {p.reasonCategory && (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] font-medium px-1.5 py-0 h-4 rounded-full bg-primary/5 text-primary border-primary/25 shrink-0"
                                    >
                                      {p.reasonCategory}
                                    </Badge>
                                  )}
                                </div>
                                {p.phone && (
                                  <div className="text-[11px] font-mono text-muted-foreground">
                                    {p.phone}
                                  </div>
                                )}
                              </div>
                              {opsMode === "master" && selectedOpsPersonId === p.id && (
                                <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                              )}
                            </button>
                          ));
                        })()}
                      </div>
                    </PopoverContent>
                  </Popover>
                </Field>
              )}
            </div>

            {newExpenseFor === "Operations" && opsMode === "manual" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
                <Field label="Purpose" required>
                  <Input
                    placeholder="e.g. Freight / Repair"
                    value={manualPurpose}
                    onChange={(e) => setManualPurpose(e.target.value)}
                    className="bg-background"
                  />
                </Field>
                <Field label="Name" required>
                  <Input
                    placeholder="Person / Vendor name"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    className="bg-background"
                  />
                </Field>
                <Field label="Phone Number" required>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile"
                    value={manualPhone}
                    onChange={(e) => setManualPhone(sanitizePhoneInput(e.target.value))}
                    className="bg-background"
                  />
                </Field>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Paid By (Logged-in User)">
                <Input
                  value={paidBy}
                  readOnly
                  disabled
                  className="bg-muted/60 text-muted-foreground cursor-not-allowed select-none font-medium"
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            title="Proof & Remarks"
            hint="Detailed justification and supporting bill / receipt voucher"
          >
            <Field label="Remark / Justification">
              <Textarea
                placeholder="Enter details or notes regarding this expense..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={3}
                className="bg-background resize-none"
              />
            </Field>

            <Field label="Attach Bill / Receipt">
              <div className="relative flex flex-col items-center justify-center rounded-lg border border-dashed border-border/80 bg-muted/20 p-5 text-center transition-colors hover:bg-muted/40 cursor-pointer">
                <Download className="mb-2 h-6 w-6 text-muted-foreground rotate-180" />
                <span className="text-xs font-semibold text-foreground">
                  {uploadingReceipt ? "Uploading bill file…" : "Click to upload bill file"}
                </span>
                <span className="mt-0.5 text-[11px] text-muted-foreground">PDF, PNG, JPG, WEBP files up to 10MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  disabled={uploadingReceipt}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingReceipt(true);
                    try {
                      const uploaded = await uploadSingleMediaDocument("expense_receipt", file, {
                        category: "Expense Receipt",
                      });
                      setReceiptAttached(file);
                      setExistingReceiptAttached(uploaded.name);
                      setExistingReceiptUrl(uploaded.url);
                      setReceiptMediaId(uploaded.mediaId || null);
                      toast.success(`Bill uploaded: ${uploaded.name}`);
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : "Failed to upload bill receipt.");
                    } finally {
                      setUploadingReceipt(false);
                      e.target.value = "";
                    }
                  }}
                />
                {receiptAttached ? (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 animate-in fade-in">
                    <Check className="h-3.5 w-3.5" />
                    <span>New file: {receiptAttached.name}</span>
                  </div>
                ) : existingReceiptAttached ? (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary animate-in fade-in">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Attached: {existingReceiptAttached}</span>
                  </div>
                ) : null}
              </div>
            </Field>
          </FormSection>
        </div>
      </SheetContent>
    </Sheet>
  );
}

