import { useEffect, useMemo, useRef, useState } from "react";
import { StatusBadge } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Textarea } from "@/components/ui/textarea";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { customerService } from "@/features/customers/services/customer.service";
import { leadService } from "@/features/leads";
import { formatDateISO } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type { CustomerProduct } from "@/types/customer-product.types";
import type { CustomerOptionItem } from "@/types/customer.types";
import type { LeadProductDetail } from "@/types/lead.types";

interface LeadOptionSuggestion {
  id: string;
  code: string;
  name: string;
  phone: string;
}
import {
  Building2,
  Calendar,
  Clock,
  Loader2,
  MapPin,
  Package,
  Phone,
  PhoneCall,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";

export type FollowUpContactSource = "lead" | "customer" | "manual";
export type ContactLookupScope = "all" | FollowUpContactSource;
export type FollowUpChannel = "Call" | "WhatsApp" | "Email" | "In-person";
export type NewFollowUpInitialStatus =
  "Scheduled" | "Completed" | "Missed" | "Pending";

export interface FollowUpRecordInput {
  customerName: string;
  phone: string;
  productInterest: string;
  type: FollowUpChannel;
  dateTime: string;
  status: NewFollowUpInitialStatus;
  outcome?: string;
  notes?: string;
  address?: string;
  sourceType?: FollowUpContactSource;
  sourceId?: string;
}

export interface NewFollowUpDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: FollowUpRecordInput) => Promise<void> | void;
}

interface LinkedEntity {
  kind: "lead" | "customer";
  id: string;
  code?: string;
  label: string;
}

interface ProfileProductOption {
  id: string;
  label: string;
  meta?: string;
}

const CUSTOM_PRODUCT_SENTINEL = "__custom_product__";

const QUICK_TIME_SLOTS = ["10:00", "11:30", "14:30", "17:00"] as const;

const SCOPE_OPTIONS: ReadonlyArray<{
  value: ContactLookupScope;
  label: string;
}> = [
  { value: "all", label: "All Contacts" },
  { value: "lead", label: "Leads" },
  { value: "customer", label: "Customers" },
  { value: "manual", label: "Manual" },
];

