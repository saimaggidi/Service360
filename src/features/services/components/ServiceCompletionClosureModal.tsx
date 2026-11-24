import { useState, useEffect, useMemo } from "react";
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
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/data-primitives";
import { toast } from "sonner";
import {
  ProductSelectCombobox,
  type CatalogProductItem,
} from "@/components/shared/catalog/ProductSelectCombobox";
import { staffSparesService, type StaffTrunkItem } from "@/features/staff/services/staff-spares.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import type { CustomerProduct } from "@/types/customer-product.types";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
import type { CustomerAmcContractItem } from "@/types/amc-contract.types";
import { apiClient } from "@/services/api/api-client";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import type {
  CustomerServiceRequest,
  CompleteAndCloseServiceRequestPayload,
} from "@/types/customer-service-request.types";
import { cn } from "@/lib/utils";
import {
  Check,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Package,
  Receipt,
  CreditCard,
  ArrowRight,
  ArrowLeft,
  Upload,
  FileText,
  X,
  ShieldCheck,
  BadgeCheck,
  Info,
  Calendar,
  Plus,
  Trash2,
  Paperclip,
  Loader2,
  UserCheck,
  IndianRupee,
} from "lucide-react";

export interface ServiceCompletionClosureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceRequest: CustomerServiceRequest | null;
  onSuccess: () => void;
}

export interface UsedSparePartItem {
  id: string;
  partId: string;
  name: string;
  sku: string;
  source: "trunk" | "store";
  availableStock: number;
  installedQty: number;
  unitPrice: number;
  isCovered: boolean;
  taxRate: number;
}

export function isProductUnderWarranty(prod?: CustomerProduct | null): boolean {
  if (!prod) return false;
  if (prod.warrantyStatus === "Active") return true;
  if (prod.warrantyEndDate) {
    const end = new Date(prod.warrantyEndDate).getTime();
    if (!isNaN(end) && end >= Date.now()) return true;
  }
  return false;
}

