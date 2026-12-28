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

export interface ClosureAdditionalChargeItem {
  label: string;
  amount: number;
}

export interface ClosureCalculationInput {
  usedParts: ClosureUsedPartItem[];
  additionalCharges?: ClosureAdditionalChargeItem[];
  labourFee: number;
  diagnosticFee: number;
  conveyanceFee: number;
  discountAmount: number;
  isFullCoverage: boolean;
  taxMode: "included" | "excluded";
}

export interface ClosureCalculationOutput {
  partsGrossSubtotal: number;
  additionalChargesTotal: number;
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
    additionalCharges = [],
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

  const additionalChargesTotal = additionalCharges.reduce(
    (sum, c) => sum + Math.max(0, Number(c.amount) || 0),
    0
  );

  const serviceGrossSubtotal =
    Math.max(0, labourFee) +
    Math.max(0, diagnosticFee) +
    Math.max(0, conveyanceFee) +
    additionalChargesTotal;

  if (isFullCoverage) {
    const grossTotal = partsGrossSubtotal + serviceGrossSubtotal;
    const waiverTax =
      taxMode === "excluded"
        ? Math.round(grossTotal * 0.18 * 100) / 100
        : 0;

    return {
      partsGrossSubtotal,
      additionalChargesTotal,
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

  let taxAmount = 0;
  for (const p of usedParts) {
    if (p.isCovered) continue;
    const rate = Math.max(0, Number(p.taxRate ?? 0));
    if (rate <= 0) continue;
    const lineGross = Math.max(0, p.installedQty * p.unitPrice);
    taxAmount +=
      taxMode === "included"
        ? lineGross - lineGross / (1 + rate / 100)
        : lineGross * (rate / 100);
  }
  taxAmount = Math.round(taxAmount * 100) / 100;

  const grandTotal =
    taxMode === "excluded"
      ? Math.round(netTaxable + taxAmount)
      : Math.round(netTaxable);

  return {
    partsGrossSubtotal,
    additionalChargesTotal,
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

export interface HandoverPaymentLike {
  amount?: number | string | null;
  paymentMode?: string | null;
  paymentSource?: string | null;
  notes?: string | null;
}

export interface ParsedHandoverChannels {
  useHandoverCash: boolean;
  useHandoverUpi: boolean;
  handoverCashAmount: number;
  handoverUpiAmount: number;
}

const HANDOVER_SPLIT_REGEX =
  /Handover Split:\s*Cash=([0-9]+(?:\.[0-9]+)?)\|UPI=([0-9]+(?:\.[0-9]+)?)/i;

/**
 * Extracts persisted Cash + UPI handover split from service_closure invoice payments
 * so edit mode preserves the original split instead of resetting to 100% Cash.
 */
export function parseHandoverSplitFromPayments(
  payments: HandoverPaymentLike[] | undefined | null,
  fallbackTotal: number
): ParsedHandoverChannels | null {
  if (!payments || payments.length === 0) return null;
  const target =
    payments.find((p) => p.paymentSource === "service_closure") ?? payments[0];
  if (!target) return null;

  const notes = target.notes || "";
  const match = notes.match(HANDOVER_SPLIT_REGEX);
  if (match) {
    const cash = Math.max(0, Number(match[1]));
    const upi = Math.max(0, Number(match[2]));
    if (Number.isFinite(cash) && Number.isFinite(upi) && (cash > 0 || upi > 0)) {
      return {
        useHandoverCash: cash > 0,
        useHandoverUpi: upi > 0,
        handoverCashAmount: cash,
        handoverUpiAmount: upi,
      };
    }
  }

  const mode = (target.paymentMode || "").trim().toLowerCase();
  if (mode === "upi") {
    const amt = Math.max(0, Number(target.amount ?? fallbackTotal) || 0);
    return {
      useHandoverCash: false,
      useHandoverUpi: true,
      handoverCashAmount: 0,
      handoverUpiAmount: amt,
    };
  }

  return null;
}

export interface SyncNonCustomHandoverInput {
  nextTotal: number;
  useHandoverCash: boolean;
  useHandoverUpi: boolean;
  handoverUpiAmount: number;
}

/**
 * Keeps handoverCashAmount + handoverUpiAmount synchronized with nextTotal
 * when cashHandedOver is auto-derived from customerPaidAmount/grandTotal.
 */
export function syncNonCustomHandoverChannels(
  input: SyncNonCustomHandoverInput
): { handoverCashAmount: number; handoverUpiAmount: number } {
  const safeTotal = Math.max(0, input.nextTotal);
  if (!input.useHandoverCash && input.useHandoverUpi) {
    return { handoverCashAmount: 0, handoverUpiAmount: safeTotal };
  }
  if (input.useHandoverCash && input.useHandoverUpi) {
    const clampedUpi = Math.min(safeTotal, Math.max(0, input.handoverUpiAmount));
    return {
      handoverCashAmount: Math.max(0, safeTotal - clampedUpi),
      handoverUpiAmount: clampedUpi,
    };
  }
  return { handoverCashAmount: safeTotal, handoverUpiAmount: 0 };
}