export function NewFollowUpDrawer({
  open,
  onOpenChange,
  onCreate,
}: NewFollowUpDrawerProps) {
  const [lookupScope, setLookupScope] = useState<ContactLookupScope>("all");
  const [linkedEntity, setLinkedEntity] = useState<LinkedEntity | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [productInterest, setProductInterest] = useState("");
  const [address, setAddress] = useState("");

  const [profileProducts, setProfileProducts] = useState<
    ProfileProductOption[]
  >([]);
  const [loadingProfileProducts, setLoadingProfileProducts] = useState(false);
  const [isCustomProductMode, setIsCustomProductMode] = useState(false);

  const [callbackDate, setCallbackDate] = useState("");
  const [callbackTime, setCallbackTime] = useState("11:30");
  const [channel, setChannel] = useState<FollowUpChannel>("Call");
  const [initialStatus, setInitialStatus] =
    useState<NewFollowUpInitialStatus>("Scheduled");
  const [outcomeFeedback, setOutcomeFeedback] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activeField, setActiveField] = useState<"phone" | "name" | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [leadSuggestions, setLeadSuggestions] = useState<LeadOptionSuggestion[]>([]);
  const [customerSuggestions, setCustomerSuggestions] = useState<
    CustomerOptionItem[]
  >([]);

  const searchTimerRef = useRef<number | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const resolveRef = useRef<string>("");
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const detectedSource: FollowUpContactSource = linkedEntity
    ? linkedEntity.kind
    : "manual";

  const sourceBadge = useMemo(() => {
    if (detectedSource === "lead") {
      return { label: "Lead Directory", tone: "info" as const };
    }
    if (detectedSource === "customer") {
      return { label: "Onboarded Customer", tone: "success" as const };
    }
    return { label: "Manual Entry", tone: "muted" as const };
  }, [detectedSource]);

  const resetForm = () => {
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    searchAbortRef.current?.abort();
    resolveRef.current = "";
    setLookupScope("all");
    setLinkedEntity(null);
    setCustomerName("");
    setPhone("");
    setProductInterest("");
    setAddress("");
    setProfileProducts([]);
    setLoadingProfileProducts(false);
    setIsCustomProductMode(false);
    setCallbackDate("");
    setCallbackTime("11:30");
    setChannel("Call");
    setInitialStatus("Scheduled");
    setOutcomeFeedback("");
    setNotes("");
    setActiveField(null);
    setShowSuggestions(false);
    setIsSearching(false);
    setLeadSuggestions([]);
    setCustomerSuggestions([]);
  };

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
      searchAbortRef.current?.abort();
    };
  }, []);

  const runUnifiedSearch = (
    query: string,
    field: "phone" | "name",
    scopeOverride?: ContactLookupScope,
  ) => {
    const scope = scopeOverride ?? lookupScope;
    if (scope === "manual" || linkedEntity) {
      setShowSuggestions(false);
      return;
    }

    setActiveField(field);
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);

    const trimmed = query.trim();
    searchTimerRef.current = window.setTimeout(async () => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      setIsSearching(true);

      try {
        const shouldFetchLeads = scope === "all" || scope === "lead";
        const shouldFetchCustomers = scope === "all" || scope === "customer";

        const [leadsRes, customersRes] = await Promise.all([
          shouldFetchLeads
            ? leadService.getOptions(
                { search: trimmed || undefined, limit: 20 },
                { signal: controller.signal },
              )
            : Promise.resolve([]),
          shouldFetchCustomers
            ? customerService.getOptions(
                { search: trimmed || undefined, isActive: true, limit: 8 },
                { signal: controller.signal },
              )
            : Promise.resolve([]),
        ]);

        if (controller.signal.aborted) return;

        const nextLeads = leadsRes ?? [];
        const nextCustomers = customersRes ?? [];
        setLeadSuggestions(nextLeads);
        setCustomerSuggestions(nextCustomers);
        setShowSuggestions(nextLeads.length > 0 || nextCustomers.length > 0);
      } catch {
        if (!controller.signal.aborted) {
          setLeadSuggestions([]);
          setCustomerSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 220);
  };

  const handleScopeChange = (nextScope: ContactLookupScope) => {
    setLookupScope(nextScope);
    if (nextScope === "manual") {
      setLinkedEntity(null);
      setShowSuggestions(false);
      setLeadSuggestions([]);
      setCustomerSuggestions([]);
      window.setTimeout(() => nameInputRef.current?.focus(), 0);
      return;
    }
    if (!linkedEntity) {
      const seedQuery = activeField === "phone" ? phone : customerName || phone;
      runUnifiedSearch(seedQuery, activeField ?? "name", nextScope);
    }
  };

  const handleSelectLead = async (lead: LeadOptionSuggestion) => {
    resolveRef.current = lead.id;
    setLinkedEntity({
      kind: "lead",
      id: lead.id,
      code: lead.code,
      label: lead.name,
    });
    setCustomerName(lead.name || "");
    setPhone(lead.phone || "");
    const fallbackSummary = "";
    setProductInterest("");
    setAddress("");
    setShowSuggestions(false);
    setProfileProducts([]);
    setIsCustomProductMode(false);
    setLoadingProfileProducts(true);

    try {
      const detail = await leadService.getLeadById(lead.id);
      if (resolveRef.current !== lead.id) return;
      if (detail.customerName) setCustomerName(detail.customerName);
      if (detail.phone) setPhone(detail.phone);
      if (detail.address) setAddress(detail.address);
      const mapped: ProfileProductOption[] = (detail.products ?? []).map(
        (p: LeadProductDetail, idx: number) => ({
          id: p.id || p.productId || `lead-prod-${idx}`,
          label: p.productName || p.productCode || p.productId,
          meta: p.quantity > 1 ? `Qty ${p.quantity}` : undefined,
        }),
      );
      if (mapped.length === 0 && fallbackSummary) {
        mapped.push({ id: "lead-summary", label: fallbackSummary });
      }
      setProfileProducts(mapped);
      if (mapped.length > 0) {
        setProductInterest(mapped[0].label);
        setIsCustomProductMode(false);
      } else {
        setIsCustomProductMode(true);
      }
    } catch {
      if (resolveRef.current !== lead.id) return;
      if (fallbackSummary) {
        setProfileProducts([{ id: "lead-summary", label: fallbackSummary }]);
        setProductInterest(fallbackSummary);
        setIsCustomProductMode(false);
      } else {
        setIsCustomProductMode(true);
      }
    } finally {
      if (resolveRef.current === lead.id) {
        setLoadingProfileProducts(false);
      }
    }
  };

  const handleSelectCustomer = async (cust: CustomerOptionItem) => {
    resolveRef.current = cust.id;
    setLinkedEntity({
      kind: "customer",
      id: cust.id,
      code: cust.code,
      label: cust.name,
    });
    setCustomerName(cust.name || "");
    if (cust.phone) setPhone(cust.phone);
    if (cust.address || cust.city) {
      setAddress(cust.address || cust.city || "");
    }
    setShowSuggestions(false);
    setProfileProducts([]);
    setIsCustomProductMode(false);
    setLoadingProfileProducts(true);

    try {
      const [full, ownedProducts] = await Promise.all([
        customerService.resolveCustomer(cust.id).catch(() => null),
        customerProductService.listByCustomer(cust.id),
      ]);
      if (resolveRef.current !== cust.id) return;

      if (full) {
        if (full.name) setCustomerName(full.name);
        if (full.phone) setPhone(full.phone);
        if (full.billingAddress || full.address || full.city) {
          setAddress(full.billingAddress || full.address || full.city || "");
        }
      }

      const mapped: ProfileProductOption[] = ownedProducts.map(
        (cp: CustomerProduct) => {
          const metaParts = [cp.brand, cp.modelName].filter((v): v is string =>
            Boolean(v && v.trim()),
          );
          return {
            id: cp.id,
            label: cp.productName,
            meta: metaParts.length > 0 ? metaParts.join(" · ") : undefined,
          };
        },
      );
      setProfileProducts(mapped);
      if (mapped.length > 0) {
        setProductInterest(mapped[0].label);
        setIsCustomProductMode(false);
      } else {
        if (full?.industry) {
          setProductInterest(full.industry);
        } else {
          setProductInterest("");
        }
        setIsCustomProductMode(true);
      }
    } catch {
      if (resolveRef.current === cust.id) {
        setIsCustomProductMode(true);
      }
    } finally {
      if (resolveRef.current === cust.id) {
        setLoadingProfileProducts(false);
      }
    }
  };

  const clearLinkedEntity = () => {
    resolveRef.current = "";
    setLinkedEntity(null);
    setProfileProducts([]);
    setLoadingProfileProducts(false);
    setIsCustomProductMode(false);
    setShowSuggestions(false);
  };

  const handleSubmit = async () => {
    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedDate = callbackDate.trim();
    const trimmedTime = callbackTime.trim();

    if (!trimmedName || !trimmedPhone || !trimmedDate || !trimmedTime) {
      toast.error(
        "Please fill in Contact Name, Phone Number, Callback Date, and Time.",
      );
      return;
    }
    if (initialStatus === "Completed" && !outcomeFeedback.trim()) {
      toast.error(
        "Please enter feedback / outcome remarks for a Completed follow-up.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreate({
        customerName: trimmedName,
        phone: trimmedPhone,
        productInterest: productInterest.trim() || "General Inquiry",
        type: channel,
        dateTime: `${trimmedDate} ${trimmedTime}`,
        status: initialStatus,
        outcome: outcomeFeedback.trim() || undefined,
        notes: notes.trim() || undefined,
        address: address.trim() || undefined,
        sourceType: detectedSource,
        sourceId: linkedEntity?.id,
      });

      resetForm();
      onOpenChange(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to create follow-up";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalMatches = leadSuggestions.length + customerSuggestions.length;

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) resetForm();
      }}
    >
      <SheetContent
        hideCloseButton
        className="flex w-full flex-col overflow-hidden p-0 sm:max-w-2xl h-full bg-background border-l shadow-2xl"
      >
        {/* Sticky Header matching LeadFormDrawer */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                New · Follow-up Call
              </span>
              <StatusBadge tone={sourceBadge.tone}>
                {sourceBadge.label}
              </StatusBadge>
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">New Follow-up Call</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="cursor-pointer h-8 text-xs font-medium"
            >
              Cancel
            </Button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 bg-muted/15">
          {/* Section 1: Contact & Source Identification */}
          <Card className="border-border/70 shadow-xs">
            <CardHeader className="border-b bg-muted/20 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="h-4 w-4 text-primary" />
                  1. Contact &amp; Source Identification
                </CardTitle>
                <div className="flex flex-wrap items-center gap-1">
                  {SCOPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleScopeChange(opt.value)}
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                        lookupScope === opt.value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 p-4">
              {linkedEntity ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {linkedEntity.kind === "lead" ? (
                      <UserPlus className="h-4 w-4 shrink-0 text-primary" />
                    ) : (
                      <UserCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {linkedEntity.label}
                        </span>
                        {linkedEntity.code && (
                          <Badge
                            variant="outline"
                            className="font-mono text-[10px]"
                          >
                            {linkedEntity.code}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Auto-identified from{" "}
                        {linkedEntity.kind === "lead"
                          ? "Lead Directory"
                          : "Onboarded Customers"}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearLinkedEntity}
                    className="h-7 shrink-0 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Unlink
                  </Button>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {lookupScope === "manual"
                    ? "Manual mode active — enter contact details below."
                    : "Start typing a phone number or name to auto-match Leads & Onboarded Customers, or keep typing for Manual Entry."}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Phone Number with unified lookup */}
                <div className="relative space-y-1.5">
                  <Label htmlFor="fu-phone">
                    Phone Number <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="fu-phone"
                      placeholder="e.g. +91 98450..."
                      value={phone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPhone(val);
                        if (!linkedEntity) {
                          runUnifiedSearch(val, "phone");
                        }
                      }}
                      onFocus={() => {
                        if (!linkedEntity && lookupScope !== "manual") {
                          setActiveField("phone");
                          runUnifiedSearch(phone, "phone");
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setShowSuggestions(false);
                      }}
                      className="pl-9 pr-8"
                    />
                    {isSearching && activeField === "phone" && (
                      <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" />
                    )}
                  </div>
                  {showSuggestions &&
                    activeField === "phone" &&
                    !linkedEntity &&
                    totalMatches > 0 && (
                      <ContactSuggestionsDropdown
                        leads={leadSuggestions}
                        customers={customerSuggestions}
                        onSelectLead={(l) => void handleSelectLead(l)}
                        onSelectCustomer={(c) => void handleSelectCustomer(c)}
                        onClose={() => setShowSuggestions(false)}
                      />
                    )}
                </div>

                {/* Contact Name with unified lookup */}
                <div className="relative space-y-1.5">
                  <Label htmlFor="fu-name">
                    Customer / Lead Name{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      ref={nameInputRef}
                      id="fu-name"
                      placeholder="Search or enter contact name..."
                      value={customerName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomerName(val);
                        if (!linkedEntity) {
                          runUnifiedSearch(val, "name");
                        }
                      }}
                      onFocus={() => {
                        if (!linkedEntity && lookupScope !== "manual") {
                          setActiveField("name");
                          runUnifiedSearch(customerName, "name");
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setShowSuggestions(false);
                      }}
                      className="pl-9 pr-8"
                    />
                    {isSearching && activeField === "name" && (
                      <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" />
                    )}
                  </div>
                  {showSuggestions &&
                    activeField === "name" &&
                    !linkedEntity &&
                    totalMatches > 0 && (
                      <ContactSuggestionsDropdown
                        leads={leadSuggestions}
                        customers={customerSuggestions}
                        onSelectLead={(l) => void handleSelectLead(l)}
                        onSelectCustomer={(c) => void handleSelectCustomer(c)}
                        onClose={() => setShowSuggestions(false)}
                      />
                    )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="fu-product">Product / SLA Interest</Label>
                    {linkedEntity &&
                      profileProducts.length > 0 &&
                      isCustomProductMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomProductMode(false);
                            setProductInterest(profileProducts[0].label);
                          }}
                          className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          Choose from profile ({profileProducts.length})
                        </button>
                      )}
                  </div>
                  {linkedEntity &&
                  !isCustomProductMode &&
                  (loadingProfileProducts || profileProducts.length > 0) ? (
                    <Select
                      value={
                        profileProducts.some((p) => p.label === productInterest)
                          ? productInterest
                          : undefined
                      }
                      onValueChange={(val) => {
                        if (val === CUSTOM_PRODUCT_SENTINEL) {
                          setIsCustomProductMode(true);
                          setProductInterest("");
                        } else {
                          setProductInterest(val);
                        }
                      }}
                      disabled={loadingProfileProducts}
                    >
                      <SelectTrigger id="fu-product" className="w-full">
                        <div className="flex items-center gap-2 truncate">
                          {loadingProfileProducts ? (
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
                          ) : (
                            <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <SelectValue
                            placeholder={
                              loadingProfileProducts
                                ? "Loading profile products..."
                                : `Select ${linkedEntity.kind === "lead" ? "lead" : "purchased"} product...`
                            }
                          />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        {profileProducts.map((item) => (
                          <SelectItem key={item.id} value={item.label}>
                            <div className="flex items-center gap-2">
                              <span>{item.label}</span>
                              {item.meta && (
                                <span className="text-[11px] text-muted-foreground">
                                  ({item.meta})
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                        <SelectItem
                          value={CUSTOM_PRODUCT_SENTINEL}
                          className="border-t font-medium text-primary"
                        >
                          + Enter custom product / SLA manually
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="relative">
                      <Package className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="fu-product"
                        placeholder="e.g. RO Filter / AMC Renewal"
                        value={productInterest}
                        onChange={(e) => setProductInterest(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fu-address">Address / Location</Label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="fu-address"
                      placeholder="e.g. Whitefield, Bengaluru"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Schedule & Channel */}
          <Card className="border-border/70 shadow-xs">
            <CardHeader className="border-b bg-muted/20 px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Calendar className="h-4 w-4 text-primary" />
                2. Schedule &amp; Channel
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fu-date">
                    Callback Date <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="fu-date"
                    type="date"
                    value={callbackDate}
                    onChange={(e) => setCallbackDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fu-time">
                    Callback Time <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="fu-time"
                      type="time"
                      value={callbackTime}
                      onChange={(e) => setCallbackTime(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {QUICK_TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setCallbackTime(slot)}
                        className={cn(
                          "rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                          callbackTime === slot
                            ? "border-primary bg-primary/10 font-semibold text-primary"
                            : "border-border bg-background text-muted-foreground hover:bg-muted/60",
                        )}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fu-channel">Follow-up Channel</Label>
                  <Select
                    value={channel}
                    onValueChange={(val) => setChannel(val as FollowUpChannel)}
                  >
                    <SelectTrigger id="fu-channel">
                      <SelectValue placeholder="Call" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Call">Call</SelectItem>
                      <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                      <SelectItem value="Email">Email</SelectItem>
                      <SelectItem value="In-person">In-person Visit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fu-status">Follow-up Status</Label>
                  <Select
                    value={initialStatus}
                    onValueChange={(val) => {
                      const next = val as NewFollowUpInitialStatus;
                      setInitialStatus(next);
                      if (
                        (next === "Completed" || next === "Missed") &&
                        !callbackDate
                      ) {
                        setCallbackDate(formatDateISO(new Date()));
                      }
                    }}
                  >
                    <SelectTrigger id="fu-status">
                      <SelectValue placeholder="Scheduled" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Scheduled">Scheduled</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Missed">Missed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {(initialStatus === "Completed" ||
                initialStatus === "Missed") && (
                <div className="space-y-1.5">
                  <Label htmlFor="fu-outcome-feedback">
                    Feedback / Outcome Remarks{" "}
                    {initialStatus === "Completed" && (
                      <span className="text-destructive">*</span>
                    )}
                  </Label>
                  <Textarea
                    id="fu-outcome-feedback"
                    placeholder="e.g. Spoke with customer, shared quotation, asked to follow up next week..."
                    value={outcomeFeedback}
                    onChange={(e) => setOutcomeFeedback(e.target.value)}
                    rows={2}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 3: Special Instructions / Notes */}
          <Card className="border-border/70 shadow-xs">
            <CardHeader className="border-b bg-muted/20 px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Building2 className="h-4 w-4 text-primary" />
                3. Special Instructions / Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <Textarea
                id="fu-notes"
                placeholder="Mention call context, quotation discussion, or customer preference..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-6 py-4">
          <div className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {sourceBadge.label}
            </span>
            {" • "}
            <span>{callbackDate || "Date pending"}</span>
            {callbackTime ? ` ${callbackTime}` : ""}
            {" • "}
            <span>{channel}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSubmit()}
              className="cursor-pointer gap-1.5 font-semibold"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PhoneCall className="h-4 w-4" />
              )}
              {isSubmitting ? "Creating..." : "Create Call"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface ContactSuggestionsDropdownProps {
  leads: LeadOptionSuggestion[];
  customers: CustomerOptionItem[];
  onSelectLead: (lead: LeadOptionSuggestion) => void;
  onSelectCustomer: (customer: CustomerOptionItem) => void;
  onClose: () => void;
}

function ContactSuggestionsDropdown({
  leads,
  customers,
  onSelectLead,
  onSelectCustomer,
  onClose,
}: ContactSuggestionsDropdownProps) {
  return (
    <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg">
      <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Matching Contacts</span>
        <button
          type="button"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground cursor-pointer"
        >
          Close
        </button>
      </div>

      {leads.length > 0 && (
        <div className="space-y-0.5 pb-1">
          <div className="px-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            Lead Directory ({leads.length})
          </div>
          {leads.map((lead) => (
            <button
              key={`lead-${lead.id}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelectLead(lead);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-muted/70 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-semibold text-foreground">
                    {lead.name}
                  </span>
                  <Badge
                    variant="secondary"
                    className="h-4 px-1.5 text-[9px] font-semibold"
                  >
                    Lead
                  </Badge>
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {lead.phone}
                </div>
              </div>
              {lead.code && (
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {lead.code}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {customers.length > 0 && (
        <div className="space-y-0.5 border-t pt-1">
          <div className="px-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Onboarded Customers ({customers.length})
          </div>
          {customers.map((cust) => (
            <button
              key={`cust-${cust.id}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelectCustomer(cust);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-muted/70 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-semibold text-foreground">
                    {cust.name}
                  </span>
                  <Badge
                    variant="outline"
                    className="h-4 border-emerald-500/40 px-1.5 text-[9px] font-semibold text-emerald-700"
                  >
                    Customer
                  </Badge>
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {cust.phone || "No phone"}
                  {cust.city ? ` • ${cust.city}` : ""}
                </div>
              </div>
              {cust.code && (
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {cust.code}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
