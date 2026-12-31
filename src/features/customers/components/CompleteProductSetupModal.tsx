import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Wrench,
  Package,
  Calendar,
  Clock,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Loader2,
  Wand2,
} from "lucide-react";
import { customerProductService, type CustomerProductSummaryItem } from "../services/customer-product.service";
import { customerSparePartService } from "../services/customer-spare-part.service";
import { staffService } from "@/features/staff/services/staff.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type { StaffOption } from "@/types/staff.types";
import type { MasterOptionItem } from "@/types/masters.types";
import type { CustomerSparePart } from "@/types/customer-spare-part.types";
import {
  type CustomerProduct,
  type InstallationStatus,
  type RegistrationStatus,
  type SetupOverallStatus,
  computeOverallSetupStatus,
} from "@/types/customer-product.types";
import { formatDateISO } from "@/lib/date-utils";

interface CompleteProductSetupModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  product: CustomerProduct | CustomerProductSummaryItem | null;
  onSuccess: (updated: CustomerProduct) => void;
}

function parseDurationMonths(durationStr?: string | null): number {
  if (!durationStr) return 0;
  const s = durationStr.toLowerCase().trim();
  const yearMatch = s.match(/(\d+)\s*(?:year|yr)s?/i);
  if (yearMatch) return Number(yearMatch[1]) * 12;
  const monthMatch = s.match(/(\d+)\s*(?:month|mo)s?/i);
  if (monthMatch) return Number(monthMatch[1]);
  const numMatch = s.match(/\d+/);
  if (numMatch) {
    const n = Number(numMatch[0]);
    return n <= 10 ? n * 12 : n;
  }
  return 0;
}

