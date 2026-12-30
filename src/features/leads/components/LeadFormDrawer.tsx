import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductSelectCombobox } from "@/components/shared/catalog";
import { CombinedLeadSourceSelect } from "@/components/shared/CombinedLeadSourceSelect";
import type { CombinedLeadSourceType } from "@/types/referral.types";
import { leadService } from "../services/lead.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterOptionItem } from "@/types/masters.types";
import type { MasterLookupItem } from "../hooks/useLeads";
import type { LeadApiItem, CreateLeadInput } from "@/types/lead.types";
import { toSafeDate } from "@/lib/date-utils";
import { toast } from "sonner";
import { isValidTenDigitPhone, sanitizePhoneInput } from "@/lib/phone";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LeadFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (createdLead?: LeadApiItem) => void;
  onSave?: (input: CreateLeadInput) => Promise<LeadApiItem | void> | void;
  sources?: MasterLookupItem[];
  statuses?: MasterLookupItem[];
  products?: MasterLookupItem[];
  defaultSource?: MasterLookupItem | null;
  defaultStatus?: MasterLookupItem | null;
}

export function LeadFormDrawer({
  open,
  onOpenChange,
  onSuccess,
  onSave,
  sources: sourcesProp,
  statuses: statusesProp,
  products: productsProp,
  defaultSource: defaultSourceProp,
  defaultStatus: defaultStatusProp,
}: LeadFormDrawerProps) {
  // Form fields
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formSourceType, setFormSourceType] = useState<CombinedLeadSourceType>("lead_source");
  const [formSourceId, setFormSourceId] = useState<string>("");
  const [formReferralId, setFormReferralId] = useState<string>("");
  const [formRefName, setFormRefName] = useState("");
  const [formRefPhone, setFormRefPhone] = useState("");
  const [formStatusId, setFormStatusId] = useState<string>("");
  const [formProductIds, setFormProductIds] = useState<string[]>([]);
  const [formEstimatedValue, setFormEstimatedValue] = useState<string>("");
  const [formFollowUp, setFormFollowUp] = useState<string>("");
  const [formNote, setFormNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Master Lookup Options (Sources, Statuses, Products)
  const [sources, setSources] = useState<MasterLookupItem[]>(sourcesProp || []);
  const [statuses, setStatuses] = useState<MasterLookupItem[]>(statusesProp || []);
  const [products, setProducts] = useState<MasterLookupItem[]>(productsProp || []);
  const [loadingMasters, setLoadingMasters] = useState(false);

  // Sync props to state if provided
  useEffect(() => {
    if (sourcesProp && sourcesProp.length > 0) setSources(sourcesProp);
  }, [sourcesProp]);

  useEffect(() => {
    if (statusesProp && statusesProp.length > 0) setStatuses(statusesProp);
  }, [statusesProp]);

  useEffect(() => {
    if (productsProp && productsProp.length > 0) setProducts(productsProp);
  }, [productsProp]);

  // Load masters on demand if drawer is opened without preloaded options
  const fetchMastersIfNeeded = useCallback(async () => {
    if (sources.length > 0 && statuses.length > 0 && products.length > 0) return;
    try {
      setLoadingMasters(true);
      const [sourcesRes, statusesRes, productsRes] = await Promise.allSettled([
        mastersService.getOptions("lead-sources"),
        mastersService.getOptions("lead-statuses"),
        mastersService.getOptions("products"),
      ]);

      const extractOptionRecords = (
        res: MasterOptionItem[] | { data?: MasterOptionItem[] } | unknown
      ): MasterOptionItem[] => {
        if (Array.isArray(res)) return res as MasterOptionItem[];
        if (res && typeof res === "object" && "data" in res && Array.isArray((res as { data?: unknown }).data)) {
          return (res as { data: MasterOptionItem[] }).data;
        }
        return [];
      };

      if (sourcesRes.status === "fulfilled") {
        const raw = extractOptionRecords(sourcesRes.value);
        const mapped = raw.map((r) => ({
          id: String(r.leadSourceId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
          code: typeof r.code === "string" ? r.code : undefined,
          color: typeof r.color === "string" ? r.color : undefined,
          isDefault: Boolean(r.isDefault ?? r.default ?? false),
        }));
        if (mapped.length > 0) setSources(mapped);
      }

      if (statusesRes.status === "fulfilled") {
        const raw = extractOptionRecords(statusesRes.value);
        const mapped = raw.map((r) => ({
          id: String(r.leadStatusId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
          code: typeof r.code === "string" ? r.code : undefined,
          color: typeof r.color === "string" ? r.color : undefined,
          isDefault: Boolean(r.isDefault ?? r.default ?? false),
        }));
        if (mapped.length > 0) setStatuses(mapped);
      }

      if (productsRes.status === "fulfilled") {
        const raw = extractOptionRecords(productsRes.value);
        const mapped = raw.map((r) => ({
          id: String(r.productId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || r.productName || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
          code: typeof r.code === "string" ? r.code : (typeof r.sku === "string" ? r.sku : undefined),
          mrp: Number(r.mrp || r.price || r.sellPrice || r.rate || 0),
          price: Number(r.sellPrice || r.price || r.mrp || r.rate || 0),
          stock: r.stock !== undefined && r.stock !== null && !Number.isNaN(Number(r.stock)) ? Number(r.stock) : undefined,
          negativeStockAllowed: Boolean((r as { negativeStockAllowed?: boolean }).negativeStockAllowed),
        }));
        if (mapped.length > 0) setProducts(mapped);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("[LeadFormDrawer] Failed to fetch master options:", message);
    } finally {
      setLoadingMasters(false);
    }
  }, [sources.length, statuses.length, products.length]);

  useEffect(() => {
    if (open) {
      fetchMastersIfNeeded();
    }
  }, [open, fetchMastersIfNeeded]);

  // Default source and status
  const defaultSource = useMemo(() => {
    return defaultSourceProp || sources.find((s) => s.isDefault) || sources[0] || null;
  }, [defaultSourceProp, sources]);

  const defaultStatus = useMemo(() => {
    return defaultStatusProp || statuses.find((st) => st.isDefault) || statuses[0] || null;
  }, [defaultStatusProp, statuses]);

  const selectedSourceType: CombinedLeadSourceType =
    formReferralId ? "referral" : formSourceId ? formSourceType : "lead_source";
  const selectedSourceId =
    selectedSourceType === "lead_source" ? (formSourceId || defaultSource?.id || "") : "";
  const selectedReferralId = selectedSourceType === "referral" ? formReferralId : "";
  const selectedStatusId = formStatusId || defaultStatus?.id || "";

  // Reset form helper
  const resetForm = useCallback(() => {
    setFormName("");
    setFormPhone("");
    setFormEmail("");
    setFormAddress("");
    setFormSourceType("lead_source");
    setFormSourceId("");
    setFormReferralId("");
    setFormRefName("");
    setFormRefPhone("");
    setFormStatusId("");
    setFormProductIds([]);
    setFormEstimatedValue("");
    setFormFollowUp("");
    setFormNote("");
  }, []);

  // Reset when drawer closes
  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open, resetForm]);

  // Dynamic Catalog MRP calculation
  const calculatedCatalogMrp = useMemo(() => {
    return formProductIds.reduce((sum, pId) => {
      const found = products.find((p) => p.id === pId);
      return sum + (found?.mrp || found?.price || 0);
    }, 0);
  }, [formProductIds, products]);

  // Product selection change handler
  const handleProductSelectionChange = (newIds: string[]) => {
    setFormProductIds(newIds);
    const newMrp = newIds.reduce((sum, pId) => {
      const found = products.find((p) => p.id === pId);
      return sum + (found?.mrp || found?.price || 0);
    }, 0);
    setFormEstimatedValue(String(newMrp));
  };

  // Check if selected source is Reference Person
  const isReferencePersonSource = useMemo(() => {
    const selected = sources.find((s) => s.id === selectedSourceId);
    return selected?.name?.toLowerCase().includes("reference") ?? false;
  }, [selectedSourceId, sources]);

  // Submit Handler
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!formName.trim()) {
      toast.error("Customer Name is required");
      return;
    }
    if (!isValidTenDigitPhone(formPhone)) {
      toast.error("Phone number must be exactly 10 digits");
      return;
    }
    if (!formAddress.trim()) {
      toast.error("Address / Location is required");
      return;
    }
    if (formProductIds.length === 0) {
      toast.error("Please select at least one Product Interest");
      return;
    }

    if (isReferencePersonSource && (!formRefName.trim() || !formRefPhone.trim())) {
      toast.error("Referrer Name and Phone are required when Source is Reference Person");
      return;
    }

    setIsSubmitting(true);

    try {
      const nextFollowUpTimestamp = formFollowUp
        ? toSafeDate(formFollowUp)?.getTime()
        : undefined;

      const finalEstimatedValue = formEstimatedValue && !isNaN(Number(formEstimatedValue))
        ? Number(formEstimatedValue)
        : calculatedCatalogMrp;

      const productsPayload = formProductIds.map((pId) => ({
        productId: pId,
        quantity: 1,
      }));

      const payload: CreateLeadInput = {
        customerName: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim(),
        sourceType: selectedSourceType,
        leadSourceId: selectedSourceType === "lead_source" ? (selectedSourceId || null) : null,
        referralId: selectedSourceType === "referral" ? (selectedReferralId || null) : null,
        referrerName: formRefName.trim() || undefined,
        referrerPhone: formRefPhone.trim() || undefined,
        leadStatusId: selectedStatusId || undefined,
        products: productsPayload.length > 0 ? productsPayload : undefined,
        estimatedValue: finalEstimatedValue,
        nextFollowUpAt: nextFollowUpTimestamp,
        initialNote: formNote.trim() || undefined,
      };

      if (onSave) {
        await onSave(payload);
      } else {
        const created = await leadService.createLead(payload);
        toast.success("Lead created successfully!");
        onSuccess?.(created);
      }

      resetForm();
      onOpenChange(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create lead";
      toast.error(message);
      console.error("[LeadFormDrawer] Create lead failed:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent hideCloseButton className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l shadow-2xl">
        {/* Sticky Header matching Add New Product Drawer */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              New · Lead
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">Add New Lead</h2>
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
              onClick={() => handleSubmit()}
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
                  Save Lead
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Grouped Card Form Body matching CatalogFormDrawer */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 overflow-y-auto bg-muted/15">
          {/* Section 1: Lead Identity & Contact */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Lead identity</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Customer contact details, source and follow-up status
              </p>
            </div>
          {/* Customer Name */}
          <Field label="Customer Name" required>
            <Input
              placeholder="e.g. Rajesh Sharma"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="h-10 bg-background text-sm font-normal"
              required
            />
          </Field>

          {/* Phone & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Phone Number" required>
              <Input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={formPhone}
                onChange={(e) => setFormPhone(sanitizePhoneInput(e.target.value))}
                className="h-10 bg-background text-sm font-normal"
                required
              />
            </Field>

            <Field label="Email Address">
              <Input
                type="email"
                placeholder="customer@example.com"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="h-10 bg-background text-sm font-normal"
              />
            </Field>
          </div>

          {/* Lead Source & Lead Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Lead Source" required>
              <CombinedLeadSourceSelect
                sourceType={selectedSourceType}
                leadSourceId={selectedSourceId || null}
                referralId={selectedReferralId || null}
                onChange={(sel) => {
                  setFormSourceType(sel.sourceType);
                  setFormSourceId(sel.leadSourceId || "");
                  setFormReferralId(sel.referralId || "");
                }}
                className="h-10 bg-background text-sm font-normal"
              />
            </Field>

            <Field label="Lead Status" required>
              <Select value={selectedStatusId} onValueChange={setFormStatusId}>
                <SelectTrigger className="h-10 bg-background text-sm font-normal">
                  <SelectValue placeholder={loadingMasters ? "Loading statuses..." : "Select Status"} />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {statuses.map((st) => (
                    <SelectItem key={st.id} value={st.id} className="cursor-pointer text-sm">
                      <div className="flex items-center gap-2 shrink-0">
                        {st.color && (
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: st.color }}
                          />
                        )}
                        <span>{st.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          {/* Conditional Referrer Inputs if Source is Reference Person */}
          {isReferencePersonSource && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border p-3.5 rounded-xl bg-muted/40 animate-in fade-in slide-in-from-top-2 duration-200">
              <Field label="Referrer Name" required>
                <Input
                  placeholder="Enter referrer name"
                  value={formRefName}
                  onChange={(e) => setFormRefName(e.target.value)}
                  className="h-10 bg-background text-sm font-normal"
                  required
                />
              </Field>
              <Field label="Referrer Phone" required>
                <Input
                  placeholder="Enter referrer phone"
                  value={formRefPhone}
                  onChange={(e) => setFormRefPhone(e.target.value)}
                  className="h-10 bg-background text-sm font-normal"
                  required
                />
              </Field>
            </div>
          )}

          {/* Address / Location */}
          <Field label="Address / Location" required>
            <Input
              placeholder="Door no, street, locality, city"
              value={formAddress}
              onChange={(e) => setFormAddress(e.target.value)}
              className="h-10 bg-background text-sm font-normal"
              required
            />
          </Field>
          </div>

          {/* Section 2: Product Interest & Valuation */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Product interest &amp; valuation</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Interested products, scheduled follow-up and estimated deal value
              </p>
            </div>

          {/* Product Interest & Next Follow-up Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Product Interest" required>
              <ProductSelectCombobox
                multiple
                values={formProductIds}
                products={products}
                onChangeMultiple={(ids) => handleProductSelectionChange(ids)}
                placeholder="Select Products"
                className="h-10 text-sm bg-background"
              />
            </Field>

            <Field label="Next Follow-up Date">
              <Input
                type="date"
                value={formFollowUp}
                onChange={(e) => setFormFollowUp(e.target.value)}
                className="h-10 bg-background text-sm font-normal"
              />
            </Field>
          </div>

          {/* Commercial Valuation Box */}
          <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Catalog Total MRP
                </span>
                <div className="text-base font-bold text-foreground">
                  ₹{calculatedCatalogMrp.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {formProductIds.length} Product{formProductIds.length === 1 ? "" : "s"} Selected
                </span>
              </div>
            </div>

            <Field label="Estimated Deal Value (Customer Budget / Target ₹)">
              <div className="space-y-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    type="number"
                    value={formEstimatedValue}
                    onChange={(e) => setFormEstimatedValue(e.target.value)}
                    placeholder="Enter target deal value"
                    className="pl-7 h-10 font-bold text-emerald-600 dark:text-emerald-400 text-sm bg-background"
                  />
                </div>

                {/* Quick Presets */}
                {calculatedCatalogMrp > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground mr-0.5">Presets:</span>
                    {[
                      { label: "0% MRP", factor: 1 },
                      { label: "-5%", factor: 0.95 },
                      { label: "-10%", factor: 0.9 },
                      { label: "-15%", factor: 0.85 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setFormEstimatedValue(String(Math.round(calculatedCatalogMrp * preset.factor)))}
                        className="rounded border border-border/60 bg-background hover:bg-accent px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Field>
          </div>

          </div>

          {/* Section 3: Notes & Remarks */}
          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Notes &amp; remarks</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Customer requirements, inquiry notes or special instructions
              </p>
            </div>

          {/* Initial Note / Remarks */}
          <Field label="Initial Note / Remarks">
            <Textarea
              placeholder="Enter customer requirements, inquiry notes, or special instructions..."
              value={formNote}
              onChange={(e) => setFormNote(e.target.value)}
              rows={3}
              className="resize-none text-sm bg-background leading-relaxed"
            />
          </Field>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
