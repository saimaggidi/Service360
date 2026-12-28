import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/data-primitives";
import { toast } from "sonner";
import { type CatalogProductItem } from "@/components/shared/catalog/ProductSelectCombobox";
import { staffSparesService, type StaffTrunkItem } from "@/features/staff/services/staff-spares.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import type { CustomerProduct } from "@/types/customer-product.types";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
import type { CustomerAmcContractItem } from "@/types/amc-contract.types";
import { apiClient } from "@/services/api/api-client";
import { mediaService } from "@/features/media/media.service";
import {
  attachMediaIdsSafe,
  isMediaUuid,
  uploadSingleMediaDocument,
} from "@/features/media/components/DispatchAttachmentCard";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { customerSparePartService } from "@/features/customers/services/customer-spare-part.service";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type {
  CustomerServiceRequest,
  CompleteAndCloseServiceRequestPayload,
} from "@/types/customer-service-request.types";
import {
  Check,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import {
  calculateClosureTotals,
  calculateShortfallDiscrepancies,
  isProductUnderWarranty,
  parseHandoverSplitFromPayments,
  syncNonCustomHandoverChannels,
  type ClosureUsedPartItem,
} from "../utils/service-closure-calculations";
import { ClosureStep1Verification } from "./closure-steps/ClosureStep1Verification";
import { ClosureStep2PartsBilling } from "./closure-steps/ClosureStep2PartsBilling";
import { ClosureStep3ManualBill } from "./closure-steps/ClosureStep3ManualBill";
import { ClosureStep4Settlement } from "./closure-steps/ClosureStep4Settlement";

export interface ServiceCompletionClosureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceRequest: CustomerServiceRequest | null;
  mode?: "create" | "edit";
  onSuccess: () => void;
}

export type UsedSparePartItem = ClosureUsedPartItem;
export { isProductUnderWarranty };