export function CompleteProductSetupModal({
  isOpen,
  onOpenChange,
  product,
  onSuccess,
}: CompleteProductSetupModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [productSpares, setProductSpares] = useState<CustomerSparePart[]>([]);
  const [verifiedSpares, setVerifiedSpares] = useState<Set<string>>(new Set());
  const [loadingSpares, setLoadingSpares] = useState(false);
  const [warrantyOptions, setWarrantyOptions] = useState<MasterOptionItem[]>([]);

  // Section A: Installation state
  const [installationRequired, setInstallationRequired] = useState(true);
  const [installationDate, setInstallationDate] = useState("");
  const [installationTimeSlot, setInstallationTimeSlot] = useState("Morning (09:00 - 12:00)");
  const [technicianId, setTechnicianId] = useState("");
  const [technicianName, setTechnicianName] = useState("");
  const [installationStatus, setInstallationStatus] = useState<InstallationStatus>("Pending");
  const [installationNote, setInstallationNote] = useState("");

  // Section B: Registration state
  const [serialNumber, setSerialNumber] = useState("");
  const [generatingSerial, setGeneratingSerial] = useState(false);
  const [brand, setBrand] = useState("");
  const [modelName, setModelName] = useState("");
  const [warrantyCode, setWarrantyCode] = useState("");
  const [warrantyTimeline, setWarrantyTimeline] = useState("");
  const [warrantyStartDate, setWarrantyStartDate] = useState("");
  const [warrantyEndDate, setWarrantyEndDate] = useState("");
  const [firstServiceDate, setFirstServiceDate] = useState("");
  const [registrationStatus, setRegistrationStatus] = useState<RegistrationStatus>("Pending");
  const [notes, setNotes] = useState("");

  // Load technicians from Staff API & warranty options from Masters API
  useEffect(() => {
    let isMounted = true;
    async function fetchMasters() {
      try {
        const [staffRes, warrantiesRes] = await Promise.allSettled([
          staffService.getFieldAgents(),
          mastersService.getOptions("warranties"),
        ]);
        if (!isMounted) return;
        if (staffRes.status === "fulfilled" && Array.isArray(staffRes.value)) {
          setStaffList(staffRes.value);
        }
        if (warrantiesRes.status === "fulfilled" && Array.isArray(warrantiesRes.value)) {
          setWarrantyOptions(warrantiesRes.value);
        }
      } catch (e) {
        console.warn("Could not load masters for product setup:", e);
      }
    }
    if (isOpen) {
      fetchMasters();
    }
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Load linked compatible spare parts for installation checklist
  useEffect(() => {
    if (!product || !isOpen) {
      setProductSpares([]);
      setVerifiedSpares(new Set());
      return;
    }

    let isMounted = true;
    async function fetchLinkedSpares() {
      setLoadingSpares(true);
      try {
        const allSpares = await customerSparePartService.listByCustomer(product!.customerId);
        if (!isMounted) return;
        const linked = (allSpares || []).filter(
          (s) =>
            s.customerProductId === product!.id ||
            (!s.customerProductId && s.parentProductName && s.parentProductName === product!.productName)
        );
        setProductSpares(linked);
        const verified = new Set(
          linked.filter((s) => s.status === "Installed" || s.status === "Included with Product").map((s) => s.id)
        );
        setVerifiedSpares(verified);
      } catch (e) {
        console.warn("Could not load linked spare parts for product setup:", e);
      } finally {
        if (isMounted) setLoadingSpares(false);
      }
    }

    fetchLinkedSpares();
    return () => {
      isMounted = false;
    };
  }, [product, isOpen]);

  // Pre-fill form when product changes
  useEffect(() => {
    if (!product) return;

    const todayStr = formatDateISO(new Date());

    // Installation fields
    const isInstReq = product.installationRequired ?? true;
    setInstallationRequired(isInstReq);
    setInstallationDate(product.installationDate || todayStr);
    setInstallationTimeSlot(
      (product.installationTimeSlot || "").trim() || "Morning (09:00 - 12:00)"
    );
    setTechnicianId(product.installationTechnicianId || "");
    setTechnicianName(product.installationTechnicianName || "");
    setInstallationStatus(
      !isInstReq
        ? "Not Required"
        : (product.installationStatus === "Completed" ? "Completed" : "Pending")
    );
    setInstallationNote(product.installationNote || "");

    // Registration fields
    setSerialNumber(product.serialNumber || "");
    setBrand(product.brand || "");
    setModelName(product.modelName || product.productName || "");
    setWarrantyCode(product.warrantyCode || "");

    const rawTl = (product.warrantyTimeline || "").trim();
    const normTl = rawTl.toLowerCase();
    const hasExplicitWarranty =
      Boolean(product.warrantyCode?.trim()) ||
      (Boolean(rawTl) &&
        normTl !== "none" &&
        normTl !== "no warranty" &&
        normTl !== "0" &&
        normTl !== "0 months");
    const isNoWarranty =
      !hasExplicitWarranty &&
      (normTl === "none" ||
        normTl === "no warranty" ||
        (!product.warrantyTimeline && !product.warrantyStartDate && !product.warrantyEndDate) ||
        (product.productType === "existing" && !product.warrantyTimeline && !product.warrantyStartDate));

    if (isNoWarranty) {
      setWarrantyTimeline("None");
      setWarrantyStartDate("");
      setWarrantyEndDate("");
      setFirstServiceDate("");
    } else {
      setWarrantyTimeline(rawTl || product.warrantyCode || "");

      const startD = product.warrantyStartDate || product.purchaseDate || todayStr;
      setWarrantyStartDate(startD);

      if (product.warrantyEndDate) {
        setWarrantyEndDate(product.warrantyEndDate);
      } else {
        const months = parseDurationMonths(rawTl || product.warrantyTimeline) || 12;
        const endD = new Date(startD);
        endD.setMonth(endD.getMonth() + months);
        setWarrantyEndDate(formatDateISO(endD));
      }

      if (product.firstServiceDate) {
        setFirstServiceDate(product.firstServiceDate);
      } else {
        setFirstServiceDate("");
      }
    }

    const regDone = Boolean(product.registrationStatus === "Completed" || (product.serialNumber && product.serialNumber.trim()));
    setRegistrationStatus(regDone ? "Completed" : "Pending");
    setNotes(product.notes || "");
  }, [product]);

  // Auto-calculate warranty end date when start date or timeline changes
  const handleTimelineChange = (timeline: string) => {
    setWarrantyTimeline(timeline);
    if (timeline === "None" || !timeline) {
      setWarrantyCode("");
      setWarrantyStartDate("");
      setWarrantyEndDate("");
      setFirstServiceDate("");
      return;
    }

    const matchedOption = warrantyOptions.find(
      (w) => String(w.name || w.duration || w.id) === timeline
    );
    if (matchedOption?.code) {
      setWarrantyCode(matchedOption.code);
    }

    const startD = warrantyStartDate || formatDateISO(new Date());
    setWarrantyStartDate(startD);
    const base = new Date(startD);
    if (isNaN(base.getTime())) return;

    const durStr = matchedOption?.duration || matchedOption?.name || timeline;
    const months = parseDurationMonths(durStr) || 12;
    base.setMonth(base.getMonth() + months);
    setWarrantyEndDate(formatDateISO(base));
  };

  // Toggle installation required
  const handleToggleInstallation = (checked: boolean) => {
    setInstallationRequired(checked);
    if (!checked) {
      setInstallationStatus("Not Required");
    } else {
      setInstallationStatus("Pending");
    }
  };

  // Live computed overall status preview
  const liveOverallStatus: SetupOverallStatus = computeOverallSetupStatus(
    installationStatus,
    registrationStatus,
    installationRequired
  );

  const getStatusBadgeClass = (st: SetupOverallStatus) => {
    switch (st) {
      case "Pending Setup":
        return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
      case "Pending Installation":
        return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
      case "Pending Registration":
        return "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30";
      case "Completed":
      case "Active":
        return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const handleSave = async (completeAll: boolean = false) => {
    if (!product) return;

    let finalInstStatus: InstallationStatus = installationStatus;
    let finalRegStatus: RegistrationStatus = registrationStatus;

    if (completeAll) {
      // For full completion, serial number is required
      if (!serialNumber.trim()) {
        toast.error("Serial Number is required to complete product registration.");
        return;
      }
      finalRegStatus = "Completed";
      if (installationRequired) {
        // Keep installationStatus as Pending when technician is assigned so Service Management -> Assigned receives the installation call,
        // unless the user explicitly marked installationStatus === "Completed".
        finalInstStatus =
          installationStatus === "Completed"
            ? "Completed"
            : technicianId
              ? "Pending"
              : "Completed";
      } else {
        finalInstStatus = "Not Required";
      }
    } else {
      // Partial save: auto-promote registration if serial number is present
      if (serialNumber.trim()) {
        finalRegStatus = "Completed";
      }
    }

    const calculatedOverallStatus = computeOverallSetupStatus(
      finalInstStatus,
      finalRegStatus,
      installationRequired
    );

    try {
      setIsSubmitting(true);

      const updated = await customerProductService.update(product.id, {
        installationRequired,
        installationDate: installationRequired ? installationDate : null,
        installationTimeSlot: installationRequired ? installationTimeSlot : null,
        installationTechnicianId: installationRequired && technicianId ? technicianId : null,
        installationTechnicianName: installationRequired && technicianName ? technicianName : null,
        installationStatus: finalInstStatus,
        installationNote: installationNote.trim() || null,
        serialNumber: serialNumber.trim() || null,
        brand: brand.trim() || null,
        modelName: modelName.trim() || null,
        warrantyCode: warrantyTimeline === "None" ? null : (warrantyCode.trim() || null),
        warrantyTimeline: warrantyTimeline === "None" ? "None" : (warrantyTimeline || null),
        warrantyStartDate: warrantyTimeline === "None" ? null : (warrantyStartDate || null),
        warrantyEndDate: warrantyTimeline === "None" ? null : (warrantyEndDate || null),
        firstServiceDate: firstServiceDate || null,
        registrationStatus: finalRegStatus,
        status: calculatedOverallStatus,
        notes: notes.trim() || null,
      });

      // Transition checked spare parts to "Installed" when installation is completed
      if (finalInstStatus === "Completed" && verifiedSpares.size > 0) {
        try {
          await Promise.all(
            Array.from(verifiedSpares).map((spareId) =>
              customerSparePartService.update(spareId, product.customerId, {
                status: "Installed",
                technicianId: technicianId || undefined,
                technicianName: technicianName || undefined,
              })
            )
          );
        } catch (spErr) {
          console.warn("Could not update linked spare parts status:", spErr);
        }
      }

      toast.success(
        calculatedOverallStatus === "Completed"
          ? "Product setup & registration completed successfully!"
          : `Setup updated! Current status: ${calculatedOverallStatus}`
      );

      onSuccess(updated);
      onOpenChange(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to update product setup: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!product) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[88dvh] sm:max-h-[92dvh] flex flex-col p-0 overflow-hidden border-border bg-card">
        {/* Header */}
        <div className="p-4 pb-3 sm:p-6 sm:pb-4 border-b border-border/60 shrink-0 bg-muted/10">
          <DialogHeader>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-foreground">
                  <Package className="h-5 w-5 text-primary shrink-0" />
                  Product Setup & Registration
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-1">
                  Configure technician installation schedule and equipment registration parameters.
                </DialogDescription>
              </div>
              <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 sm:gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Overall Setup Status
                </span>
                <Badge
                  variant="outline"
                  className={`text-xs px-2.5 py-0.5 font-bold uppercase tracking-wide border shadow-xs ${getStatusBadgeClass(
                    liveOverallStatus
                  )}`}
                >
                  {liveOverallStatus}
                </Badge>
              </div>
            </div>
            {/* Appliance context banner */}
            <div className="mt-3 p-2.5 bg-background border border-border/70 rounded-md flex flex-wrap items-center justify-between text-xs gap-2">
              <div>
                <span className="font-bold text-foreground">{product.productName}</span>
                {product.unitIndex && product.unitIndex > 1 && (
                  <span className="ml-1.5 text-muted-foreground font-mono text-[11px]">
                    (Unit #{product.unitIndex})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                {product.invoiceNumber && (
                  <span>
                    Inv: <span className="font-mono font-semibold text-foreground">{product.invoiceNumber}</span>
                  </span>
                )}
                {product.purchaseDate && (
                  <span>
                    Date: <span className="font-semibold text-foreground">{product.purchaseDate}</span>
                  </span>
                )}
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* SECTION A: Installation Details */}
          <div className="border border-border/80 rounded-lg p-3.5 sm:p-5 bg-card/50 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                    Section A — Installation Details
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Schedule on-site installation and technician assignment
                  </p>
                </div>
              </div>

              {/* Installation Required Switch */}
              <div className="flex items-center gap-2.5 bg-muted/40 px-3 py-1.5 rounded-full border border-border/70">
                <label
                  htmlFor="install-toggle"
                  className="text-xs font-semibold text-foreground cursor-pointer select-none"
                >
                  Installation Required
                </label>
                <Switch
                  id="install-toggle"
                  checked={installationRequired}
                  onCheckedChange={handleToggleInstallation}
                />
              </div>
            </div>

            {installationRequired ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Installation Status */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1.5">
                    Installation Status <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={installationStatus}
                    onValueChange={(val: InstallationStatus) => setInstallationStatus(val)}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending">Pending (Scheduled)</SelectItem>
                      <SelectItem value="Completed">Completed (Installed)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Installation Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    Installation Date
                  </label>
                  <Input
                    type="date"
                    value={installationDate}
                    onChange={(e) => setInstallationDate(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>

                {/* Time Slot */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    Preferred Time Slot
                  </label>
                  <Select
                    value={installationTimeSlot}
                    onValueChange={setInstallationTimeSlot}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Select time slot" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                      <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                      <SelectItem value="Afternoon (12:00 - 16:00)">Afternoon (12:00 - 16:00)</SelectItem>
                      <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                      <SelectItem value="Evening (16:00 - 20:00)">Evening (16:00 - 20:00)</SelectItem>
                      {installationTimeSlot &&
                        ![
                          "Morning (09:00 - 12:00)",
                          "Afternoon (12:00 - 15:00)",
                          "Afternoon (12:00 - 16:00)",
                          "Evening (15:00 - 18:00)",
                          "Evening (16:00 - 20:00)",
                        ].includes(installationTimeSlot) && (
                          <SelectItem value={installationTimeSlot}>
                            {installationTimeSlot}
                          </SelectItem>
                        )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Assigned Technician */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    Assigned Technician
                  </label>
                  <Select
                    value={technicianId}
                    onValueChange={(id) => {
                      setTechnicianId(id);
                      const found = staffList.find((s) => s.id === id);
                      if (found) setTechnicianName(found.name || "");
                    }}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder={technicianName || "Select technician"} />
                    </SelectTrigger>
                    <SelectContent>
                      {staffList.map((st) => (
                        <SelectItem key={st.id} value={st.id}>
                          {st.name} {st.role?.name ? `(${st.role.name})` : (st.staffType ? `(${st.staffType})` : "")}
                        </SelectItem>
                      ))}
                      {staffList.length === 0 && (
                        <SelectItem value="none" disabled>
                          No staff found
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Installation Remarks */}
                <div className="col-span-1 md:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                    Installation Remarks / Service Note
                  </label>
                  <Textarea
                    placeholder="Enter technician notes, plumbing / electrical instructions, or location details..."
                    rows={2}
                    value={installationNote}
                    onChange={(e) => setInstallationNote(e.target.value)}
                    className="text-xs resize-none"
                  />
                </div>

                {/* Installed / Compatible Spare Parts Checklist */}
                {productSpares.length > 0 && (
                  <div className="col-span-1 md:col-span-2 space-y-2 pt-2 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-foreground/90 flex items-center gap-1.5">
                        <Wrench className="h-3.5 w-3.5 text-primary" />
                        Compatible Spare Parts & Components Checklist
                      </label>
                      <span className="text-[11px] text-muted-foreground font-medium">
                        {verifiedSpares.size} of {productSpares.length} verified
                      </span>
                    </div>
                    <div className="rounded-md border border-border/60 bg-muted/10 divide-y divide-border/40 text-xs">
                      {productSpares.map((sp) => {
                        const isChecked = verifiedSpares.has(sp.id);
                        return (
                          <label
                            key={sp.id}
                            className="flex items-center justify-between p-2.5 hover:bg-muted/20 cursor-pointer select-none transition-colors"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const next = new Set(verifiedSpares);
                                  if (e.target.checked) next.add(sp.id);
                                  else next.delete(sp.id);
                                  setVerifiedSpares(next);
                                }}
                                className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                              />
                              <div>
                                <span className="font-semibold text-foreground block">{sp.partName}</span>
                                <span className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                                  <span>Qty: {sp.quantity}</span>
                                  {sp.warrantyMonths && (
                                    <>
                                      <span>•</span>
                                      <span className="text-emerald-600 font-medium">{sp.warrantyMonths} Mo Warranty</span>
                                    </>
                                  )}
                                  <span>•</span>
                                  <span>{sp.mappingType === "PRODUCT_MAPPED" ? "Included with Equipment" : sp.partCategory}</span>
                                </span>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-2 py-0.5 ${
                                isChecked
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-border"
                              }`}
                            >
                              {isChecked ? "Verified for Installation" : sp.status}
                            </Badge>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 bg-muted/30 border border-dashed border-border/80 rounded-md flex items-center gap-2.5 text-xs text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Installation Not Required:</strong> This appliance does not require technician installation. Installation status is marked as <em>Not Required</em>.
                </span>
              </div>
            )}
          </div>

          {/* SECTION B: Product Registration Details */}
          <div className="border border-border/80 rounded-lg p-5 bg-card/50 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                    Section B — Product Registration & Warranty
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Record manufacturer serial number and warranty timeline
                  </p>
                </div>
              </div>

              {/* Registration Status Badge */}
              <Badge
                variant="outline"
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 ${
                  registrationStatus === "Completed"
                    ? "bg-emerald-500/15 text-emerald-700 border-emerald-500/30"
                    : "bg-purple-500/15 text-purple-700 border-purple-500/30"
                }`}
              >
                Registration: {registrationStatus}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              {/* Serial Number */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                    Serial Number <span className="text-destructive">*</span>
                  </label>
                  <button
                    type="button"
                    disabled={generatingSerial}
                    onClick={async () => {
                      setGeneratingSerial(true);
                      try {
                        const code = await customerProductService.generateSerial(
                          product?.sku || product?.productName || undefined
                        );
                        setSerialNumber(code);
                        setRegistrationStatus("Completed");
                        toast.success(`Generated unique serial: ${code}`);
                      } catch {
                        const dateTag = new Date().toISOString().slice(2, 10).replace(/-/g, "");
                        const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
                        const fallback = `SN-${dateTag}-${rand}`;
                        setSerialNumber(fallback);
                        setRegistrationStatus("Completed");
                      } finally {
                        setGeneratingSerial(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary/80 disabled:opacity-50 cursor-pointer"
                  >
                    {generatingSerial ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Wand2 className="h-3 w-3" />
                    )}
                    Generate Unique
                  </button>
                </div>
                <Input
                  placeholder="e.g. SN-WP-2026-98124"
                  value={serialNumber}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSerialNumber(val);
                    if (val.trim()) {
                      setRegistrationStatus("Completed");
                    } else {
                      setRegistrationStatus("Pending");
                    }
                  }}
                  className="text-xs h-9 font-mono"
                />
              </div>

              {/* Warranty Code */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground/80">
                  Warranty Code
                </label>
                <Input
                  placeholder="e.g. MDL-2024-K"
                  value={warrantyCode}
                  onChange={(e) => setWarrantyCode(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              {/* Brand */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground/80">Brand</label>
                <Input
                  placeholder="e.g. Kent, Aquaguard"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              {/* Model / Variant */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground/80">
                  Model / Variant Name
                </label>
                <Input
                  placeholder="e.g. Grand Plus RO"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              {/* Warranty Timeline */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground/80">
                  Warranty Coverage Timeline
                </label>
                <Select value={warrantyTimeline} onValueChange={handleTimelineChange}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select timeline" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    {warrantyOptions.length > 0 ? (
                      warrantyOptions.map((w) => {
                        const val = String(w.name || w.duration || w.id || "");
                        const nameStr = String(w.name || "");
                        const durStr = String(w.duration || "");
                        return (
                          <SelectItem key={String(w.id || val)} value={val}>
                            {nameStr} {durStr && !nameStr.includes(durStr) ? `(${durStr})` : ""}
                          </SelectItem>
                        );
                      })
                    ) : null}
                    {warrantyTimeline &&
                      warrantyTimeline !== "None" &&
                      !warrantyOptions.some((w) => (w.name || w.duration || String(w.id)) === warrantyTimeline) && (
                        <SelectItem value={warrantyTimeline}>
                          {warrantyTimeline}
                        </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Warranty Start Date & End Date */}
              {warrantyTimeline !== "None" && warrantyTimeline !== "" && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/80">
                      Warranty Start Date
                    </label>
                    <Input
                      type="date"
                      value={warrantyStartDate}
                      onChange={(e) => {
                        setWarrantyStartDate(e.target.value);
                        if (e.target.value) {
                          const base = new Date(e.target.value);
                          if (!isNaN(base.getTime())) {
                            const months = parseDurationMonths(warrantyTimeline) || 12;
                            base.setMonth(base.getMonth() + months);
                            setWarrantyEndDate(formatDateISO(base));
                          }
                        }
                      }}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/80">
                      Warranty End Date
                    </label>
                    <Input
                      type="date"
                      value={warrantyEndDate}
                      onChange={(e) => setWarrantyEndDate(e.target.value)}
                      className="text-xs h-9"
                    />
                  </div>

                  {/* First Free Service Date */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/80">
                      1st Free Service Due Date
                    </label>
                    <Input
                      type="date"
                      value={firstServiceDate}
                      onChange={(e) => setFirstServiceDate(e.target.value)}
                      className="text-xs h-9"
                    />
                  </div>
                </>
              )}

              {/* General Notes */}
              <div className="col-span-1 md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground/80">
                  Registration Remarks / Notes
                </label>
                <Textarea
                  placeholder="Enter any additional registration notes, customer requests, or warranty terms..."
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="text-xs resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:px-6 border-t border-border/60 bg-muted/10 shrink-0 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            type="button"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="text-xs font-semibold w-full sm:w-auto"
          >
            Cancel
          </Button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSave(false)}
              className="text-xs font-semibold gap-1.5"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Progress
            </Button>

            <Button
              size="sm"
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSave(true)}
              className="text-xs font-bold gap-1.5 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Complete Setup
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

