import React, { useState, useEffect, useCallback, useRef } from "react";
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
import { sanitizePhoneInput } from "@/lib/phone";
import { Phone, User, Users, Loader2, MapPin, Package } from "lucide-react";
import { customerService } from "@/features/customers/services/customer.service";
import {
  customerProductService,
  type CustomerProductServiceOption,
} from "@/features/customers/services/customer-product.service";
import { staffService } from "@/features/staff/services/staff.service";
import { formatDateISO } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type { CustomerOptionItem } from "@/types/customer.types";
import type { StaffOption } from "@/types/staff.types";

export interface ComplaintData {
  customerType?: "Existing" | "Guest";
  customer: string;
  customerPhone?: string;
  customerId?: string;
  customerProductId?: string | null;
  customerAddress?: string;
  subject: string;
  priority: string;
  category?: string;
  description: string;
  remarks?: string;
  assignee: string;
  assigneeId?: string | null;
  scheduledDate?: string;
  timeSlot?: string;
}

export interface RaiseComplaintDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitComplaint: (complaint: ComplaintData) => void | Promise<void>;
  customersList?: Array<{ id: string; name: string; phone?: string; city?: string }>;
}

function FormSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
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

export function RaiseComplaintDrawer({
  open,
  onOpenChange,
  onSubmitComplaint,
  customersList = [],
}: RaiseComplaintDrawerProps) {
  // Customer Search & State
  const [customerType, setCustomerType] = useState<"Existing" | "Guest">("Guest");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customerProducts, setCustomerProducts] = useState<CustomerProductServiceOption[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("none");
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerSuggestions, setCustomerSuggestions] = useState<CustomerOptionItem[]>([]);
  const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Form Fields
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [scheduledDate, setScheduledDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Agents Live API state
  const [agents, setAgents] = useState<StaffOption[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);

  // Fetch Live Staff / Agents from API only when drawer opens
  useEffect(() => {
    if (!open) return;
    let isMounted = true;

    async function loadStaffAgents() {
      try {
        setLoadingAgents(true);
        const list = await staffService.getFieldAgents().catch(() => []);
        if (isMounted && Array.isArray(list)) {
          setAgents(list);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("Failed to load field agents:", msg);
      } finally {
        if (isMounted) setLoadingAgents(false);
      }
    }

    void loadStaffAgents();

    return () => {
      isMounted = false;
    };
  }, [open]);

  // Search references
  const suggestionsContainerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const productRequestSeqRef = useRef(0);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Click outside to dismiss customer suggestions popover
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsContainerRef.current &&
        !suggestionsContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Cleanup pending search timeouts on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
    };
  }, []);

  const resetForm = useCallback(() => {
    productRequestSeqRef.current += 1;
    setCustomerType("Guest");
    setCustomerPhone("");
    setCustomerName("");
    setCustomerId("");
    setCustomerProducts([]);
    setSelectedProductId("none");
    setLoadingProducts(false);
    setCustomerAddress("");
    setCustomerSuggestions([]);
    setIsSearchingCustomer(false);
    setShowSuggestions(false);
    setSubject("");
    setPriority("Medium");
    setScheduledDate("");
    setTimeSlot("");
    setDescription("");
    setAssignee("");
  }, []);

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open, resetForm]);

  // Customer Mobile Number search with 300ms debounce + auto-detect Existing vs Guest
  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);

    if (customerId) {
      productRequestSeqRef.current += 1;
      setCustomerId("");
      setCustomerType("Guest");
      setCustomerProducts([]);
      setSelectedProductId("none");
      setLoadingProducts(false);
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    const trimmed = val.trim();
    if (!trimmed) {
      setCustomerType("Guest");
      setCustomerSuggestions([]);
      setIsSearchingCustomer(false);
      setShowSuggestions(false);
      return;
    }

    setIsSearchingCustomer(true);
    setShowSuggestions(true);

    searchTimeoutRef.current = setTimeout(async () => {
      const abortCtrl = new AbortController();
      searchAbortRef.current = abortCtrl;
      try {
        const cleanQuery = trimmed.replace(/\D/g, "");

        // 1. Live customer API search
        const apiResults = await customerService.getOptions(
          { search: trimmed },
          { signal: abortCtrl.signal }
        );

        if (abortCtrl.signal.aborted) return;

        // 2. Local customer search fallback
        const localMatches = customersList.filter((c) => {
          if (!c.name && !c.phone) return false;
          const cleanPhone = (c.phone || "").replace(/\D/g, "");
          const nameMatches = (c.name || "").toLowerCase().includes(trimmed.toLowerCase());
          const phoneMatches =
            cleanQuery.length > 0 &&
            cleanPhone.length > 0 &&
            (cleanPhone.includes(cleanQuery) || cleanQuery.includes(cleanPhone));
          return nameMatches || phoneMatches;
        });

        // 3. Deduplicate by customer id
        const mergedMap = new Map<string, CustomerOptionItem>();
        [...localMatches, ...apiResults].forEach((c) => {
          if (c && c.id && !mergedMap.has(c.id)) {
            mergedMap.set(c.id, {
              id: c.id,
              name: c.name,
              phone: (c as { phone?: string }).phone || "",
              city: (c as { city?: string }).city || "",
            });
          }
        });

        const matches = Array.from(mergedMap.values());
        setCustomerSuggestions(matches);
        setIsSearchingCustomer(false);

        if (cleanQuery.length >= 10) {
          const exact = matches.find((m) => {
            const mp = (m.phone || "").replace(/\D/g, "");
            return mp.length >= 10 && mp.slice(-10) === cleanQuery.slice(-10);
          });
          if (exact) {
            selectExistingCustomer(exact);
            return;
          }
          if (matches.length === 0) {
            setCustomerType("Guest");
            setShowSuggestions(false);
            return;
          }
        }
        setShowSuggestions(matches.length > 0);
      } catch (err: unknown) {
        if (!abortCtrl.signal.aborted) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("[CustomerSearch] Search error:", msg);
          setIsSearchingCustomer(false);
        }
      }
    }, 300);
  };

  // Customer Name change handler with live search
  const handleNameChange = (val: string) => {
    setCustomerName(val);

    if (customerId) {
      productRequestSeqRef.current += 1;
      setCustomerId("");
      setCustomerProducts([]);
      setSelectedProductId("none");
      setCustomerType("Guest");
      setLoadingProducts(false);
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setCustomerSuggestions([]);
      setIsSearchingCustomer(false);
      setShowSuggestions(false);
      return;
    }

    setIsSearchingCustomer(true);
    setShowSuggestions(true);

    searchTimeoutRef.current = setTimeout(async () => {
      const abortCtrl = new AbortController();
      searchAbortRef.current = abortCtrl;
      try {
        const apiResults = await customerService.getOptions(
          { search: trimmed },
          { signal: abortCtrl.signal }
        );

        if (abortCtrl.signal.aborted) return;

        const localMatches = customersList.filter((c) =>
          (c.name || "").toLowerCase().includes(trimmed.toLowerCase())
        );

        const mergedMap = new Map<string, CustomerOptionItem>();
        [...localMatches, ...apiResults].forEach((c) => {
          if (c && c.id && !mergedMap.has(c.id)) {
            mergedMap.set(c.id, {
              id: c.id,
              name: c.name,
              phone: (c as { phone?: string }).phone || "",
              city: (c as { city?: string }).city || "",
            });
          }
        });

        const matches = Array.from(mergedMap.values());
        setCustomerSuggestions(matches);
        setIsSearchingCustomer(false);
        setShowSuggestions(matches.length > 0);
      } catch (err: unknown) {
        if (!abortCtrl.signal.aborted) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("[CustomerSearch] Name search error:", msg);
          setIsSearchingCustomer(false);
        }
      }
    }, 300);
  };

  // Select an existing customer: auto-populates name, mobile, and loads optional registered products
  const selectExistingCustomer = (c: CustomerOptionItem) => {
    setCustomerType("Existing");
    setCustomerId(c.id);
    setCustomerName(c.name || "");
    if (c.phone) {
      setCustomerPhone(c.phone);
    }
    const reqSeq = ++productRequestSeqRef.current;
    setShowSuggestions(false);
    setCustomerSuggestions([]);
    setCustomerProducts([]);
    setSelectedProductId("none");
    setLoadingProducts(true);
    customerProductService
      .getOptionsByCustomer(c.id)
      .then((prods) => {
        if (reqSeq !== productRequestSeqRef.current) return;
        setCustomerProducts(Array.isArray(prods) ? prods : []);
      })
      .catch(() => {
        if (reqSeq !== productRequestSeqRef.current) return;
        setCustomerProducts([]);
      })
      .finally(() => {
        if (reqSeq !== productRequestSeqRef.current) return;
        setLoadingProducts(false);
      });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, "");

    if (!trimmedName || trimmedName.length < 2) {
      toast.error("Please enter a valid customer name (at least 2 characters).");
      return;
    }
    if (!customerPhone.trim() || cleanPhone.length < 10) {
      toast.error("Please enter a valid 10-digit customer mobile number.");
      return;
    }
    if (!subject.trim()) {
      toast.error("Please enter a subject / issue description.");
      return;
    }
    if (!description.trim()) {
      toast.error("Please enter remarks / justification details for this complaint.");
      return;
    }

    const todayStr = new Date().toISOString().split("T")[0];
    if (scheduledDate && scheduledDate < todayStr) {
      toast.error("Scheduled visit date cannot be earlier than today.");
      return;
    }
    if ((scheduledDate && !timeSlot) || (!scheduledDate && timeSlot)) {
      toast.error("Please provide both a scheduled date and a time slot together.");
      return;
    }

    const effectiveType: "Existing" | "Guest" = customerId ? "Existing" : "Guest";
    const selectedAgentObj = agents.find((a) => a.name === assignee);
    setIsSubmitting(true);
    try {
      await onSubmitComplaint({
        customerType: effectiveType,
        customer: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerId: effectiveType === "Existing" && customerId ? customerId : undefined,
        customerProductId:
          effectiveType === "Existing" && selectedProductId !== "none"
            ? selectedProductId
            : null,
        customerAddress: customerAddress.trim() || undefined,
        subject: subject.trim(),
        priority,
        category: "Customer Complaint",
        description: description.trim(),
        remarks: description.trim(),
        assignee: assignee === "Unassigned" ? "" : assignee,
        assigneeId: selectedAgentObj?.id || null,
        scheduledDate: scheduledDate || undefined,
        timeSlot: timeSlot || undefined,
      });

      onOpenChange(false);
      resetForm();
    } catch {
      // error is surfaced in parent toast
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent hideCloseButton className="w-full sm:max-w-2xl md:max-w-3xl overflow-y-auto p-0 z-50 bg-background border-l shadow-2xl">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                NEW · COMPLAINT TICKET
              </div>
              <SheetTitle className="mt-1 text-lg font-semibold text-foreground">
                Raise Complaint
              </SheetTitle>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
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
                disabled={isSubmitting}
                onClick={() => handleSubmit()}
                className="gap-1.5 font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-xs disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  "Submit Complaint"
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Form Content with FormSection cards matching ExpenseClaimDrawer & Sales Invoice Customer search */}
        <div className="px-6 py-6 pb-8 space-y-6">
          <FormSection
            title="Basic Information"
            hint="Customer mobile, name and complaint subject"
          >
            {/* Auto-Detected Customer Type Indicator */}
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-border/50">
              <span className="text-xs font-semibold text-foreground/80">
                Customer Recognition
              </span>
              {Boolean(customerId) ? (
                <Badge
                  variant="outline"
                  className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[11px] font-semibold px-2.5 py-0.5"
                >
                  Existing Customer
                </Badge>
              ) : customerPhone.replace(/\D/g, "").length >= 10 && !isSearchingCustomer ? (
                <Badge
                  variant="outline"
                  className="bg-amber-50 text-amber-700 border-amber-300 text-[11px] font-semibold px-2.5 py-0.5"
                >
                  Guest Customer (Auto-detected)
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-slate-50 text-slate-600 border-slate-200 text-[11px] font-medium px-2.5 py-0.5"
                >
                  Enter mobile to detect Existing / Guest
                </Badge>
              )}
            </div>

            {/* Customer Search Row matching Create Sales Invoice */}
            <div className="grid grid-cols-2 gap-3 items-start">
              {/* 1. Customer Mobile Number */}
              <div ref={suggestionsContainerRef} className="relative space-y-1.5">
                <div className="flex items-center justify-between min-h-[20px]">
                  <label className="text-xs font-semibold text-foreground/70">
                    Customer Mobile Number <span className="text-destructive">*</span>
                  </label>
                  {customerType === "Guest" ? (
                    <Badge
                      variant="outline"
                      className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs"
                    >
                      Guest Customer
                    </Badge>
                  ) : Boolean(customerId) ? (
                    <Badge
                      variant="outline"
                      className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs"
                    >
                      Existing Customer
                    </Badge>
                  ) : customerPhone.trim().length >= 7 && !isSearchingCustomer && customerSuggestions.length === 0 ? (
                    <Badge
                      variant="outline"
                      className="bg-blue-50 text-blue-700 border-blue-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs"
                    >
                      New Customer
                    </Badge>
                  ) : null}
                </div>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter mobile number..."
                    value={customerPhone}
                    onChange={(e) => handlePhoneChange(sanitizePhoneInput(e.target.value))}
                    onFocus={() => {
                      if (customerSuggestions.length > 0) {
                        setShowSuggestions(true);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setShowSuggestions(false);
                      } else if (e.key === "Enter" && customerSuggestions.length > 0) {
                        e.preventDefault();
                        selectExistingCustomer(customerSuggestions[0]);
                      }
                    }}
                    className="pl-9 pr-8 h-10 text-xs font-medium bg-background"
                  />
                  {isSearchingCustomer && (
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    </div>
                  )}
                </div>

                {/* Suggestions Dropdown for Matching Customers */}
                {showSuggestions && customerSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-lg">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/40">
                      Matching Customers ({customerSuggestions.length})
                    </div>
                    {customerSuggestions.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => selectExistingCustomer(c)}
                        className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/70 cursor-pointer border-b border-border/40 last:border-b-0 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                            {(c.name || "C").charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">{c.name}</p>
                            <p className="text-[11px] text-muted-foreground font-mono">
                              {c.phone || "No phone"}
                            </p>
                          </div>
                        </div>
                        {c.city && (
                          <span className="text-[10px] text-muted-foreground ml-2 shrink-0">{c.city}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Customer Name */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between min-h-[20px]">
                  <label className="text-xs font-semibold text-foreground/70">
                    Customer Name <span className="text-destructive">*</span>
                  </label>
                </div>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Enter customer name..."
                    value={customerName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="pl-9 h-10 text-xs font-medium bg-background"
                  />
                </div>
              </div>
            </div>

            {Boolean(customerId) && (
              <div className="mt-3 space-y-1.5">
                <label className="text-xs font-semibold text-foreground/70 flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  Customer Product <span className="text-[11px] font-normal text-muted-foreground">(Optional)</span>
                </label>
                <Select
                  value={selectedProductId}
                  onValueChange={setSelectedProductId}
                  disabled={loadingProducts}
                >
                  <SelectTrigger className="h-10 text-xs bg-background">
                    <SelectValue
                      placeholder={
                        loadingProducts
                          ? "Loading customer products..."
                          : customerProducts.length === 0
                            ? "No registered products (Optional)"
                            : "Select product (Optional)"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific product (General complaint)</SelectItem>
                    {customerProducts.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.productName}
                        {p.serialNumber ? ` (S/N: ${p.serialNumber})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {!customerId && customerType === "Guest" && (
              <>
                <div className="space-y-1.5 mt-3">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Service / Site Address
                    </label>
                  </div>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Enter physical service location address..."
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      className="pl-9 h-10 text-xs font-medium bg-background"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-amber-700 bg-amber-50/80 border border-amber-200/80 rounded-md px-2.5 py-1.5 mt-2">
                  Guest complaints automatically register a service call when assigned to a technician. Provide contact and address details.
                </p>
              </>
            )}

            {/* Subject / Issue */}
            <div className="mt-3">
              <Field label="Subject / Issue" required>
                <Input
                  placeholder="Brief description of the issue"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="bg-background"
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            title="Allocation & Routing"
            hint="Priority level, scheduled visit slot, and agent assignment"
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priority Level" required>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Assign To Agent">
                <Select value={assignee || undefined} onValueChange={setAssignee}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder={loadingAgents ? "Loading agents..." : "Select Agent"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unassigned">Unassigned (Queue)</SelectItem>
                    {loadingAgents && agents.length === 0 ? (
                      <div className="flex items-center justify-center p-2 text-xs text-muted-foreground gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                        <span>Loading agents...</span>
                      </div>
                    ) : (
                      agents.map((agent) => (
                        <SelectItem key={agent.id} value={agent.name}>
                          <div className="flex items-center justify-between gap-2 w-full">
                            <span>{agent.name}</span>
                            {agent.code && (
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {agent.code}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Scheduled Date">
                <Input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="bg-background"
                />
              </Field>

              <Field label="Time Slot">
                <Select value={timeSlot || undefined} onValueChange={setTimeSlot}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select Time Slot" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                    <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                    <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </FormSection>

          <FormSection
            title="Proof & Remarks"
            hint="Detailed justification and customer notes"
          >
            <Field label="Remark / Justification" required>
              <Textarea
                placeholder="Enter details regarding this customer complaint, symptoms observed, or on-site customer remarks..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="bg-background resize-none"
              />
            </Field>
          </FormSection>

          {/* Bottom Action Footer */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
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
              disabled={isSubmitting}
              onClick={() => handleSubmit()}
              className="gap-1.5 font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-xs disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                "Submit Complaint"
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