export function ServiceCompletionClosureModal({
  open,
  onOpenChange,
  serviceRequest,
  onSuccess,
}: ServiceCompletionClosureModalProps) {
  // Wizard Navigation: Step 1 -> 2 -> 3 -> 4
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Verification, Customer Product & Active Coverage Detection
  const [workVerified, setWorkVerified] = useState<boolean>(true);
  const [verificationRemarks, setVerificationRemarks] = useState<string>("");
  const [registeredProducts, setRegisteredProducts] = useState<CustomerProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(false);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [guestEquipmentName, setGuestEquipmentName] = useState<string>("");
  const [activeAmcContract, setActiveAmcContract] = useState<CustomerAmcContractItem | null>(null);
  const [hasActiveAmcOrWarranty, setHasActiveAmcOrWarranty] = useState<boolean>(false);
  const [checkingCoverage, setCheckingCoverage] = useState<boolean>(false);

  // Step 2: Spare Parts & Charges
  const [usedParts, setUsedParts] = useState<UsedSparePartItem[]>([]);
  const [technicianTrunk, setTechnicianTrunk] = useState<StaffTrunkItem[]>([]);
  const [loadingTrunk, setLoadingTrunk] = useState<boolean>(false);
  const [selectedComboboxPart, setSelectedComboboxPart] = useState<CatalogProductItem | null>(null);
  const [partSource, setPartSource] = useState<"trunk" | "store">("trunk");
  const [partQuantity, setPartQuantity] = useState<number>(1);
  const [partIsCovered, setPartIsCovered] = useState<boolean>(false);

  // 100% AMC Coverage Waiver & Tax Mode
  const [isFullCoverage, setIsFullCoverage] = useState<boolean>(false);
  const [taxMode, setTaxMode] = useState<"included" | "excluded">("included");

  // Labour & Additional Fees
  const [labourFee, setLabourFee] = useState<number>(() => {
    return serviceRequest?.serviceType === "AMC" || serviceRequest?.serviceType === "Warranty" ? 0 : 350;
  });
  const [diagnosticFee, setDiagnosticFee] = useState<number>(0);
  const [conveyanceFee, setConveyanceFee] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // Step 3: Manual Bill & Customer Payment
  const [billType, setBillType] = useState<"manual" | "system">("manual");
  const [manualBillNo, setManualBillNo] = useState<string>("");
  const [manualBillDate, setManualBillDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billFilePreview, setBillFilePreview] = useState<string | null>(null);

  const [customerPaidAmount, setCustomerPaidAmount] = useState<number>(0);
  const [isCustomPaidAmount, setIsCustomPaidAmount] = useState<boolean>(false);
  const [customerPaymentMode, setCustomerPaymentMode] = useState<
    "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer"
  >("Cash");
  const [transactionRef, setTransactionRef] = useState<string>("");
  const [expectedClearanceDate, setExpectedClearanceDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split("T")[0];
  });
  const [customerDueNotes, setCustomerDueNotes] = useState<string>("");

  // Step 4: Technician Handover & Office Settlement
  const [cashHandedOver, setCashHandedOver] = useState<number>(0);
  const [officeVerifiedCash, setOfficeVerifiedCash] = useState<number>(0);
  const [shortfallReason, setShortfallReason] = useState<string>("Emergency Fuel & Travel Advance");
  const [settlementRemarks, setSettlementRemarks] = useState<string>("");
  const [officeStaffName, setOfficeStaffName] = useState<string>("Office Admin");
  const [finalOfficeNotes, setFinalOfficeNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Whether the request represents a guest customer
  const isGuestCustomer = Boolean(
    serviceRequest?.customerType === "Guest" ||
      serviceRequest?.isGuest ||
      !serviceRequest?.customerId
  );

  // Reset / initialize state when modal opens with a service request
  useEffect(() => {
    if (open && serviceRequest) {
      setCurrentStep(1);
      setWorkVerified(true);
      setVerificationRemarks(serviceRequest.complaintRemarks || "");
      setSelectedProductId(serviceRequest.customerProductId || "");
      setGuestEquipmentName("");
      setUsedParts([]);
      setSelectedComboboxPart(null);
      setPartQuantity(1);
      setIsCustomPaidAmount(false);
      setCustomerPaidAmount(0);
      setManualBillNo("");
      setManualBillDate(serviceRequest.scheduledDate || new Date().toISOString().split("T")[0]);
      setBillFile(null);
      setBillFilePreview(null);
      setTaxMode("included");
      setDiagnosticFee(0);
      setConveyanceFee(0);
      setDiscountAmount(0);
      setCustomerPaymentMode("Cash");
      setTransactionRef("");
      setSettlementRemarks("");
      setFinalOfficeNotes("");

      const isAmcOrWarrantyType =
        serviceRequest.serviceType === "AMC" || serviceRequest.serviceType === "Warranty";

      // If existing customer, load customer's registered products and check active AMC/warranty
      if (!isGuestCustomer && serviceRequest.customerId) {
        setLoadingProducts(true);
        setCheckingCoverage(true);

        Promise.allSettled([
          customerProductService.listByCustomer(serviceRequest.customerId),
          amcContractService.getContractsByCustomer(serviceRequest.customerId),
        ])
          .then(([prodsRes, amcRes]) => {
            const prods = prodsRes.status === "fulfilled" && Array.isArray(prodsRes.value) ? prodsRes.value : [];
            const amcs = amcRes.status === "fulfilled" && Array.isArray(amcRes.value) ? amcRes.value : [];

            setRegisteredProducts(prods);

            // If request had no customerProductId, but customer has products and one was linked
            if (!serviceRequest.customerProductId && prods.length === 1) {
              setSelectedProductId(prods[0].id);
            }

            const activeContract = amcs.find((c) => c.status === "Active") || null;
            setActiveAmcContract(activeContract);

            const hasActiveAmc = Boolean(activeContract);
            const hasCoverage = isAmcOrWarrantyType || hasActiveAmc;

            setHasActiveAmcOrWarranty(hasCoverage);
            setIsFullCoverage(hasCoverage);
            setPartIsCovered(hasCoverage);
            setLabourFee(hasCoverage ? 0 : 350);
          })
          .catch((err) => {
            console.warn("[ClosureModal] Error checking customer products and AMC:", err);
            setRegisteredProducts([]);
            setActiveAmcContract(null);
            setHasActiveAmcOrWarranty(isAmcOrWarrantyType);
            setIsFullCoverage(isAmcOrWarrantyType);
            setPartIsCovered(isAmcOrWarrantyType);
            setLabourFee(isAmcOrWarrantyType ? 0 : 350);
          })
          .finally(() => {
            setLoadingProducts(false);
            setCheckingCoverage(false);
          });
      } else {
        setRegisteredProducts([]);
        setActiveAmcContract(null);
        setHasActiveAmcOrWarranty(isAmcOrWarrantyType);
        setIsFullCoverage(isAmcOrWarrantyType);
        setPartIsCovered(isAmcOrWarrantyType);
        setLabourFee(isAmcOrWarrantyType ? 0 : 350);
      }

      // Load technician trunk inventory if assigned
      if (serviceRequest.technicianId) {
        setLoadingTrunk(true);
        staffSparesService
          .getStaffTrunk(serviceRequest.technicianId)
          .then((items) => {
            setTechnicianTrunk(items || []);
          })
          .catch((err) => {
            console.warn("[ClosureModal] Could not fetch technician trunk:", err);
            setTechnicianTrunk([]);
          })
          .finally(() => setLoadingTrunk(false));
      } else {
        setTechnicianTrunk([]);
      }
    }
  }, [open, serviceRequest, isGuestCustomer]);

  // Handle bill scan attachment
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBillFile(file);
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => setBillFilePreview(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        setBillFilePreview(null);
      }
    }
  };

  // Dynamic live stock numbers for currently selected catalog part
  const currentPartTrunkStock = useMemo(() => {
    if (!selectedComboboxPart) return 0;
    const match = technicianTrunk.find(
      (t) =>
        t.sparePartId === selectedComboboxPart.id ||
        (t.sku && (t.sku === selectedComboboxPart.sku || t.sku === selectedComboboxPart.code))
    );
    return match ? match.quantity : 0;
  }, [selectedComboboxPart, technicianTrunk]);

  const currentPartStoreStock = useMemo(() => {
    if (!selectedComboboxPart) return 0;
    return Number(selectedComboboxPart.storeStock ?? selectedComboboxPart.stock ?? 0);
  }, [selectedComboboxPart]);

  // Intelligent stock source auto-selection when a part is picked
  useEffect(() => {
    if (selectedComboboxPart) {
      if (currentPartTrunkStock > 0 && serviceRequest?.technicianId) {
        setPartSource("trunk");
      } else if (currentPartStoreStock > 0) {
        setPartSource("store");
      }
    }
  }, [selectedComboboxPart, currentPartTrunkStock, currentPartStoreStock, serviceRequest?.technicianId]);

  // Add spare part row
  const handleAddPart = () => {
    try {
      if (!selectedComboboxPart) {
        toast.error("Please select a spare part from the catalog combobox.");
        return;
      }
      if (partQuantity <= 0) {
        toast.error("Quantity must be greater than 0.");
        return;
      }

      // Check available balance based on selected source
      const available = partSource === "trunk" ? currentPartTrunkStock : currentPartStoreStock;
      if (available < partQuantity) {
        toast.warning(
          `${partSource === "trunk" ? "Technician trunk" : "Store warehouse"} has only ${available} unit(s). Excess will require store stock replenishment.`
        );
      }

      const rawPrice = Number(
        selectedComboboxPart.sellPrice ||
          selectedComboboxPart.price ||
          selectedComboboxPart.mrp ||
          0
      );

      const partIdStr = String(selectedComboboxPart.id || `P-${Date.now()}`);
      const resolvedSku =
        selectedComboboxPart.sku ||
        selectedComboboxPart.code ||
        `SP-${partIdStr.length >= 8 ? partIdStr.substring(0, 8) : partIdStr}`;

      const covered = isFullCoverage || partIsCovered;

      const newItem: UsedSparePartItem = {
        id: `PART-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        partId: partIdStr,
        name: selectedComboboxPart.name || "Spare Part",
        sku: resolvedSku,
        source: partSource,
        availableStock: available,
        installedQty: partQuantity,
        unitPrice: rawPrice,
        isCovered: covered,
        taxRate: 18,
      };

      setUsedParts((prev) => [...prev, newItem]);
      setSelectedComboboxPart(null);
      setPartQuantity(1);
      setPartIsCovered(isFullCoverage);
      toast.success(`Added ${newItem.name} (${partQuantity} qty)`);
    } catch (err: unknown) {
      console.error("[ClosureModal] Error adding spare part:", err);
      toast.error(err instanceof Error ? err.message : "Failed to add spare part.");
    }
  };

  const handleRemovePart = (id: string) => {
    setUsedParts((prev) => prev.filter((p) => p.id !== id));
  };

  // ─────────────────────────────────────────────────────────────
  // Live Financial Calculations
  // ─────────────────────────────────────────────────────────────
  const billingSummary = useMemo(() => {
    const partsGrossSubtotal = usedParts.reduce(
      (sum, p) => sum + p.installedQty * p.unitPrice,
      0
    );
    const serviceGrossSubtotal =
      Math.max(0, labourFee) + Math.max(0, diagnosticFee) + Math.max(0, conveyanceFee);

    const partsSubtotal = isFullCoverage
      ? 0
      : usedParts.reduce(
          (sum, p) => sum + (p.isCovered ? 0 : p.installedQty * p.unitPrice),
          0
        );
    const serviceSubtotal = isFullCoverage ? 0 : serviceGrossSubtotal;
    const grossTotal = partsSubtotal + serviceSubtotal;
    const netTaxable = Math.max(0, grossTotal - Math.max(0, discountAmount));

    const taxAmount = isFullCoverage
      ? 0
      : taxMode === "included"
      ? Math.round((netTaxable - netTaxable / 1.18) * 100) / 100
      : Math.round(netTaxable * 0.18 * 100) / 100;

    const grandTotal = isFullCoverage
      ? 0
      : taxMode === "included"
      ? Math.round(netTaxable)
      : Math.round(netTaxable + taxAmount);

    const coverageWaiverAmount = isFullCoverage
      ? partsGrossSubtotal +
        serviceGrossSubtotal +
        (taxMode === "excluded"
          ? Math.round((partsGrossSubtotal + serviceGrossSubtotal) * 0.18 * 100) / 100
          : 0)
      : 0;

    return {
      partsGrossSubtotal,
      serviceGrossSubtotal,
      partsSubtotal,
      serviceSubtotal,
      discountAmount,
      taxAmount,
      grandTotal,
      coverageWaiverAmount,
    };
  }, [usedParts, labourFee, diagnosticFee, conveyanceFee, discountAmount, isFullCoverage, taxMode]);

  // Synchronize Customer Paid amount defaults when Grand Total or isFullCoverage changes
  useEffect(() => {
    if (isFullCoverage || billingSummary.grandTotal === 0) {
      setCustomerPaidAmount(0);
      setCashHandedOver(0);
      setOfficeVerifiedCash(0);
    } else if (!isCustomPaidAmount) {
      setCustomerPaidAmount(billingSummary.grandTotal);
      setCashHandedOver(billingSummary.grandTotal);
      setOfficeVerifiedCash(billingSummary.grandTotal);
    }
  }, [billingSummary.grandTotal, isFullCoverage, isCustomPaidAmount]);

  // Customer Due Calculation
  const customerDueAmount = useMemo(() => {
    return Math.max(0, billingSummary.grandTotal - customerPaidAmount);
  }, [billingSummary.grandTotal, customerPaidAmount]);

  // Technician Cash Handover Shortfall Calculation
  const isCashMode = customerPaymentMode === "Cash";
  const technicianCashExpected = isCashMode ? customerPaidAmount : 0;
  const technicianShortfall = useMemo(() => {
    if (!isCashMode) return 0;
    return Math.max(0, technicianCashExpected - cashHandedOver);
  }, [isCashMode, technicianCashExpected, cashHandedOver]);

  const officeShortfall = useMemo(() => {
    if (!isCashMode) return 0;
    return Math.max(0, technicianCashExpected - officeVerifiedCash);
  }, [isCashMode, technicianCashExpected, officeVerifiedCash]);

  const officeDiscrepancy = useMemo(() => {
    if (!isCashMode) return 0;
    return Math.max(0, cashHandedOver - officeVerifiedCash);
  }, [isCashMode, cashHandedOver, officeVerifiedCash]);

  const hasCashShortfall = isCashMode && !isFullCoverage && (technicianShortfall > 0 || officeShortfall > 0 || officeDiscrepancy > 0);

  // Synchronize verified cash with handed over cash
  useEffect(() => {
    setOfficeVerifiedCash(cashHandedOver);
  }, [cashHandedOver]);

  const handleNextStep = () => {
    if (currentStep === 1) {
      if (!workVerified) {
        toast.error("Please confirm that on-site work is verified before proceeding.");
        return;
      }
      if (!isGuestCustomer && !selectedProductId && !serviceRequest?.customerProductId && !serviceRequest?.productName) {
        toast.error("Please select the customer's registered equipment that was serviced.");
        return;
      }
    }
    setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3 | 4);
  };

  // ─────────────────────────────────────────────────────────────
  // Final Office Closure Submission
  // ─────────────────────────────────────────────────────────────
  const handleFinalClosure = async () => {
    if (!serviceRequest) return;
    if (customerDueAmount > 0 && !expectedClearanceDate) {
      toast.error("Please specify an expected clearance date for customer outstanding due.");
      return;
    }
    if (hasCashShortfall && !settlementRemarks.trim()) {
      toast.error("Please record settlement remarks for the cash shortfall / office discrepancy.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Upload bill scan image/PDF if attached
      let uploadedBillScanUrl: string | null = null;
      if (billFilePreview) {
        try {
          const uploadRes = await apiClient.post<{ success: boolean; url: string }>("/api/uploads", {
            file: billFilePreview,
            filename: billFile?.name || `manual-bill-${manualBillNo.trim()}.png`,
          });
          if (uploadRes?.url) {
            uploadedBillScanUrl = uploadRes.url;
          }
        } catch (uploadErr: unknown) {
          console.warn("Upload fallback to preview data URL:", uploadErr);
          uploadedBillScanUrl = billFilePreview;
        }
      }

      // 2. Prepare Atomic Service Request Closure Payload
      const closurePayload: CompleteAndCloseServiceRequestPayload = {
        workVerified,
        verificationRemarks: verificationRemarks.trim() || null,
        customerProductId: selectedProductId || serviceRequest.customerProductId || null,
        guestEquipmentName: isGuestCustomer ? (guestEquipmentName.trim() || null) : null,
        isFullCoverage,
        taxMode,
        coverageWaiverAmount: billingSummary.coverageWaiverAmount,
        usedParts: usedParts.map((p) => ({
          sparePartId: p.partId,
          name: p.name,
          sku: p.sku,
          source: p.source,
          quantity: p.installedQty,
          unitPrice: p.unitPrice,
          isCovered: p.isCovered,
        })),
        labourFee: isFullCoverage ? 0 : labourFee,
        diagnosticFee: isFullCoverage ? 0 : diagnosticFee,
        conveyanceFee: isFullCoverage ? 0 : conveyanceFee,
        discountAmount: isFullCoverage ? 0 : discountAmount,
        billType,
        manualBillNumber: manualBillNo.trim() || null,
        billDate: manualBillDate || null,
        billScanUrl: uploadedBillScanUrl,
        customerPaidAmount: isFullCoverage ? 0 : customerPaidAmount,
        customerPaymentMode: isFullCoverage ? "Cash" : customerPaymentMode,
        paymentTransactionRef: isFullCoverage ? null : (transactionRef.trim() || null),
        expectedClearanceDate: !isFullCoverage && customerDueAmount > 0 ? expectedClearanceDate : null,
        customerDueNotes: !isFullCoverage ? (customerDueNotes.trim() || null) : null,
        cashHandedOver: isCashMode ? (isFullCoverage ? 0 : cashHandedOver) : 0,
        officeVerifiedCash: isCashMode ? (isFullCoverage ? 0 : officeVerifiedCash) : 0,
        shortfallReason: hasCashShortfall ? shortfallReason : null,
        settlementRemarks: hasCashShortfall ? settlementRemarks.trim() : null,
        verifiedBy: officeStaffName.trim() || "Office Admin",
        officeNotes: [
          isFullCoverage ? "100% Covered under AMC / Warranty (₹0 Customer Bill)" : "",
          finalOfficeNotes.trim(),
        ]
          .filter(Boolean)
          .join(" • ") || null,
      };

      // 3. Complete and Close Service Request via Atomic Backend Endpoint
      await customerServiceRequestService.completeAndClose(
        serviceRequest.serviceRequestId,
        closurePayload
      );

      toast.success(
        `Service ${serviceRequest.requestNumber} successfully closed and reconciled!`
      );
      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to complete office closure: " + msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!serviceRequest) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden">
        {/* Modal Header */}
        <DialogHeader className="p-5 pb-4 border-b bg-muted/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                  {serviceRequest.requestNumber}
                </span>
                <StatusBadge tone="primary">{serviceRequest.serviceType}</StatusBadge>
                <Badge variant="outline" className="text-xs font-semibold">
                  {serviceRequest.serviceCategory}
                </Badge>
              </div>
              <DialogTitle className="text-base font-bold text-foreground mt-1">
                Service Completion & Office Closure
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Reconcile manual bill, spare parts inventory, customer payment and technician cash handover.
              </DialogDescription>
            </div>

            {/* Stepper Pill Indicator */}
            <div className="flex items-center gap-1.5 bg-background border p-1 rounded-lg self-start sm:self-auto shadow-xs">
              {[
                { step: 1, label: "Verification" },
                { step: 2, label: "Parts & Billing" },
                { step: 3, label: "Manual Bill" },
                { step: 4, label: "Handover & Close" },
              ].map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setCurrentStep(s.step as 1 | 2 | 3 | 4)}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    currentStep === s.step
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : currentStep > s.step
                      ? "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {currentStep > s.step ? (
                    <Check className="h-3 w-3 stroke-[3]" />
                  ) : (
                    <span>{s.step}.</span>
                  )}
                  <span className="hidden md:inline">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        </DialogHeader>

        {/* Modal Body: Scrollable wizard container */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs">
          {/* ─────────────────────────────────────────────────────────────
              STEP 1: Service & Coverage Verification
          ───────────────────────────────────────────────────────────── */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Customer & Asset Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border bg-card shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">
                      Customer Account
                    </span>
                    {isGuestCustomer ? (
                      <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-300">
                        ⚡ Guest Customer
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                        Registered Customer
                      </Badge>
                    )}
                  </div>
                  <div className="font-bold text-sm text-foreground mt-0.5">
                    {serviceRequest.customerName || (isGuestCustomer ? "Guest Customer" : "Customer")}
                  </div>
                  <div className="text-muted-foreground mt-0.5">
                    Phone: {serviceRequest.customerPhone || "Not provided"}
                  </div>
                  <div className="text-muted-foreground truncate mt-0.5">
                    Location: {serviceRequest.serviceLocation || "Main Customer Site"}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Customer Asset / Serviced Equipment
                  </span>
                  {serviceRequest.productName ? (
                    <div className="mt-1 space-y-0.5 p-2 rounded-lg border bg-muted/20">
                      <div className="font-bold text-sm text-primary">
                        {serviceRequest.productName}
                      </div>
                      <div className="text-muted-foreground">
                        {serviceRequest.brand ? `Brand: ${serviceRequest.brand} • ` : ""}
                        {serviceRequest.modelName ? `Model: ${serviceRequest.modelName}` : ""}
                      </div>
                      {serviceRequest.serialNumber && (
                        <div className="font-mono text-[11px] text-muted-foreground">
                          S/N: {serviceRequest.serialNumber}
                        </div>
                      )}
                    </div>
                  ) : !isGuestCustomer ? (
                    /* Existing customer with unassigned product: MANDATORY selection */
                    <div className="mt-1 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-foreground">
                          Select Serviced Equipment <span className="text-destructive">* (Mandatory)</span>
                        </Label>
                        {loadingProducts && (
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Loading customer products…
                          </span>
                        )}
                      </div>
                      <Select
                        value={selectedProductId}
                        onValueChange={(val) => {
                          setSelectedProductId(val);
                          const prod = registeredProducts.find((p) => p.id === val);
                          if (prod && isProductUnderWarranty(prod)) {
                            setHasActiveAmcOrWarranty(true);
                            setIsFullCoverage(true);
                            setPartIsCovered(true);
                            setLabourFee(0);
                          }
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="-- Select customer registered product --" />
                        </SelectTrigger>
                        <SelectContent>
                          {registeredProducts.map((p) => {
                            const underWarranty = isProductUnderWarranty(p);
                            return (
                              <SelectItem key={p.id} value={p.id} className="text-xs">
                                <span className="font-semibold">{p.productName}</span>
                                {p.brand ? ` (${p.brand})` : ""}
                                {p.serialNumber ? ` • S/N: ${p.serialNumber}` : ""}
                                {underWarranty ? " [Active Warranty]" : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      {registeredProducts.length === 0 && !loadingProducts && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                          No registered products found on this customer's account.
                        </p>
                      )}
                    </div>
                  ) : (
                    /* Guest customer: OPTIONAL equipment description */
                    <div className="mt-1 space-y-1.5">
                      <Label className="text-xs font-semibold text-muted-foreground">
                        Serviced Equipment / Product Name (Optional)
                      </Label>
                      <Input
                        placeholder="e.g. Kent Grand Plus RO Water Purifier"
                        value={guestEquipmentName}
                        onChange={(e) => setGuestEquipmentName(e.target.value)}
                        className="h-9 text-xs"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Optional for guest customers. Record equipment make/model without requiring asset registration.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Coverage Verification Banner */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    Applicable Coverage Check
                    {checkingCoverage && <Loader2 className="h-3 w-3 animate-spin" />}
                  </span>
                  {(serviceRequest.serviceType === "AMC" || activeAmcContract) && (
                    <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white font-bold gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Active AMC Contract {activeAmcContract ? `(#${activeAmcContract.contractNumber})` : ""}
                    </Badge>
                  )}
                  {serviceRequest.serviceType === "Warranty" && (
                    <Badge className="bg-blue-600 hover:bg-blue-600 text-white font-bold gap-1">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Active Manufacturer Warranty
                    </Badge>
                  )}
                  {serviceRequest.serviceType !== "AMC" && !activeAmcContract && serviceRequest.serviceType !== "Warranty" && (
                    <Badge variant="outline" className="text-amber-800 border-amber-300 bg-amber-50 font-bold">
                      Chargeable Paid Service
                    </Badge>
                  )}
                </div>

                <div className="text-foreground/90 leading-relaxed text-xs">
                  {(serviceRequest.serviceType === "AMC" || activeAmcContract) && (
                    <p>
                      This service is conducted under an active <strong>Annual Maintenance Contract (AMC)</strong>.
                      Routine preventive inspection & basic labour are <strong>100% covered (₹0)</strong>. Consumable
                      filters or billable replacement parts will be calculated in Step 2.
                    </p>
                  )}
                  {serviceRequest.serviceType === "Warranty" && (
                    <p>
                      This equipment is covered under valid <strong>Manufacturer Warranty</strong>. Defective warranty
                      components are replaced at <strong>₹0</strong>. Consumable accessories or physical damages outside
                      warranty terms remain billable.
                    </p>
                  )}
                  {serviceRequest.serviceType !== "AMC" && !activeAmcContract && serviceRequest.serviceType !== "Warranty" && (
                    <p>
                      This is a <strong>Paid Service call</strong>. Standard diagnostic fees, labour charges, and all
                      installed spare parts are billable to the customer.
                    </p>
                  )}
                </div>
              </div>

              {/* Technician Diagnosis & Field Findings */}
              <div className="p-4 rounded-xl border bg-card space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-foreground">
                    Technician Diagnosis & Problem Findings
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Technician: <strong>{serviceRequest.technicianName || "Field Agent"}</strong>
                  </span>
                </div>
                <Textarea
                  value={verificationRemarks}
                  onChange={(e) => setVerificationRemarks(e.target.value)}
                  placeholder="Record customer problem diagnosis, root cause identified, and remedial work carried out on site…"
                  rows={3}
                  className="text-xs"
                />
              </div>

              {/* Verification Gate */}
              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={workVerified}
                  onChange={(e) => setWorkVerified(e.target.checked)}
                  className="h-4 w-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs font-semibold text-emerald-950 dark:text-emerald-200">
                  I confirm that the service was executed on-site, equipment is operational, and the customer acknowledged work completion.
                </span>
              </label>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              STEP 2: Spare Parts & Service Charges
          ───────────────────────────────────────────────────────────── */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* 100% AMC Coverage Waiver Checkbox Banner */}
              <div className="p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFullCoverage}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsFullCoverage(checked);
                      setPartIsCovered(checked);
                      if (checked) {
                        setLabourFee(0);
                        setDiagnosticFee(0);
                        setConveyanceFee(0);
                      }
                    }}
                    className="h-4 w-4 rounded border-emerald-500 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200 block">
                      100% Covered under AMC / Warranty (₹0 Final Bill)
                    </span>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      When enabled, all parts and labour charges are fully waived under contract terms.
                    </p>
                  </div>
                </label>
                <Badge className={cn(
                  "text-[10px] font-bold self-start sm:self-auto",
                  isFullCoverage ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground"
                )}>
                  {isFullCoverage ? "100% Waived (₹0 Bill)" : "Standard Billable"}
                </Badge>
              </div>

              {/* Tax Mode Selector (Tax Included vs Tax Excluded) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border bg-card">
                <div>
                  <span className="text-xs font-bold text-foreground block">Tax Calculation Mode</span>
                  <p className="text-[11px] text-muted-foreground">
                    Choose whether GST (18%) is already included in item rates or calculated additionally.
                  </p>
                </div>
                <div className="flex items-center bg-muted/70 p-0.5 rounded-lg border text-xs self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setTaxMode("included")}
                    className={cn(
                      "px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer",
                      taxMode === "included"
                        ? "bg-background text-primary shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Tax Included (Default)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaxMode("excluded")}
                    className={cn(
                      "px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer",
                      taxMode === "excluded"
                        ? "bg-background text-primary shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Tax Excluded (+18% GST)
                  </button>
                </div>
              </div>

              {/* Spare Parts Selection Strip */}
              <div className="p-4 rounded-xl border bg-card space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-primary" />
                    <span className="font-bold text-xs text-foreground">Add Spare Parts Used by Technician</span>
                  </div>
                  {loadingTrunk && (
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Loading technician trunk stock…
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  {/* Combobox Catalog Part Selection */}
                  <div className="md:col-span-5 space-y-1">
                    <Label className="text-[11px] font-semibold text-muted-foreground">Select Part from Inventory</Label>
                    <ProductSelectCombobox
                      value={selectedComboboxPart?.id || ""}
                      valueName={selectedComboboxPart?.name}
                      onSelect={(prod) => {
                        setSelectedComboboxPart(prod);
                      }}
                      allowClear={true}
                      onClear={() => {
                        setSelectedComboboxPart(null);
                      }}
                      onlySpares={true}
                      placeholder="Search spare parts…"
                    />
                  </div>

                  {/* Stock Source: Trunk vs Store with LIVE Available Numbers */}
                  <div className="md:col-span-3 space-y-1">
                    <Label className="text-[11px] font-semibold text-muted-foreground">Inventory Source</Label>
                    <Select value={partSource} onValueChange={(val: "trunk" | "store") => setPartSource(val)}>
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem
                          value="trunk"
                          disabled={!serviceRequest.technicianId}
                        >
                          {serviceRequest.technicianId
                            ? `Technician Trunk (${serviceRequest.technicianName || "Technician"}) — ${currentPartTrunkStock} available`
                            : "Technician Trunk — No technician assigned"}
                        </SelectItem>
                        <SelectItem value="store">
                          Store Warehouse Stock — {currentPartStoreStock} available
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Installed Qty */}
                  <div className="md:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-muted-foreground">Qty Installed</Label>
                    <Input
                      type="number"
                      min={1}
                      value={partQuantity}
                      onChange={(e) => setPartQuantity(Math.max(1, Number(e.target.value)))}
                      className="h-9 text-xs"
                    />
                  </div>

                  {/* Add Button */}
                  <div className="md:col-span-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddPart}
                      disabled={!selectedComboboxPart}
                      className="w-full h-9 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add Part
                    </Button>
                  </div>
                </div>

                {/* Individual Part Coverage Toggle when 100% full coverage is not turned on */}
                {!isFullCoverage && (serviceRequest.serviceType === "AMC" || serviceRequest.serviceType === "Warranty" || hasActiveAmcOrWarranty) && (
                  <label className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={partIsCovered}
                      onChange={(e) => setPartIsCovered(e.target.checked)}
                      className="rounded"
                    />
                    <span>Mark this item as covered under warranty/AMC (Charge ₹0 to customer)</span>
                  </label>
                )}
              </div>

              {/* Table of Used Spare Parts */}
              <div className="rounded-xl border bg-card overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b text-[11px] font-bold uppercase text-muted-foreground">
                    <tr>
                      <th className="p-3">Part Details</th>
                      <th className="p-3">Stock Source</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Unit Rate</th>
                      <th className="p-3 text-center">Tax %</th>
                      <th className="p-3 text-right">Amount</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {usedParts.map((p) => (
                      <tr key={p.id} className="hover:bg-muted/20">
                        <td className="p-3">
                          <div className="font-semibold text-foreground">{p.name}</div>
                          <div className="font-mono text-[10px] text-muted-foreground">{p.sku}</div>
                          {p.isCovered && (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[9px] mt-0.5">
                              Free Under AMC / Warranty
                            </Badge>
                          )}
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className="text-[10px]">
                            {p.source === "trunk" ? "Technician Trunk" : "Store Warehouse"}
                          </Badge>
                        </td>
                        <td className="p-3 text-center font-bold">{p.installedQty}</td>
                        <td className="p-3 text-right">
                          {p.isCovered ? (
                            <span>
                              <span className="line-through text-muted-foreground mr-1">
                                ₹{p.unitPrice.toLocaleString("en-IN")}
                              </span>
                              <span className="text-emerald-700 font-bold">₹0</span>
                            </span>
                          ) : (
                            `₹${p.unitPrice.toLocaleString("en-IN")}`
                          )}
                        </td>
                        <td className="p-3 text-center text-muted-foreground">{p.taxRate}%</td>
                        <td className="p-3 text-right font-bold text-foreground">
                          {p.isCovered
                            ? "₹0.00"
                            : `₹${(p.installedQty * p.unitPrice).toLocaleString("en-IN")}`}
                        </td>
                        <td className="p-3 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer"
                            onClick={() => handleRemovePart(p.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {usedParts.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-muted-foreground italic">
                          No spare parts added. If only service/labour was performed, proceed below.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Labour, Diagnostic, Conveyance Fees & Discounts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-foreground block">Labour & Service Fees</span>
                    {isFullCoverage && (
                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[9px]">
                        Waived in AMC (₹0)
                      </Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Labour Fee (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        disabled={isFullCoverage}
                        value={labourFee}
                        onChange={(e) => setLabourFee(Math.max(0, Number(e.target.value)))}
                        className={cn("h-8 text-xs", isFullCoverage && "bg-muted/50")}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Diagnostic Fee (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        disabled={isFullCoverage}
                        value={diagnosticFee}
                        onChange={(e) => setDiagnosticFee(Math.max(0, Number(e.target.value)))}
                        className={cn("h-8 text-xs", isFullCoverage && "bg-muted/50")}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Travel / Conveyance (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        disabled={isFullCoverage}
                        value={conveyanceFee}
                        onChange={(e) => setConveyanceFee(Math.max(0, Number(e.target.value)))}
                        className={cn("h-8 text-xs", isFullCoverage && "bg-muted/50")}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Special Discount (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        disabled={isFullCoverage}
                        value={discountAmount}
                        onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value)))}
                        className={cn("h-8 text-xs", isFullCoverage && "bg-muted/50")}
                      />
                    </div>
                  </div>
                </div>

                {/* Calculation Summary Card */}
                <div className="p-4 rounded-xl border bg-muted/20 flex flex-col justify-between space-y-2">
                  <span className="font-bold text-xs text-foreground block">Computed Billing Summary</span>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Parts Gross Subtotal:</span>
                      <span className="font-semibold text-foreground">
                        ₹{billingSummary.partsGrossSubtotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Labour & Services Subtotal:</span>
                      <span className="font-semibold text-foreground">
                        ₹{billingSummary.serviceGrossSubtotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                    {billingSummary.discountAmount > 0 && !isFullCoverage && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount:</span>
                        <span>- ₹{billingSummary.discountAmount.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-muted-foreground">
                      <span>GST / Taxes ({taxMode === "included" ? "Included" : "18% Excluded"}):</span>
                      <span className="font-semibold text-foreground">
                        ₹{billingSummary.taxAmount.toLocaleString("en-IN")}
                      </span>
                    </div>
                    {isFullCoverage && (
                      <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1.5 rounded border border-emerald-300">
                        <span>AMC / Warranty Full Coverage Waiver:</span>
                        <span>- ₹{billingSummary.coverageWaiverAmount.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    <div className="border-t pt-2 mt-1 flex justify-between items-center">
                      <span className="font-bold text-sm text-foreground">Final Bill Total:</span>
                      <span
                        className={cn(
                          "font-extrabold text-base font-mono",
                          isFullCoverage ? "text-emerald-700 dark:text-emerald-400" : "text-primary"
                        )}
                      >
                        ₹{billingSummary.grandTotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              STEP 3: Manual Bill Entry & Customer Payment
          ───────────────────────────────────────────────────────────── */}
          {currentStep === 3 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Manual Bill vs Digital Invoice Toggle */}
              <div className="p-4 rounded-xl border bg-card space-y-4">
                <div className="flex items-center justify-between pb-2 border-b">
                  <span className="font-bold text-xs text-foreground">1. Bill Type Issued on Site</span>
                  <div className="inline-flex rounded-lg border p-0.5 bg-muted">
                    <button
                      type="button"
                      onClick={() => setBillType("manual")}
                      className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                        billType === "manual"
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Manual Paper Bill (Technician Book)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillType("system")}
                      className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                        billType === "system"
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Generate System Digital Invoice
                    </button>
                  </div>
                </div>

                {/* Manual Bill Number & Date Input */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      {billType === "manual" ? "Manual Bill / Receipt #" : "System Invoice Prefix"} *
                    </Label>
                    <Input
                      value={manualBillNo}
                      onChange={(e) => setManualBillNo(e.target.value)}
                      placeholder={
                        billType === "system"
                          ? "Auto-generated sequence (e.g. MB-10001)"
                          : "Enter paper receipt # or leave blank for next sequence (e.g. MB-10001)"
                      }
                      className="h-9 font-mono font-bold"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      {billType === "manual"
                        ? "Enter physical receipt # from technician's bill book, or leave blank to auto-allocate sequence."
                        : "The organization's transactional sequence will generate an invoice number."}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Bill Issue Date *</Label>
                    <Input
                      type="date"
                      value={manualBillDate}
                      onChange={(e) => setManualBillDate(e.target.value)}
                      className="h-9"
                    />
                  </div>
                </div>

                {/* File Upload for Bill Scan */}
                <div className="space-y-2 border-t pt-3">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-primary" />
                    Upload Photo / PDF Scan of Technician's Bill Receipt (Optional)
                  </Label>
                  <div className="flex items-center gap-3">
                    <label className="border-2 border-dashed border-border/80 hover:border-primary/60 rounded-lg p-3 text-center cursor-pointer transition-colors flex-1 flex items-center justify-center gap-2">
                      <Upload className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-medium">
                        {billFile ? billFile.name : "Click to browse or drop bill scan (PNG, JPG, PDF)"}
                      </span>
                      <input type="file" accept="image/*,application/pdf" onChange={handleFileChange} className="hidden" />
                    </label>
                    {billFile && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setBillFile(null);
                          setBillFilePreview(null);
                        }}
                        className="h-9 w-9 text-destructive cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {billFilePreview && (
                    <div className="p-2 border rounded-lg bg-muted/20 w-fit">
                      <img src={billFilePreview} alt="Bill Preview" className="h-20 w-auto rounded object-contain border" />
                    </div>
                  )}
                </div>
              </div>

              {/* Customer Payment Collection on Site */}
              <div className="p-4 rounded-xl border bg-card space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-foreground block">
                    2. Payment Collected from Customer on Site
                  </span>
                  {isFullCoverage && (
                    <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
                      100% AMC / Warranty Covered (₹0 Bill)
                    </Badge>
                  )}
                </div>

                {isFullCoverage ? (
                  <div className="p-3.5 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center gap-2.5 text-emerald-950 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-semibold">
                      This service is 100% covered under AMC / Warranty terms. The customer bill total is <strong>₹0.00</strong>. No customer payment or collection is required.
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Bill Grand Total</Label>
                        <div className="text-base font-extrabold text-foreground">
                          ₹{billingSummary.grandTotal.toLocaleString("en-IN")}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Amount Collected on Site (₹) *</Label>
                        <Input
                          type="number"
                          min={0}
                          value={customerPaidAmount}
                          onChange={(e) => {
                            setIsCustomPaidAmount(true);
                            setCustomerPaidAmount(Math.max(0, Number(e.target.value)));
                          }}
                          className="h-9 font-bold text-emerald-700 dark:text-emerald-400 text-sm"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Customer Payment Mode *</Label>
                        <Select
                          value={customerPaymentMode}
                          onValueChange={(val: "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer") =>
                            setCustomerPaymentMode(val)
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Cash">Cash (Collected by Technician)</SelectItem>
                            <SelectItem value="Direct Company UPI / QR">Direct Company UPI / QR Code</SelectItem>
                            <SelectItem value="Card / POS">Card / POS Terminal</SelectItem>
                            <SelectItem value="Bank Transfer">Bank Transfer / IMPS / NEFT</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {customerPaymentMode !== "Cash" && (
                      <div className="space-y-1 pt-1">
                        <Label className="text-xs font-semibold">Transaction Reference / UTR Number</Label>
                        <Input
                          placeholder="e.g. UPI/20261123/9982481"
                          value={transactionRef}
                          onChange={(e) => setTransactionRef(e.target.value)}
                          className="h-8 font-mono text-xs"
                        />
                      </div>
                    )}

                    {/* Customer Due Alert Banner */}
                    {customerDueAmount > 0 ? (
                      <div className="p-3.5 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-xs">
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                            Outstanding Customer Due: ₹{customerDueAmount.toLocaleString("en-IN")}
                          </div>
                          <Badge variant="outline" className="text-amber-800 border-amber-400 bg-amber-100 font-bold text-[10px]">
                            Customer Balance
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                              Expected Clearance Date *
                            </Label>
                            <Input
                              type="date"
                              value={expectedClearanceDate}
                              onChange={(e) => setExpectedClearanceDate(e.target.value)}
                              className="h-8 text-xs bg-background"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                              Due Notes / Promise to Pay
                            </Label>
                            <Input
                              placeholder="e.g. Will pay remaining balance on month-end…"
                              value={customerDueNotes}
                              onChange={(e) => setCustomerDueNotes(e.target.value)}
                              className="h-8 text-xs bg-background"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-amber-800 dark:text-amber-400">
                          • This balance will be automatically tracked in Customer Due Payments.
                        </p>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-medium">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Customer Bill is Paid in Full (₹0.00 Balance).
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              STEP 4: Technician Handover & Final Office Closure
          ───────────────────────────────────────────────────────────── */}
          {currentStep === 4 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Cash Reconciliation Card */}
              <div className="p-4 rounded-xl border bg-card space-y-4">
                <span className="font-bold text-xs text-foreground block">
                  1. Technician Payment Handover to Office
                </span>

                {isFullCoverage ? (
                  <div className="p-3.5 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center gap-2.5 text-emerald-950 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-semibold">
                      Zero cash collected on-site (100% AMC / Warranty waiver). Technician cash handover is reconciled at <strong>₹0.00</strong>.
                    </span>
                  </div>
                ) : isCashMode ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg border bg-muted/20">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          Customer Paid to Tech
                        </span>
                        <div className="font-bold text-sm text-foreground mt-0.5">
                          ₹{customerPaidAmount.toLocaleString("en-IN")}
                        </div>
                        <span className="text-[10px] text-muted-foreground">Mode: Physical Cash</span>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-foreground">
                          Cash Handed Over by Tech (₹) *
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={cashHandedOver}
                          onChange={(e) => setCashHandedOver(Math.max(0, Number(e.target.value)))}
                          className="h-8 font-bold text-xs"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-foreground">
                          Office Verified Received (₹) *
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={officeVerifiedCash}
                          onChange={(e) => setOfficeVerifiedCash(Math.max(0, Number(e.target.value)))}
                          className="h-8 font-bold text-xs bg-background"
                        />
                      </div>
                    </div>

                    {/* Discrepancy Callouts */}
                    {hasCashShortfall ? (
                      <div className="p-4 rounded-lg border border-destructive/40 bg-destructive/5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="space-y-1">
                            {technicianShortfall > 0 && (
                              <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                                <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                                Technician Cash Shortfall: ₹{technicianShortfall.toLocaleString("en-IN")}
                              </div>
                            )}
                            {officeDiscrepancy > 0 && (
                              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                Office Verification Difference: ₹{officeDiscrepancy.toLocaleString("en-IN")} less than handed over
                              </div>
                            )}
                            {officeShortfall > 0 && technicianShortfall === 0 && officeDiscrepancy === 0 && (
                              <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                                <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                                Total Office Cash Shortfall: ₹{officeShortfall.toLocaleString("en-IN")}
                              </div>
                            )}
                          </div>
                          <Badge variant="destructive" className="font-bold text-[10px] w-fit">
                            Pending Settlement
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-destructive">
                              Shortfall Reason Category *
                            </Label>
                            <Select value={shortfallReason} onValueChange={setShortfallReason}>
                              <SelectTrigger className="h-8 text-xs bg-background">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Emergency Fuel & Travel Advance">
                                  Emergency Fuel & Travel Advance
                                </SelectItem>
                                <SelectItem value="Pending Next-Day Office Deposit">
                                  Pending Next-Day Office Deposit
                                </SelectItem>
                                <SelectItem value="Cash Handover Discrepancy">
                                  Cash Handover Discrepancy
                                </SelectItem>
                                <SelectItem value="Staff Deductible IOU">Staff Deductible IOU</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-destructive">
                              Settlement Remarks *
                            </Label>
                            <Input
                              placeholder="e.g. Used ₹200 for emergency petrol, receipt to be submitted…"
                              value={settlementRemarks}
                              onChange={(e) => setSettlementRemarks(e.target.value)}
                              className="h-8 text-xs bg-background"
                            />
                          </div>
                        </div>

                        <div className="text-[11px] text-muted-foreground space-y-0.5 pt-1">
                          <p>
                            • <strong>Customer Ledger Protection</strong>: Customer paid ₹{customerPaidAmount.toLocaleString("en-IN")}, so customer owes <strong>₹0</strong> for this payment.
                          </p>
                          <p>
                            • <strong>Technician Ledger</strong>: The ₹{technicianShortfall.toLocaleString("en-IN")} shortage is logged under technician settlement receivables.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-medium">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Technician Cash Handover is 100% Balanced (₹{cashHandedOver.toLocaleString("en-IN")} Verified & Deposited).
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-lg border border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 text-blue-900 dark:text-blue-300 space-y-1">
                    <div className="flex items-center gap-2 font-bold text-xs">
                      <CreditCard className="h-4 w-4 text-blue-600" />
                      Direct Digital Payment ({customerPaymentMode})
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      The customer paid directly to the company bank account / QR code.
                      The field technician carried ₹0.00 cash, so physical cash handover is bypassed.
                    </p>
                  </div>
                )}
              </div>

              {/* Office Closure Audit Trail */}
              <div className="p-4 rounded-xl border bg-card space-y-3">
                <span className="font-bold text-xs text-foreground block">
                  2. Office Verification & Closure Sign-Off
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Verified & Closed By *</Label>
                    <Input
                      value={officeStaffName}
                      onChange={(e) => setOfficeStaffName(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Verification Date & Time</Label>
                    <Input
                      disabled
                      value={new Date().toLocaleString("en-IN")}
                      className="h-8 text-xs bg-muted/30"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Office Closure Remarks (Optional)</Label>
                  <Textarea
                    placeholder="Enter any additional office notes, warranty card stamp verification, or customer feedback remarks…"
                    value={finalOfficeNotes}
                    onChange={(e) => setFinalOfficeNotes(e.target.value)}
                    rows={2}
                    className="text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer: Sticky Bottom Bar with Real-Time Summary & Navigation */}
        <DialogFooter className="p-4 border-t bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Live Financial Reconciliation Ticker */}
          <div className="flex items-center gap-3 text-xs w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <span className="font-bold text-foreground">
              Bill: <strong className="text-primary font-mono">₹{billingSummary.grandTotal.toLocaleString("en-IN")}</strong>
            </span>
            <span className="text-muted-foreground">|</span>
            <span className="text-muted-foreground">
              Cust Paid: <strong className="text-emerald-700 font-mono">₹{customerPaidAmount.toLocaleString("en-IN")}</strong>
            </span>
            {customerDueAmount > 0 && (
              <>
                <span className="text-muted-foreground">|</span>
                <span className="text-amber-700 font-bold">
                  Cust Due: <strong className="font-mono">₹{customerDueAmount.toLocaleString("en-IN")}</strong>
                </span>
              </>
            )}
            {isCashMode && hasCashShortfall && (
              <>
                <span className="text-muted-foreground">|</span>
                <span className="text-destructive font-bold">
                  Cash Shortfall: <strong className="font-mono">₹{Math.max(technicianShortfall, officeShortfall).toLocaleString("en-IN")}</strong>
                </span>
              </>
            )}
          </div>

          {/* Stepper Buttons */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>

            {currentStep > 1 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3 | 4)}
                className="text-xs cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                Back
              </Button>
            )}

            {currentStep < 4 ? (
              <Button
                size="sm"
                onClick={handleNextStep}
                className="text-xs font-bold cursor-pointer"
              >
                Next Step
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => void handleFinalClosure()}
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Closing Service…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                    Confirm Office Closure
                  </>
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