export function ServiceCompletionClosureModal({
  open,
  onOpenChange,
  serviceRequest,
  mode,
  onSuccess,
}: ServiceCompletionClosureModalProps) {
  const isEditMode = mode === "edit" || serviceRequest?.status === "Completed";
  // Wizard Navigation: Step 1 -> 2 -> 3 -> 4
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Verification & Asset Detection
  const [workVerified, setWorkVerified] = useState<boolean>(false);
  const [verificationRemarks, setVerificationRemarks] = useState<string>("");
  const [verifiedSerialCode, setVerifiedSerialCode] = useState<string>("");
  const [barcodeVerified, setBarcodeVerified] = useState<boolean>(false);
  const [completedPhotos, setCompletedPhotos] = useState<File[]>([]);
  const [completedPhotoPreviews, setCompletedPhotoPreviews] = useState<string[]>([]);
  const [registeredProducts, setRegisteredProducts] = useState<CustomerProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(false);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [guestEquipmentName, setGuestEquipmentName] = useState<string>("");
  const [activeAmcContract, setActiveAmcContract] = useState<CustomerAmcContractItem | null>(null);
  const [hasActiveAmcOrWarranty, setHasActiveAmcOrWarranty] = useState<boolean>(false);
  const [checkingCoverage, setCheckingCoverage] = useState<boolean>(false);

  // Step 2: Spare Parts & Billing Options
  const [usedParts, setUsedParts] = useState<ClosureUsedPartItem[]>([]);
  const [technicianTrunk, setTechnicianTrunk] = useState<StaffTrunkItem[]>([]);
  const [loadingTrunk, setLoadingTrunk] = useState<boolean>(false);
  const [selectedComboboxPart, setSelectedComboboxPart] = useState<CatalogProductItem | null>(null);
  const [partSource, setPartSource] = useState<"trunk" | "store">("trunk");
  const [partQuantity, setPartQuantity] = useState<number>(1);
  const [partIsCovered, setPartIsCovered] = useState<boolean>(false);
  const [isFullCoverage, setIsFullCoverage] = useState<boolean>(false);
  const [taxMode, setTaxMode] = useState<"included" | "excluded">("included");
  const [labourFee, setLabourFee] = useState<number>(0);
  const [diagnosticFee, setDiagnosticFee] = useState<number>(0);
  const [conveyanceFee, setConveyanceFee] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [selectedServiceCategory, setSelectedServiceCategory] = useState<string>("");
  const [fetchedProductCategory, setFetchedProductCategory] = useState<string | null>(null);
  const [serviceCategories, setServiceCategories] = useState<Array<{ name: string; price: number }>>([]);
  const [additionalCharges, setAdditionalCharges] = useState<Array<{ label: string; amount: number }>>([]);

  // Step 3: Invoice & Customer Payment
  const [billType, setBillType] = useState<"manual" | "system">("system");
  const [manualBillNo, setManualBillNo] = useState<string>("");
  const [manualBillDate, setManualBillDate] = useState<string>(() =>
    new Date(Date.now() + 19800 * 1000).toISOString().split("T")[0]
  );
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billFilePreview, setBillFilePreview] = useState<string | null>(null);
  const [customerPaidAmount, setCustomerPaidAmount] = useState<number>(0);
  const [isCustomPaidAmount, setIsCustomPaidAmount] = useState<boolean>(false);
  const [isCustomCashHandedOver, setIsCustomCashHandedOver] = useState<boolean>(false);
  const [isCustomOfficeVerifiedCash, setIsCustomOfficeVerifiedCash] = useState<boolean>(false);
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

  // Step 4: Technician Handover & Settlement
  const [cashHandedOver, setCashHandedOver] = useState<number>(0);
  const [officeVerifiedCash, setOfficeVerifiedCash] = useState<number>(0);
  const [useHandoverCash, setUseHandoverCash] = useState<boolean>(true);
  const [useHandoverUpi, setUseHandoverUpi] = useState<boolean>(false);
  const [handoverCashAmount, setHandoverCashAmount] = useState<number>(0);
  const [handoverUpiAmount, setHandoverUpiAmount] = useState<number>(0);
  const [shortfallReason, setShortfallReason] = useState<string>("Emergency Fuel & Travel Advance");
  const [settlementRemarks, setSettlementRemarks] = useState<string>("");
  const [officeStaffName, setOfficeStaffName] = useState<string>("Office Admin");
  const [finalOfficeNotes, setFinalOfficeNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [loadingEditData, setLoadingEditData] = useState<boolean>(false);

  const isGuestCustomer = Boolean(
    serviceRequest?.customerType === "Guest" ||
      serviceRequest?.isGuest ||
      !serviceRequest?.customerId
  );

  // Reset / initialize state when modal opens
  useEffect(() => {
    let cancelled = false;
    if (open && serviceRequest) {
      setCurrentStep(1);
      setWorkVerified(isEditMode);
      setVerifiedSerialCode(serviceRequest.serialNumber || "");
      setBarcodeVerified(false);
      setCompletedPhotos([]);
      setCompletedPhotoPreviews([]);
      setVerificationRemarks(serviceRequest.complaintRemarks || "");
      setSelectedProductId(serviceRequest.customerProductId || "");
      setGuestEquipmentName("");
      setUsedParts([]);
      setSelectedComboboxPart(null);
      setPartQuantity(1);
      setIsCustomPaidAmount(isEditMode);
      setIsCustomCashHandedOver(isEditMode);
      setIsCustomOfficeVerifiedCash(isEditMode);
      setCustomerPaidAmount(isEditMode ? Number(serviceRequest.customerPaidAmount ?? 0) : 0);
      const initHanded = isEditMode
        ? Number(serviceRequest.cashHandedOver ?? serviceRequest.customerPaidAmount ?? 0)
        : 0;
      setCashHandedOver(initHanded);
      setUseHandoverCash(true);
      setUseHandoverUpi(false);
      setHandoverCashAmount(initHanded);
      setHandoverUpiAmount(0);
      setOfficeVerifiedCash(
        isEditMode
          ? Number(
              serviceRequest.officeVerifiedCash ??
                serviceRequest.cashHandedOver ??
                serviceRequest.customerPaidAmount ??
                0
            )
          : 0
      );
      setManualBillNo(isEditMode ? serviceRequest.manualBillNumber || "" : "");
      setManualBillDate(
        (isEditMode ? serviceRequest.billDate || serviceRequest.completedDate : null) ||
          new Date(Date.now() + 19800 * 1000).toISOString().split("T")[0]
      );
      setBillFile(null);
      setBillFilePreview(isEditMode ? serviceRequest.billScanUrl || null : null);
      const srExtras = serviceRequest as typeof serviceRequest & {
        expectedClearanceDate?: string | null;
        customerDueNotes?: string | null;
      };
      setExpectedClearanceDate(() => {
        if (isEditMode && srExtras.expectedClearanceDate) {
          return String(srExtras.expectedClearanceDate).slice(0, 10);
        }
        const d = new Date();
        d.setDate(d.getDate() + 7);
        return d.toISOString().split("T")[0];
      });
      setCustomerDueNotes(isEditMode ? srExtras.customerDueNotes || "" : "");
      setTaxMode("included");
      setDiagnosticFee(0);
      setConveyanceFee(0);
      setDiscountAmount(0);
      setSelectedServiceCategory(serviceRequest.serviceCategory || "");
      const initialRemarkCat = String(serviceRequest.complaintRemarks || "").match(
        /Product Category:\s*([^\n\r|]+)/i
      )?.[1]?.trim() || null;
      const initialCat = serviceRequest.productCategoryName || initialRemarkCat || null;
      setFetchedProductCategory(initialCat);
      if (!initialCat && serviceRequest.serviceRequestId) {
        customerServiceRequestService
          .getById(serviceRequest.serviceRequestId)
          .then((full) => {
            const fullRemarkCat = String(full?.complaintRemarks || "").match(
              /Product Category:\s*([^\n\r|]+)/i
            )?.[1]?.trim() || null;
            const resolved = full?.productCategoryName || fullRemarkCat || null;
            if (resolved) {
              setFetchedProductCategory(resolved);
            } else if (serviceRequest.customerId && serviceRequest.customerProductId) {
              customerProductService
                .getSummaryByCustomer(serviceRequest.customerId)
                .then((items) => {
                  const matched = items.find((i) => i.id === serviceRequest.customerProductId);
                  if (matched?.productCategoryName) {
                    setFetchedProductCategory(matched.productCategoryName);
                  }
                })
                .catch(() => {});
            }
          })
          .catch(() => {});
      }
      setAdditionalCharges(
        Array.isArray(serviceRequest.additionalCharges)
          ? serviceRequest.additionalCharges.map((c) => ({
              label: String(c.label || ""),
              amount: Math.max(0, Number(c.amount) || 0),
            }))
          : []
      );
      mastersService
        .getOptions("service-types")
        .then((opts) => {
          const rows = Array.isArray(opts) ? opts : [];
          setServiceCategories(
            rows
              .filter((r) => r.isActive !== false && String(r.name || "").trim() !== "")
              .map((r) => ({
                name: String(r.name).trim(),
                price: Number((r as { price?: number | string }).price ?? 0),
              }))
          );
        })
        .catch(() => setServiceCategories([]));
      setCustomerPaymentMode(
        isEditMode && serviceRequest.paymentMode
          ? (serviceRequest.paymentMode as
              | "Cash"
              | "Direct Company UPI / QR"
              | "Card / POS"
              | "Bank Transfer")
          : "Cash"
      );
      setTransactionRef(isEditMode ? serviceRequest.paymentReference || "" : "");
      setShortfallReason(
        isEditMode && serviceRequest.shortfallReason
          ? serviceRequest.shortfallReason
          : "Emergency Fuel & Travel Advance"
      );
      setSettlementRemarks(isEditMode ? serviceRequest.shortfallSettlementNotes || "" : "");
      setOfficeStaffName(
        isEditMode && (serviceRequest.closedBy || serviceRequest.completedBy)
          ? serviceRequest.closedBy || serviceRequest.completedBy || "Office Admin"
          : "Office Admin"
      );
      setFinalOfficeNotes("");

      const isAmcOrWarrantyType =
        serviceRequest.serviceType === "AMC" || serviceRequest.serviceType === "Warranty";

      if (isEditMode) {
        setLoadingEditData(true);
        Promise.allSettled([
          unifiedInvoiceService.findByServiceRequest(
            serviceRequest.serviceRequestId,
            serviceRequest.customerId,
            serviceRequest.invoiceId
          ),
          serviceRequest.customerId
            ? customerSparePartService.listByCustomer(serviceRequest.customerId)
            : Promise.resolve([]),
        ])
          .then(([invRes, sparesRes]) => {
            if (cancelled) return;
            const linkedInv = invRes.status === "fulfilled" ? invRes.value : null;
            if (linkedInv) {
              if (!serviceRequest.manualBillNumber && linkedInv.invoiceNumber) {
                setManualBillNo(linkedInv.invoiceNumber);
              }
              if (serviceRequest.customerPaidAmount === null || serviceRequest.customerPaidAmount === undefined) {
                setCustomerPaidAmount(Number(linkedInv.amountPaid || 0));
              }
              const restoredSplit = parseHandoverSplitFromPayments(
                linkedInv.payments,
                initHanded
              );
              if (restoredSplit) {
                setUseHandoverCash(restoredSplit.useHandoverCash);
                setUseHandoverUpi(restoredSplit.useHandoverUpi);
                setHandoverCashAmount(restoredSplit.handoverCashAmount);
                setHandoverUpiAmount(restoredSplit.handoverUpiAmount);
              }
            }

            const rawSpares = sparesRes.status === "fulfilled" ? sparesRes.value : [];

            const closureSpares = rawSpares
              .filter((sp) => {
                const matchesReq = sp.serviceRequestId === serviceRequest.serviceRequestId;
                const matchesSrc = !sp.sourceType || sp.sourceType === "service_closure";
                return matchesReq && matchesSrc;
              })
              .map((sp, idx): ClosureUsedPartItem => {
                const qty = Math.max(1, Number(sp.quantity || 1));
                const unitPrice = Number(sp.unitPrice ?? sp.salePrice ?? 0);
                const partId = String(sp.sparePartId || sp.customerSparePartId || sp.id || `sp-${idx}`);
                return {
                  id: String(sp.customerSparePartId || sp.id || `edit-${partId}-${idx}`),
                  partId,
                  name: String(sp.partName || "Spare Part"),
                  sku: String(sp.sku || ""),
                  source: "store",
                  installedQty: qty,
                  unitPrice,
                  availableStock: qty,
                  isCovered: unitPrice === 0,
                  taxRate: Number((sp as { gstRate?: number | null }).gstRate ?? 0),
                };
              });

            setUsedParts(closureSpares);
            const hasPersistedBilling =
              serviceRequest.labourFee !== undefined && serviceRequest.labourFee !== null;
            if (hasPersistedBilling) {
              setIsFullCoverage(Boolean(serviceRequest.isFullCoverage));
              setTaxMode(serviceRequest.taxMode === "excluded" ? "excluded" : "included");
              setDiscountAmount(Number(serviceRequest.discountAmount ?? linkedInv?.discountAmount ?? 0));
              setLabourFee(Math.max(0, Number(serviceRequest.labourFee ?? 0)));
            } else {
              const partsTotal = closureSpares.reduce(
                (sum, p) => sum + (p.isCovered ? 0 : p.installedQty * p.unitPrice),
                0
              );
              const savedAdditionalTotal = Array.isArray(serviceRequest.additionalCharges)
                ? serviceRequest.additionalCharges.reduce(
                    (sum, c) => sum + Math.max(0, Number(c.amount) || 0),
                    0
                  )
                : 0;
              const savedDiscount = Number(linkedInv?.discountAmount ?? 0);
              const savedTotal = Number(linkedInv?.grandTotal ?? serviceRequest.totalCharges ?? 0);
              setDiscountAmount(savedDiscount);
              if (savedTotal === 0 && isAmcOrWarrantyType) {
                setIsFullCoverage(true);
                setLabourFee(0);
              } else {
                setIsFullCoverage(false);
                setLabourFee(
                  Math.max(0, savedTotal + savedDiscount - partsTotal - savedAdditionalTotal)
                );
              }
            }
          })
          .finally(() => {
            if (!cancelled) setLoadingEditData(false);
          });
      } else {
        setLoadingEditData(false);
      }

      if (!isGuestCustomer && serviceRequest.customerId) {
        setLoadingProducts(true);
        setCheckingCoverage(true);

        Promise.allSettled([
          customerProductService.listByCustomer(serviceRequest.customerId),
          amcContractService.getContractsByCustomer(serviceRequest.customerId),
          mastersService.getOptions("service-types"),
        ])
          .then(([prodsRes, amcRes, serviceTypesRes]) => {
            const prods =
              prodsRes.status === "fulfilled" && Array.isArray(prodsRes.value) ? prodsRes.value : [];
            const amcs =
              amcRes.status === "fulfilled" && Array.isArray(amcRes.value) ? amcRes.value : [];
            const serviceTypes =
              serviceTypesRes.status === "fulfilled" && Array.isArray(serviceTypesRes.value)
                ? serviceTypesRes.value
                : [];
            const matchedServiceType = serviceTypes.find(
              (st) =>
                String(st.name || "").trim().toLowerCase() ===
                String(serviceRequest.serviceCategory || "").trim().toLowerCase()
            );
            const configuredPrice = matchedServiceType
              ? Math.max(0, Number((matchedServiceType as { price?: number | string }).price ?? 0))
              : 0;
            const defaultServiceFee = configuredPrice;

            setRegisteredProducts(prods);

            const effectiveProdId =
              serviceRequest.customerProductId || (prods.length === 1 ? prods[0].id : "");
            if (!serviceRequest.customerProductId && prods.length === 1) {
              setSelectedProductId(prods[0].id);
            }

            const todayIso = new Date().toISOString().slice(0, 10);
            const isPaidServiceRequest =
              serviceRequest.serviceType === "Paid Service" ||
              serviceRequest.serviceType === "Out-of-Warranty";

            // Only associate an AMC contract when the service request is an AMC call AND matches this exact product & is not expired
            const activeContract =
              !isPaidServiceRequest && serviceRequest.serviceType === "AMC" && effectiveProdId
                ? amcs.find(
                    (c) =>
                      c.customerProductId === effectiveProdId &&
                      (c.status === "Active" || c.status === "Expiring") &&
                      (!c.endDate || c.endDate.slice(0, 10) >= todayIso)
                  ) || null
                : null;
            setActiveAmcContract(activeContract);

            const hasActiveAmc = Boolean(activeContract);
            const hasCoverage = !isPaidServiceRequest && (isAmcOrWarrantyType || hasActiveAmc);

            setHasActiveAmcOrWarranty(hasCoverage);
            if (!isEditMode) {
              setIsFullCoverage(hasCoverage);
              setPartIsCovered(hasCoverage);
              setLabourFee(defaultServiceFee);
            }
          })
          .catch((err) => {
            console.warn("[ClosureModal] Error checking customer products and AMC:", err);
            setRegisteredProducts([]);
            setActiveAmcContract(null);
            setHasActiveAmcOrWarranty(isAmcOrWarrantyType);
            if (!isEditMode) {
              setIsFullCoverage(isAmcOrWarrantyType);
              setPartIsCovered(isAmcOrWarrantyType);
              setLabourFee(0);
            }
          })
          .finally(() => {
            setLoadingProducts(false);
            setCheckingCoverage(false);
          });
      } else {
        setRegisteredProducts([]);
        setActiveAmcContract(null);
        setHasActiveAmcOrWarranty(isAmcOrWarrantyType);
        if (!isEditMode) {
          setIsFullCoverage(isAmcOrWarrantyType);
          setPartIsCovered(isAmcOrWarrantyType);
          setLabourFee(0);
          mastersService
            .getOptions("service-types")
            .then((res) => {
              if (cancelled) return;
              const serviceTypes = Array.isArray(res) ? res : [];
              const matched = serviceTypes.find(
                (st) =>
                  String(st.name || "").trim().toLowerCase() ===
                  String(serviceRequest.serviceCategory || "").trim().toLowerCase()
              );
              const configuredPrice = matched
                ? Math.max(0, Number((matched as { price?: number | string }).price ?? 0))
                : 0;
              setLabourFee(configuredPrice);
            })
            .catch(() => {});
        }
      }

      if (serviceRequest.technicianId) {
        setLoadingTrunk(true);
        staffSparesService
          .getStaffTrunk(serviceRequest.technicianId)
          .then((items) => setTechnicianTrunk(items || []))
          .catch((err) => {
            console.warn("[ClosureModal] Could not fetch technician trunk:", err);
            setTechnicianTrunk([]);
          })
          .finally(() => setLoadingTrunk(false));
      } else {
        setTechnicianTrunk([]);
      }
    }
    return () => {
      cancelled = true;
    };
  }, [open, serviceRequest, isGuestCustomer, isEditMode]);

  // Handle bill scan attachment
  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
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
  }, []);

  const handleRemoveFile = useCallback(() => {
    setBillFile(null);
    setBillFilePreview(null);
  }, []);

  // Live stock counts for selected part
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

  // Auto-select inventory source (prefer existing row's source so qty merges cleanly)
  useEffect(() => {
    if (selectedComboboxPart) {
      const partIdStr = String(selectedComboboxPart.id);
      const selectedNameNorm = (selectedComboboxPart.name || "").trim().toLowerCase();
      const existingRow = usedParts.find(
        (p) =>
          p.partId === partIdStr ||
          (Boolean(selectedNameNorm) && p.name.trim().toLowerCase() === selectedNameNorm)
      );
      if (existingRow) {
        setPartSource(existingRow.source);
      } else if (currentPartTrunkStock > 0 && serviceRequest?.technicianId) {
        setPartSource("trunk");
      } else if (currentPartStoreStock > 0) {
        setPartSource("store");
      }
    }
  }, [selectedComboboxPart, currentPartTrunkStock, currentPartStoreStock, serviceRequest?.technicianId, usedParts]);

  // Clamp quantity to remaining available stock whenever part, source, or added rows change
  useEffect(() => {
    if (!selectedComboboxPart) return;
    const partIdStr = String(selectedComboboxPart.id);
    const rawAvailable = partSource === "trunk" ? currentPartTrunkStock : currentPartStoreStock;
    const alreadyAdded = usedParts
      .filter((p) => p.partId === partIdStr && p.source === partSource)
      .reduce((sum, p) => sum + Number(p.installedQty || 0), 0);
    const remainingAvailable = Math.max(0, rawAvailable - alreadyAdded);
    if (remainingAvailable > 0 && partQuantity > remainingAvailable) {
      setPartQuantity(remainingAvailable);
    }
  }, [selectedComboboxPart, partSource, currentPartTrunkStock, currentPartStoreStock, usedParts, partQuantity]);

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

      const partIdStr = String(selectedComboboxPart.id || `P-${Date.now()}`);
      const selectedNameNorm = (selectedComboboxPart.name || "").trim().toLowerCase();
      const existingRow = usedParts.find(
        (p) =>
          p.partId === partIdStr ||
          (Boolean(selectedNameNorm) && p.name.trim().toLowerCase() === selectedNameNorm)
      );
      const targetSource = existingRow ? existingRow.source : partSource;
      const rawAvailable = targetSource === "trunk" ? currentPartTrunkStock : currentPartStoreStock;
      const alreadyAdded = existingRow ? Number(existingRow.installedQty || 0) : 0;
      const remainingAvailable = Math.max(0, rawAvailable - alreadyAdded);
      const sourceLabel = targetSource === "trunk" ? "Technician trunk" : "Store warehouse";

      if (remainingAvailable <= 0) {
        toast.error(`${sourceLabel} has no available stock remaining for ${selectedComboboxPart.name || "this part"}.`);
        return;
      }
      if (partQuantity > remainingAvailable) {
        toast.error(`Cannot add ${partQuantity} unit(s). ${sourceLabel} has only ${remainingAvailable} available.`);
        setPartQuantity(remainingAvailable);
        return;
      }

      if (existingRow) {
        const mergedQty = existingRow.installedQty + partQuantity;
        setUsedParts((prev) =>
          prev.map((p) =>
            p.id === existingRow.id
              ? {
                  ...p,
                  installedQty: mergedQty,
                  availableStock: rawAvailable,
                  isCovered: isFullCoverage || partIsCovered || p.isCovered,
                }
              : p
          )
        );
        setSelectedComboboxPart(null);
        setPartQuantity(1);
        setPartIsCovered(isFullCoverage);
        toast.success(`Updated ${existingRow.name} quantity to ${mergedQty}`);
        return;
      }

      const rawPrice = Number(
        selectedComboboxPart.sellPrice ||
          selectedComboboxPart.price ||
          selectedComboboxPart.mrp ||
          0
      );

      const resolvedSku =
        selectedComboboxPart.sku ||
        selectedComboboxPart.code ||
        `SP-${partIdStr.length >= 8 ? partIdStr.substring(0, 8) : partIdStr}`;

      const newItem: ClosureUsedPartItem = {
        id: `PART-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        partId: partIdStr,
        name: selectedComboboxPart.name || "Spare Part",
        sku: resolvedSku,
        source: partSource,
        availableStock: remainingAvailable,
        installedQty: partQuantity,
        unitPrice: rawPrice,
        isCovered: isFullCoverage || partIsCovered,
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

  // Pure Financial Billing Calculation
  const billingSummary = useMemo(() => {
    return calculateClosureTotals({
      usedParts,
      additionalCharges,
      labourFee,
      diagnosticFee,
      conveyanceFee,
      discountAmount,
      isFullCoverage,
      taxMode,
    });
  }, [usedParts, additionalCharges, labourFee, diagnosticFee, conveyanceFee, discountAmount, isFullCoverage, taxMode]);

  // Synchronize payment amounts when grand total or full coverage changes
  useEffect(() => {
    if (isFullCoverage || billingSummary.grandTotal === 0) {
      setCustomerPaidAmount(0);
      setCashHandedOver(0);
      setOfficeVerifiedCash(0);
    } else if (!isCustomPaidAmount) {
      setCustomerPaidAmount(billingSummary.grandTotal);
      if (customerPaymentMode === "Cash") {
        if (!isCustomCashHandedOver) {
          setCashHandedOver(billingSummary.grandTotal);
          const synced = syncNonCustomHandoverChannels({
            nextTotal: billingSummary.grandTotal,
            useHandoverCash,
            useHandoverUpi,
            handoverUpiAmount,
          });
          setHandoverCashAmount(synced.handoverCashAmount);
          setHandoverUpiAmount(synced.handoverUpiAmount);
        }
        if (!isCustomOfficeVerifiedCash) {
          setOfficeVerifiedCash(billingSummary.grandTotal);
        }
      }
    }
  }, [
    billingSummary.grandTotal,
    isFullCoverage,
    isCustomPaidAmount,
    isCustomCashHandedOver,
    isCustomOfficeVerifiedCash,
    customerPaymentMode,
  ]);

  // Customer payment & cash handover synchronization handlers
  const handleCustomerPaidChange = useCallback(
    (val: number) => {
      const sanitized = Math.max(0, val);
      setIsCustomPaidAmount(true);
      setCustomerPaidAmount(sanitized);

      if (customerPaymentMode === "Cash") {
        if (!isCustomCashHandedOver) {
          setCashHandedOver(sanitized);
          const synced = syncNonCustomHandoverChannels({
            nextTotal: sanitized,
            useHandoverCash,
            useHandoverUpi,
            handoverUpiAmount,
          });
          setHandoverCashAmount(synced.handoverCashAmount);
          setHandoverUpiAmount(synced.handoverUpiAmount);
        }
        if (!isCustomOfficeVerifiedCash) {
          setOfficeVerifiedCash(isCustomCashHandedOver ? cashHandedOver : sanitized);
        }
      }
    },
    [customerPaymentMode, isCustomCashHandedOver, isCustomOfficeVerifiedCash, cashHandedOver]
  );

  const handleCustomerPaymentModeChange = useCallback(
    (mode: "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer") => {
      setCustomerPaymentMode(mode);
      if (mode !== "Cash") {
        // Physical cash handed over to tech and drawer count are 0 in non-cash modes
        setCashHandedOver(0);
        setOfficeVerifiedCash(0);
      } else {
        // Re-entering cash mode restores the cash handover to customer paid amount
        const targetCash = isCustomPaidAmount ? customerPaidAmount : billingSummary.grandTotal;
        setCashHandedOver(targetCash);
        setUseHandoverCash(true);
        setUseHandoverUpi(false);
        setHandoverCashAmount(targetCash);
        setHandoverUpiAmount(0);
        setOfficeVerifiedCash(targetCash);
        setIsCustomCashHandedOver(false);
        setIsCustomOfficeVerifiedCash(false);
      }
    },
    [billingSummary.grandTotal, customerPaidAmount, isCustomPaidAmount]
  );

  const handleCashHandedOverChange = useCallback(
    (val: number) => {
      const sanitized = Math.max(0, val);
      setIsCustomCashHandedOver(true);
      setCashHandedOver(sanitized);
      if (!isCustomOfficeVerifiedCash) {
        setOfficeVerifiedCash(sanitized);
      }
    },
    [isCustomOfficeVerifiedCash]
  );

  const syncHandoverTotals = useCallback(
    (nextCash: number, nextUpi: number) => {
      const total = Math.max(0, nextCash) + Math.max(0, nextUpi);
      setIsCustomCashHandedOver(true);
      setCashHandedOver(total);
      if (!isCustomOfficeVerifiedCash) {
        setOfficeVerifiedCash(total);
      }
    },
    [isCustomOfficeVerifiedCash]
  );

  const handleToggleHandoverCash = useCallback(
    (checked: boolean) => {
      setUseHandoverCash(checked);
      if (!checked) {
        setHandoverCashAmount(0);
        syncHandoverTotals(0, useHandoverUpi ? handoverUpiAmount : 0);
      } else {
        const defaultCash = useHandoverUpi
          ? Math.max(0, customerPaidAmount - handoverUpiAmount)
          : customerPaidAmount;
        setHandoverCashAmount(defaultCash);
        syncHandoverTotals(defaultCash, useHandoverUpi ? handoverUpiAmount : 0);
      }
    },
    [useHandoverUpi, handoverUpiAmount, customerPaidAmount, syncHandoverTotals]
  );

  const handleToggleHandoverUpi = useCallback(
    (checked: boolean) => {
      setUseHandoverUpi(checked);
      if (!checked) {
        setHandoverUpiAmount(0);
        syncHandoverTotals(useHandoverCash ? handoverCashAmount : 0, 0);
      } else {
        const defaultUpi = useHandoverCash
          ? Math.max(0, customerPaidAmount - handoverCashAmount)
          : customerPaidAmount;
        setHandoverUpiAmount(defaultUpi);
        syncHandoverTotals(useHandoverCash ? handoverCashAmount : 0, defaultUpi);
      }
    },
    [useHandoverCash, handoverCashAmount, customerPaidAmount, syncHandoverTotals]
  );

  const handleHandoverCashAmountChange = useCallback(
    (val: number) => {
      const sanitized = Math.max(0, val);
      setHandoverCashAmount(sanitized);
      syncHandoverTotals(sanitized, useHandoverUpi ? handoverUpiAmount : 0);
    },
    [useHandoverUpi, handoverUpiAmount, syncHandoverTotals]
  );

  const handleHandoverUpiAmountChange = useCallback(
    (val: number) => {
      const sanitized = Math.max(0, val);
      setHandoverUpiAmount(sanitized);
      syncHandoverTotals(useHandoverCash ? handoverCashAmount : 0, sanitized);
    },
    [useHandoverCash, handoverCashAmount, syncHandoverTotals]
  );

  const handleOfficeVerifiedCashChange = useCallback((val: number) => {
    setIsCustomOfficeVerifiedCash(true);
    setOfficeVerifiedCash(Math.max(0, val));
  }, []);

  const handleToggleFullCoverage = useCallback((val: boolean) => {
    setIsFullCoverage(val);
    if (val) {
      setIsCustomPaidAmount(false);
      setIsCustomCashHandedOver(false);
      setIsCustomOfficeVerifiedCash(false);
      setCustomerPaidAmount(0);
      setCashHandedOver(0);
      setOfficeVerifiedCash(0);
    }
  }, []);

  // Customer due & shortfall math
  const customerDueAmount = useMemo(() => {
    return Math.max(0, billingSummary.grandTotal - customerPaidAmount);
  }, [billingSummary.grandTotal, customerPaidAmount]);

  const shortfallData = useMemo(() => {
    return calculateShortfallDiscrepancies({
      paymentMode: customerPaymentMode,
      customerPaidAmount,
      cashHandedOver,
      officeVerifiedCash,
      isFullCoverage,
    });
  }, [customerPaymentMode, customerPaidAmount, cashHandedOver, officeVerifiedCash, isFullCoverage]);

  const handleSelectProduct = (val: string) => {
    setSelectedProductId(val);
    const prod = registeredProducts.find((p) => p.id === val);
    if (prod && isProductUnderWarranty(prod)) {
      setHasActiveAmcOrWarranty(true);
      setIsFullCoverage(true);
      setPartIsCovered(true);
      setLabourFee(0);
    }
  };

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

  const handleFinalClosure = async () => {
    if (!serviceRequest) return;
    if (customerDueAmount > 0 && !expectedClearanceDate) {
      toast.error("Please specify an expected clearance date for customer outstanding due.");
      return;
    }
    if (shortfallData.isCashMode && !isFullCoverage) {
      if (cashHandedOver > customerPaidAmount) {
        toast.error(
          `Total handover (₹${cashHandedOver.toLocaleString("en-IN")}) cannot exceed customer paid amount (₹${customerPaidAmount.toLocaleString("en-IN")}).`,
        );
        return;
      }
      if (officeVerifiedCash > cashHandedOver) {
        toast.error(
          `Office verified cash (₹${officeVerifiedCash.toLocaleString("en-IN")}) cannot exceed total handed over (₹${cashHandedOver.toLocaleString("en-IN")}).`,
        );
        return;
      }
    }
    // Note: Cash handover & shortfall remarks are finalized in Office Verification & Approval.

    setIsSubmitting(true);
    try {
      const targetSrId = serviceRequest.serviceRequestId || (serviceRequest as { id?: string }).id || "";
      if (completedPhotos.length > 0 && isMediaUuid(targetSrId)) {
        const uploadedCompleteIds: string[] = [];
        for (const photo of completedPhotos) {
          try {
            const uploaded = await uploadSingleMediaDocument("service_request_complete", photo, {
              category: "Completed Work Photo",
              entityId: targetSrId,
            });
            if (uploaded.mediaId) {
              uploadedCompleteIds.push(uploaded.mediaId);
            }
          } catch (photoErr: unknown) {
            console.warn("Completed work photo upload failed:", photoErr);
            toast.error(
              photoErr instanceof Error
                ? `Photo upload failed: ${photoErr.message}`
                : "Completed work photo upload failed",
            );
          }
        }
        if (uploadedCompleteIds.length > 0) {
          await attachMediaIdsSafe(
            "service_request_complete",
            targetSrId,
            uploadedCompleteIds,
            "completed work photos",
          );
        }
      }

      let uploadedBillScanUrl: string | null = isEditMode ? serviceRequest.billScanUrl || null : null;
      if (billFile) {
        try {
          const uploaded = await uploadSingleMediaDocument("service_bill_scan", billFile, {
            category: "Technician Bill Scan",
            entityId: serviceRequest.serviceRequestId,
          });
          uploadedBillScanUrl = uploaded.url;
          if (uploaded.mediaId && isMediaUuid(serviceRequest.serviceRequestId)) {
            await attachMediaIdsSafe(
              "service_bill_scan",
              serviceRequest.serviceRequestId,
              [uploaded.mediaId],
              "bill scan",
            );
          }
        } catch (uploadErr: unknown) {
          console.warn("Media upload failed, falling back to legacy /api/uploads:", uploadErr);
          if (billFilePreview) {
            const uploadRes = await apiClient
              .post<{ success: boolean; url: string }>("/api/uploads", {
                file: billFilePreview,
                filename: billFile.name || `manual-bill-${manualBillNo.trim()}.png`,
              })
              .catch(() => null);
            uploadedBillScanUrl = uploadRes?.url || billFilePreview;
          }
        }
      }

      const closurePayload: CompleteAndCloseServiceRequestPayload & {
        barcodeVerified?: boolean;
        verifiedSerialCode?: string | null;
      } = {
        workVerified,
        barcodeVerified,
        verifiedSerialCode: verifiedSerialCode.trim() || null,
        verificationRemarks: verificationRemarks.trim() || null,
        customerProductId: selectedProductId || serviceRequest.customerProductId || null,
        guestEquipmentName: isGuestCustomer ? guestEquipmentName.trim() || null : null,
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
        serviceCategory: selectedServiceCategory.trim() || serviceRequest.serviceCategory,
        additionalCharges: additionalCharges
          .map((c) => ({
            label: c.label.trim(),
            amount: Math.max(0, Number(c.amount) || 0),
          }))
          .filter((c) => c.label.length > 0),
        labourFee: Math.max(0, Number(labourFee) || 0),
        diagnosticFee: isFullCoverage ? 0 : diagnosticFee,
        conveyanceFee: isFullCoverage ? 0 : conveyanceFee,
        discountAmount: isFullCoverage ? 0 : discountAmount,
        billType,
        manualBillNumber: manualBillNo.trim() || null,
        billDate: manualBillDate || null,
        billScanUrl: uploadedBillScanUrl,
        customerPaidAmount: isFullCoverage ? 0 : customerPaidAmount,
        customerPaymentMode: isFullCoverage ? "Cash" : customerPaymentMode,
        paymentTransactionRef: isFullCoverage ? null : transactionRef.trim() || null,
        expectedClearanceDate: !isFullCoverage && customerDueAmount > 0 ? expectedClearanceDate : null,
        customerDueNotes: !isFullCoverage ? customerDueNotes.trim() || null : null,
        cashHandedOver: isEditMode && shortfallData.isCashMode ? (isFullCoverage ? 0 : cashHandedOver) : 0,
        handoverCashAmount:
          isEditMode && shortfallData.isCashMode && !isFullCoverage && useHandoverCash ? handoverCashAmount : 0,
        handoverUpiAmount:
          isEditMode && shortfallData.isCashMode && !isFullCoverage && useHandoverUpi ? handoverUpiAmount : 0,
        officeVerifiedCash: isEditMode && shortfallData.isCashMode ? (isFullCoverage ? 0 : officeVerifiedCash) : 0,
        shortfallReason: shortfallData.hasCashShortfall ? shortfallReason : null,
        settlementRemarks: shortfallData.hasCashShortfall ? settlementRemarks.trim() : null,
        verifiedBy: officeStaffName.trim() || "Office Admin",
        officeNotes:
          [
            isFullCoverage ? "100% Covered under AMC / Warranty (₹0 Customer Bill)" : "",
            shortfallData.isCashMode && !isFullCoverage && useHandoverUpi && handoverUpiAmount > 0
              ? `Technician Handover: Cash ₹${(useHandoverCash ? handoverCashAmount : 0).toLocaleString("en-IN")} + UPI ₹${handoverUpiAmount.toLocaleString("en-IN")}`
              : "",
            finalOfficeNotes.trim(),
          ]
            .filter(Boolean)
            .join(" • ") || null,
      };

      if (isEditMode) {
        await customerServiceRequestService.updateClosure(
          serviceRequest.serviceRequestId,
          closurePayload
        );
        toast.success(
          `Service ${serviceRequest.requestNumber} closure & payment updated successfully!`
        );
      } else {
        await customerServiceRequestService.completeAndClose(
          serviceRequest.serviceRequestId,
          closurePayload
        );
        toast.success(
          `Service ${serviceRequest.requestNumber} successfully closed and reconciled!`
        );
      }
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
      <DialogContent className="sm:max-w-4xl max-h-[88dvh] sm:max-h-[92dvh] flex flex-col p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-4 pb-3 sm:p-5 sm:pb-4 border-b bg-muted/20 shrink-0 pr-10 sm:pr-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                  {serviceRequest.requestNumber}
                </span>
                <StatusBadge tone="primary">{serviceRequest.serviceType}</StatusBadge>
                {(() => {
                  const remarkMatch = String(serviceRequest.complaintRemarks || "").match(
                    /Product Category:\s*([^\n\r|]+)/i
                  );
                  const productCat =
                    fetchedProductCategory ||
                    serviceRequest.productCategoryName ||
                    remarkMatch?.[1]?.trim() ||
                    "Uncategorized";
                  return (
                    <Badge
                      variant="outline"
                      className="text-xs font-semibold border-primary/40 bg-primary/5 text-primary"
                    >
                      {productCat}
                    </Badge>
                  );
                })()}
              </div>
              <DialogTitle className="text-base font-bold text-foreground mt-1">
                {isEditMode
                  ? "Edit Service Closure & Payment"
                  : "Service Completion & Office Closure"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Verify work, parts, billing and payment. Handover &amp; Next Service Date happen in Approval.
              </DialogDescription>
            </div>

            {/* Stepper Tabs */}
            <div className="flex items-center gap-1.5 bg-background border p-1 rounded-lg self-start sm:self-auto shadow-xs shrink-0">
              {[
                { step: 1, label: "Verification" },
                { step: 2, label: "Parts & Billing" },
                { step: 3, label: "Bill & Payment" },
              ].map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setCurrentStep(s.step as 1 | 2 | 3 | 4)}
                  className={`px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap shrink-0 transition-all flex items-center gap-1 cursor-pointer ${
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

        {/* Scrollable Wizard Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-5 sm:space-y-6 text-xs">
          {loadingEditData && (
            <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary">
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              <span>Loading saved invoice, spare parts, and payment details…</span>
            </div>
          )}
          {currentStep === 1 && (
            <ClosureStep1Verification
              serviceRequest={serviceRequest}
              isGuestCustomer={isGuestCustomer}
              workVerified={workVerified}
              setWorkVerified={setWorkVerified}
              verificationRemarks={verificationRemarks}
              setVerificationRemarks={setVerificationRemarks}
              registeredProducts={registeredProducts}
              loadingProducts={loadingProducts}
              selectedProductId={selectedProductId}
              onSelectProduct={handleSelectProduct}
              guestEquipmentName={guestEquipmentName}
              setGuestEquipmentName={setGuestEquipmentName}
              activeAmcContract={activeAmcContract}
              checkingCoverage={checkingCoverage}
              verifiedSerialCode={verifiedSerialCode}
              setVerifiedSerialCode={setVerifiedSerialCode}
              barcodeVerified={barcodeVerified}
              setBarcodeVerified={setBarcodeVerified}
              completedPhotoPreviews={completedPhotoPreviews}
              onAddCompletedPhotos={(files) => {
                if (!files || files.length === 0) return;
                const nextFiles = Array.from(files);
                setCompletedPhotos((prev) => [...prev, ...nextFiles]);
                setCompletedPhotoPreviews((prev) => [
                  ...prev,
                  ...nextFiles.map((f) => URL.createObjectURL(f)),
                ]);
              }}
              onRemoveCompletedPhoto={(index) => {
                setCompletedPhotos((prev) => prev.filter((_, i) => i !== index));
                setCompletedPhotoPreviews((prev) => prev.filter((_, i) => i !== index));
              }}
            />
          )}

          {currentStep === 2 && (
            <ClosureStep2PartsBilling
              serviceRequest={serviceRequest}
              isFullCoverage={isFullCoverage}
              setIsFullCoverage={handleToggleFullCoverage}
              taxMode={taxMode}
              setTaxMode={setTaxMode}
              usedParts={usedParts}
              selectedComboboxPart={selectedComboboxPart}
              setSelectedComboboxPart={setSelectedComboboxPart}
              partSource={partSource}
              setPartSource={setPartSource}
              partQuantity={partQuantity}
              setPartQuantity={setPartQuantity}
              partIsCovered={partIsCovered}
              setPartIsCovered={setPartIsCovered}
              currentPartTrunkStock={currentPartTrunkStock}
              currentPartStoreStock={currentPartStoreStock}
              loadingTrunk={loadingTrunk}
              onAddPart={handleAddPart}
              onRemovePart={handleRemovePart}
              hasActiveAmcOrWarranty={hasActiveAmcOrWarranty}
              serviceCategory={selectedServiceCategory || serviceRequest.serviceCategory}
              onServiceCategoryChange={(nextCat) => {
                setSelectedServiceCategory(nextCat);
                const matched = serviceCategories.find(
                  (c) => c.name.trim().toLowerCase() === nextCat.trim().toLowerCase()
                );
                if (matched && Number.isFinite(matched.price)) {
                  setLabourFee(Math.max(0, Number(matched.price) || 0));
                }
              }}
              serviceCategories={serviceCategories}
              additionalCharges={additionalCharges}
              onAddAdditionalCharge={() =>
                setAdditionalCharges((prev) => [...prev, { label: "", amount: 0 }])
              }
              onUpdateAdditionalCharge={(idx, patch) =>
                setAdditionalCharges((prev) =>
                  prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
                )
              }
              onRemoveAdditionalCharge={(idx) =>
                setAdditionalCharges((prev) => prev.filter((_, i) => i !== idx))
              }
              labourFee={labourFee}
              setLabourFee={setLabourFee}
              diagnosticFee={diagnosticFee}
              setDiagnosticFee={setDiagnosticFee}
              conveyanceFee={conveyanceFee}
              setConveyanceFee={setConveyanceFee}
              discountAmount={discountAmount}
              setDiscountAmount={setDiscountAmount}
              billingSummary={billingSummary}
            />
          )}

          {currentStep === 3 && (
            <ClosureStep3ManualBill
              billType={billType}
              setBillType={setBillType}
              manualBillNo={manualBillNo}
              setManualBillNo={setManualBillNo}
              manualBillDate={manualBillDate}
              setManualBillDate={setManualBillDate}
              billFile={billFile}
              billFilePreview={billFilePreview}
              onFileChange={handleFileChange}
              onRemoveFile={handleRemoveFile}
              isFullCoverage={isFullCoverage}
              billingSummary={billingSummary}
              customerPaidAmount={customerPaidAmount}
              onCustomerPaidChange={handleCustomerPaidChange}
              customerPaymentMode={customerPaymentMode}
              setCustomerPaymentMode={handleCustomerPaymentModeChange}
              transactionRef={transactionRef}
              setTransactionRef={setTransactionRef}
              customerDueAmount={customerDueAmount}
              expectedClearanceDate={expectedClearanceDate}
              setExpectedClearanceDate={setExpectedClearanceDate}
              customerDueNotes={customerDueNotes}
              setCustomerDueNotes={setCustomerDueNotes}
            />
          )}

          {currentStep === 4 && (
            <ClosureStep4Settlement
              isFullCoverage={isFullCoverage}
              isCashMode={shortfallData.isCashMode}
              customerPaidAmount={customerPaidAmount}
              cashHandedOver={cashHandedOver}
              setCashHandedOver={handleCashHandedOverChange}
              officeVerifiedCash={officeVerifiedCash}
              setOfficeVerifiedCash={handleOfficeVerifiedCashChange}
              customerPaymentMode={customerPaymentMode}
              useHandoverCash={useHandoverCash}
              onToggleHandoverCash={handleToggleHandoverCash}
              useHandoverUpi={useHandoverUpi}
              onToggleHandoverUpi={handleToggleHandoverUpi}
              handoverCashAmount={handoverCashAmount}
              setHandoverCashAmount={handleHandoverCashAmountChange}
              handoverUpiAmount={handoverUpiAmount}
              setHandoverUpiAmount={handleHandoverUpiAmountChange}
              technicianShortfall={shortfallData.technicianShortfall}
              officeShortfall={shortfallData.officeShortfall}
              officeDiscrepancy={shortfallData.officeDiscrepancy}
              hasCashShortfall={shortfallData.hasCashShortfall}
              shortfallReason={shortfallReason}
              setShortfallReason={setShortfallReason}
              settlementRemarks={settlementRemarks}
              setSettlementRemarks={setSettlementRemarks}
              officeStaffName={officeStaffName}
              setOfficeStaffName={setOfficeStaffName}
              finalOfficeNotes={finalOfficeNotes}
              setFinalOfficeNotes={setFinalOfficeNotes}
            />
          )}
        </div>

        {/* Sticky Footer */}
        <DialogFooter className="p-4 border-t bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3">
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
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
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

            {currentStep < 3 ? (
              <Button
                size="sm"
                onClick={handleNextStep}
                disabled={loadingEditData}
                className="text-xs font-bold cursor-pointer"
              >
                Next Step
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => void handleFinalClosure()}
                disabled={isSubmitting || loadingEditData}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    {isEditMode ? "Saving Changes…" : "Submitting…"}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                    {isEditMode ? "Save Closure Changes" : "Submit for Approval"}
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

