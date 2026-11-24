import type { CustomerProduct } from "@/types/customer-product.types";

export interface ClosureUsedPartItem {
  id: string;
  partId: string;
  name: string;
  sku: string;
  source: "trunk" | "store";
  availableStock: number;
  installedQty: number;
  unitPrice: number;
  isCovered: boolean;
  taxRate?: number;
}

export interface ClosureCalculationInput {
  usedParts: ClosureUsedPartItem[];
  labourFee: number;
  diagnosticFee: number;
  conveyanceFee: number;
  discountAmount: number;
  isFullCoverage: boolean;
  taxMode: "included" | "excluded";
}

export interface ClosureCalculationOutput {
  partsGrossSubtotal: number;
  serviceGrossSubtotal: number;
  partsSubtotal: number;
  serviceSubtotal: number;
  discountAmount: number;
  netTaxable: number;
  taxAmount: number;
  grandTotal: number;
  coverageWaiverAmount: number;
}

/**
 * Calculates billing totals, taxes (GST included vs excluded), and coverage waivers
 * for service request completion & office closure.
 */
export function calculateClosureTotals(
  input: ClosureCalculationInput
): ClosureCalculationOutput {
  const {
    usedParts,
    labourFee,
    diagnosticFee,
    conveyanceFee,
    discountAmount,
    isFullCoverage,
    taxMode,
  } = input;

  const partsGrossSubtotal = usedParts.reduce(
    (sum, p) => sum + p.installedQty * p.unitPrice,
    0
  );

  const serviceGrossSubtotal =
    Math.max(0, labourFee) + Math.max(0, diagnosticFee) + Math.max(0, conveyanceFee);

  if (isFullCoverage) {
    const grossTotal = partsGrossSubtotal + serviceGrossSubtotal;
    const waiverTax =
      taxMode === "excluded"
        ? Math.round(grossTotal * 0.18 * 100) / 100
        : 0;

    return {
      partsGrossSubtotal,
      serviceGrossSubtotal,
      partsSubtotal: 0,
      serviceSubtotal: 0,
      discountAmount: 0,
      netTaxable: 0,
      taxAmount: 0,
      grandTotal: 0,
      coverageWaiverAmount: Math.round((grossTotal + waiverTax) * 100) / 100,
    };
  }

  const partsSubtotal = usedParts.reduce(
    (sum, p) => sum + (p.isCovered ? 0 : p.installedQty * p.unitPrice),
    0
  );
  const serviceSubtotal = serviceGrossSubtotal;
  const grossTotal = partsSubtotal + serviceSubtotal;
  const safeDiscount = Math.max(0, discountAmount);
  const netTaxable = Math.max(0, grossTotal - safeDiscount);

  const taxAmount =
    taxMode === "included"
      ? Math.round((netTaxable - netTaxable / 1.18) * 100) / 100
      : Math.round(netTaxable * 0.18 * 100) / 100;

  const grandTotal =
    taxMode === "included"
      ? Math.round(netTaxable)
      : Math.round(netTaxable + taxAmount);

  return {
    partsGrossSubtotal,
    serviceGrossSubtotal,
    partsSubtotal,
    serviceSubtotal,
    discountAmount: safeDiscount,
    netTaxable,
    taxAmount,
    grandTotal,
    coverageWaiverAmount: 0,
  };
}

export interface CashShortfallParams {
  paymentMode: string;
  customerPaidAmount: number;
  cashHandedOver: number;
  officeVerifiedCash: number;
  isFullCoverage: boolean;
}

export interface CashShortfallResult {
  isCashMode: boolean;
  technicianCashExpected: number;
  technicianShortfall: number;
  officeShortfall: number;
  officeDiscrepancy: number;
  hasCashShortfall: boolean;
}

/**
 * Calculates dual cash reconciliation values:
 * 1. Technician Shortfall: customerPaidAmount - cashHandedOver
 * 2. Office Counting Discrepancy: cashHandedOver - officeVerifiedCash
 */
export function calculateShortfallDiscrepancies(
  params: CashShortfallParams
): CashShortfallResult {
  const {
    paymentMode,
    customerPaidAmount,
    cashHandedOver,
    officeVerifiedCash,
    isFullCoverage,
  } = params;

  const isCashMode = paymentMode === "Cash";
  const technicianCashExpected = isCashMode ? Math.max(0, customerPaidAmount) : 0;
  const safeHandedOver = Math.max(0, cashHandedOver);
  const safeVerified = Math.max(0, officeVerifiedCash);

  const technicianShortfall = isCashMode
    ? Math.max(0, technicianCashExpected - safeHandedOver)
    : 0;

  const officeShortfall = isCashMode
    ? Math.max(0, technicianCashExpected - safeVerified)
    : 0;

  const officeDiscrepancy = isCashMode
    ? Math.max(0, safeHandedOver - safeVerified)
    : 0;

  const hasCashShortfall =
    isCashMode &&
    !isFullCoverage &&
    (technicianShortfall > 0 || officeShortfall > 0 || officeDiscrepancy > 0);

  return {
    isCashMode,
    technicianCashExpected,
    technicianShortfall,
    officeShortfall,
    officeDiscrepancy,
    hasCashShortfall,
  };
}

export interface WarrantyCheckableProduct {
  id?: string;
  customerId?: string;
  productName?: string;
  warrantyStatus?: string | null;
  warrantyEndDate?: string | null;
}

/**
 * Checks whether a customer product is currently under active manufacturer or seller warranty.
 */
export function isProductUnderWarranty(
  prod?: CustomerProduct | WarrantyCheckableProduct | null
): boolean {
  if (!prod) return false;
  if (prod.warrantyStatus === "Active") return true;
  if (prod.warrantyEndDate) {
    const end = new Date(prod.warrantyEndDate).getTime();
    if (!isNaN(end) && end >= Date.now()) return true;
  }
  return false;
}

/**
 * Detects whether the equipment has active coverage from AMC contract, warranty status, or service type.
 */
export function isEquipmentUnderCoverage(
  serviceType?: string,
  hasActiveContract?: boolean,
  product?: CustomerProduct | WarrantyCheckableProduct | null
): boolean {
  const isAmcOrWarrantyType = serviceType === "AMC" || serviceType === "Warranty";
  const underWarranty = isProductUnderWarranty(product);
  return Boolean(isAmcOrWarrantyType || hasActiveContract || underWarranty);
}
