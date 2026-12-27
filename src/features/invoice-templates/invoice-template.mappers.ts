import { formatDisplayDate } from "../../lib/date-utils.ts";
import type { CompanyBranding } from "@/types/branding.types";
import type { PurchaseOrderDto, PurchaseOrderItemInput } from "@/types/purchase.types";
import type { SalesOrderDetailDto, SalesOrderItemInput } from "@/types/sales.types";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { UnifiedInvoice } from "@/types/invoice.types";
import type { QuotationDetailData } from "@/features/quotations/components/QuotationDetailPage";
import {
  detectInterStateSupply,
  extractGstinStateCode,
  parseGstRate,
  splitIntraStateTax,
} from "./invoice-tax.utils.ts";
import type { InvoiceTemplateData, InvoiceTemplateLineItem } from "./invoice-template.types";

function formatUnixOrDate(value: number | string | null | undefined, fallback = "—"): string {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "number") {
    return formatDisplayDate(value > 1e11 ? value : value * 1000);
  }
  return formatDisplayDate(value);
}

function getPlaceOfSupply(branding: CompanyBranding): string {
  const state = branding.stateName || "Telangana";
  return branding.stateCode ? `${state} (${branding.stateCode})` : state;
}

export function mapSalesOrderToTemplateData(
  order: SalesOrderDetailDto,
  branding: CompanyBranding
): InvoiceTemplateData {
  const defaultGst = parseGstRate(branding.defaultGstRate, 18);
  const rawItems: SalesOrderItemInput[] =
    order.items && order.items.length > 0
      ? order.items
      : [
          {
            itemType: "product",
            itemName: "Product / Service Charges",
            quantity: 1,
            unitPrice: order.taxableAmount || Math.round((order.grandTotal || 0) / 1.18),
            unitMrp: order.grossAmount || order.grandTotal || 0,
            discountAmount: order.discountAmount || 0,
            gstRate:
              order.taxableAmount > 0 && order.taxAmount > 0
                ? Math.round((order.taxAmount / order.taxableAmount) * 100)
                : defaultGst,
            taxableAmount: order.taxableAmount || Math.round((order.grandTotal || 0) / 1.18),
            taxAmount: order.taxAmount || 0,
            lineTotal: order.grandTotal || 0,
            hsn: "",
          },
        ];

  const items: InvoiceTemplateLineItem[] = rawItems.map((it, idx) => ({
    id: it.id || `so-item-${idx}`,
    name: it.itemName || "Item",
    hsn: it.hsn || "",
    itemType: it.itemType,
    quantity: Math.max(1, Number(it.quantity || 1)),
    unitPrice: Number(it.unitMrp || it.unitPrice || 0),
    discountAmount: Number(it.discountAmount || 0),
    gstRate: Number(it.gstRate ?? 0),
    taxableAmount: Number(it.taxableAmount || 0),
    taxAmount: Number(it.taxAmount || 0),
    lineTotal: Number(it.lineTotal || 0),
  }));

  const discountTotal =
    order.discountAmount ||
    rawItems.reduce((acc, it) => acc + Number(it.discountAmount || 0) * Number(it.quantity || 1), 0);
  const taxableAmount =
    order.taxableAmount || items.reduce((acc, it) => acc + it.taxableAmount, 0);
  const taxTotal =
    order.taxAmount ?? (order.cgstAmount || 0) + (order.sgstAmount || 0) + (order.igstAmount || 0);
  const explicitInterState =
    (order.igstAmount || 0) > 0 && (order.cgstAmount || 0) === 0 && (order.sgstAmount || 0) === 0;
  const isInterState =
    explicitInterState ||
    detectInterStateSupply(branding, { gstin: order.customerGstin }, explicitInterState ? true : undefined);
  const intraSplit = splitIntraStateTax(taxTotal);
  const cgstAmount = isInterState ? 0 : (order.cgstAmount ?? intraSplit.cgstAmount);
  const sgstAmount = isInterState ? 0 : (order.sgstAmount ?? intraSplit.sgstAmount);
  const igstAmount = isInterState ? (order.igstAmount ?? taxTotal) : (order.igstAmount ?? 0);

  const rawDueDate = (order as SalesOrderDetailDto & { dueDate?: string | number | null }).dueDate;
  const dueDate = rawDueDate ? formatUnixOrDate(rawDueDate, "") || undefined : undefined;

  return {
    kind: "sales",
    documentTitle: "TAX INVOICE",
    documentNumber: order.code || order.id,
    issueDate: formatUnixOrDate(order.orderDate, formatDisplayDate(new Date())),
    dueDate,
    status: order.status,
    placeOfSupply: getPlaceOfSupply(branding),
    isInterState,
    partyLabel: "Billed To (Customer)",
    party: {
      name: order.customerName || "Walk-in Customer",
      address: order.customerAddress || undefined,
      phone: order.customerPhone || undefined,
      email: order.customerEmail || undefined,
      gstin: order.customerGstin || undefined,
      stateCode: extractGstinStateCode(order.customerGstin),
    },
    items,
    subtotal: order.grossAmount || taxableAmount + discountTotal,
    discountTotal,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxTotal,
    otherCharges: order.otherCharges,
    roundOff: order.roundOff,
    grandTotal: Number(order.grandTotal || 0),
    paidAmount: Number(order.amountPaid || 0),
    balanceDue: Number(order.balanceDue || 0),
    notes: order.notes || undefined,
  };
}

export function mapPurchaseOrderToTemplateData(
  po: PurchaseOrderDto,
  branding: CompanyBranding
): InvoiceTemplateData {
  const defaultGst = parseGstRate(branding.defaultGstRate, 18);
  const rawItems: PurchaseOrderItemInput[] =
    po.items && po.items.length > 0
      ? po.items
      : [
          {
            itemType: "product",
            itemName: "Procured Items & Material Consignment",
            quantity: 1,
            unitCost: po.subtotal || Math.round((po.grandTotal || 0) / 1.18),
            gstRate:
              po.subtotal > 0 && po.taxAmount > 0
                ? Math.round((po.taxAmount / po.subtotal) * 100)
                : defaultGst,
            taxableAmount: po.subtotal || Math.round((po.grandTotal || 0) / 1.18),
            taxAmount: po.taxAmount || 0,
            lineTotal: po.grandTotal || 0,
          },
        ];

  const items: InvoiceTemplateLineItem[] = rawItems.map((it, idx) => {
    const qty = Math.max(1, Number(it.quantity ?? it.qty ?? 1));
    const unitPrice = Number(it.unitCost ?? it.cost ?? 0);
    const taxable = Number(it.taxableAmount ?? it.subtotal ?? unitPrice * qty);
    const taxAmt = Number(it.taxAmount ?? 0);
    return {
      id: it.itemId || `po-item-${idx}`,
      name: it.itemName || it.name || it.productName || "Item",
      hsn: it.hsn || "",
      itemType: it.itemType,
      quantity: qty,
      unitPrice,
      discountAmount: Number(it.discountAmount || 0),
      gstRate: Number(it.gstRate ?? it.tax ?? 0),
      taxableAmount: taxable,
      taxAmount: taxAmt,
      lineTotal: Number(it.lineTotal ?? it.total ?? taxable + taxAmt),
    };
  });

  const taxableAmount = po.subtotal || items.reduce((s, i) => s + i.taxableAmount, 0);
  const taxTotal = Number(po.taxAmount ?? po.gstAmt ?? 0);
  const discountTotal = Number(po.discountAmt || 0);
  const totalPaid = po.totalPaid ?? po.amountPaid ?? 0;
  const balanceDue = po.balanceDue ?? po.duePayment ?? Math.max(0, (po.grandTotal || 0) - totalPaid);
  const explicitInterState =
    (po.igstAmount || 0) > 0 && (po.cgstAmount || 0) === 0 && (po.sgstAmount || 0) === 0;
  const isInterState =
    explicitInterState ||
    detectInterStateSupply(
      branding,
      {
        gstin: po.supplierGstin,
        stateCode: po.supplierStateCode,
        stateName: po.supplierStateName,
      },
      explicitInterState ? true : undefined
    );
  const intraSplit = splitIntraStateTax(taxTotal);
  const hasExplicitTaxSplit =
    (po.cgstAmount || 0) > 0 || (po.sgstAmount || 0) > 0 || (po.igstAmount || 0) > 0;
  const cgstAmount = isInterState
    ? 0
    : hasExplicitTaxSplit
      ? (po.cgstAmount ?? 0)
      : intraSplit.cgstAmount;
  const sgstAmount = isInterState
    ? 0
    : hasExplicitTaxSplit
      ? (po.sgstAmount ?? 0)
      : intraSplit.sgstAmount;
  const igstAmount = isInterState
    ? hasExplicitTaxSplit
      ? (po.igstAmount ?? taxTotal)
      : taxTotal
    : (po.igstAmount ?? 0);

  return {
    kind: "purchase",
    documentTitle: "PURCHASE INVOICE",
    documentNumber: po.orderNo || po.code || po.id,
    issueDate: formatUnixOrDate(po.orderDate || po.poDate),
    dueDate: po.expectedDeliveryDate ? formatUnixOrDate(po.expectedDeliveryDate) : undefined,
    status: po.paymentStatus || po.deliveryStatus,
    placeOfSupply: getPlaceOfSupply(branding),
    isInterState,
    partyLabel: "Supplier / Vendor",
    party: {
      name: po.supplierName || "Supplier",
      address: po.supplierAddress || undefined,
      phone: po.supplierPhone || undefined,
      email: po.supplierEmail || undefined,
      gstin: po.supplierGstin || undefined,
      stateName: po.supplierStateName || undefined,
      stateCode: extractGstinStateCode(po.supplierGstin, po.supplierStateCode),
    },
    items,
    subtotal: taxableAmount + discountTotal,
    discountTotal,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxTotal,
    otherCharges: po.otherCharges,
    grandTotal: Number(po.grandTotal || 0),
    paidAmount: totalPaid,
    balanceDue,
    notes: po.notes || undefined,
  };
}

export interface QuotationMapperInput {
  quote: QuotationDetailData;
  subtotal: number;
  totalGst: number;
  isInterState: boolean;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
}

export function mapQuotationToTemplateData(
  input: QuotationMapperInput,
  branding: CompanyBranding
): InvoiceTemplateData {
  const { quote, subtotal, totalGst, isInterState, cgstAmount, sgstAmount, igstAmount, grandTotal } =
    input;
  const rawItems = quote.itemsList || [];
  const items: InvoiceTemplateLineItem[] = rawItems.map((it, idx) => {
    const qty = Math.max(1, Number(it.qty || 1));
    const unitPrice = Number(it.mrp || it.rate || 0);
    const disc = Number(it.discountAmount || 0);
    const taxable = Number(it.taxableAmount ?? Math.max(0, unitPrice * qty - disc));
    const taxAmt = Number(it.taxAmount || 0);
    return {
      id: it.id || `qt-item-${idx}`,
      name: it.name || "Quoted Item",
      hsn: it.hsn || "",
      quantity: qty,
      unitPrice,
      discountAmount: disc,
      gstRate: Number(it.gstRate || 0),
      taxableAmount: taxable,
      taxAmount: taxAmt,
      lineTotal: Number(it.total || taxable + taxAmt),
    };
  });

  const discountTotal = Number(quote.discountAmount || quote.itemDiscountAmount || 0);

  return {
    kind: "quotation",
    documentTitle: "QUOTATION",
    documentNumber: quote.quotationNumber || quote.code || quote.id,
    issueDate: quote.date ? formatUnixOrDate(quote.date) : formatDisplayDate(new Date()),
    validUntil: quote.validUntil ? formatUnixOrDate(quote.validUntil) : undefined,
    status: quote.status,
    placeOfSupply: getPlaceOfSupply(branding),
    isInterState,
    partyLabel: "Quotation Prepared For",
    party: {
      name: quote.customer || "Customer",
      address: quote.address || undefined,
      phone: quote.customerPhone || quote.phone || undefined,
      email: quote.email || undefined,
    },
    items,
    subtotal: Number(quote.grossAmount || quote.grossMrp || subtotal + discountTotal),
    discountTotal,
    taxableAmount: Number(quote.netTaxableAmount || subtotal),
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxTotal: totalGst,
    grandTotal,
    notes: quote.notes || undefined,
  };
}

export interface ServiceReplacedSpare {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  discountAmount?: number;
  gstRate?: number;
  lineTotal?: number;
  hsn?: string;
}

export interface ParsedServiceBillingBreakdown {
  serviceCharges: number;
  labourCharges: number;
  sparePartsCost: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  balanceDue: number;
  isWarrantyNonBillable: boolean;
}

export function extractServiceBillingBreakdown(
  req: CustomerServiceRequest,
  invoice?: UnifiedInvoice | null,
  spareParts: ServiceReplacedSpare[] = [],
  defaultGstRate = 18
): ParsedServiceBillingBreakdown {
  const sparesFromList = spareParts.reduce(
    (sum, sp) => sum + Math.max(0, Number(sp.lineTotal ?? sp.unitPrice * sp.quantity)),
    0
  );
  const grandTotal = Number(invoice?.grandTotal ?? req.totalCharges ?? 0);
  const paidAmount = Number(invoice?.amountPaid ?? req.customerPaidAmount ?? 0);
  const balanceDue = Math.max(
    0,
    Number(invoice?.balanceDue ?? req.customerBalanceDue ?? Math.max(0, grandTotal - paidAmount))
  );
  const discountAmount = Number(invoice?.discountAmount ?? 0);
  const isWarrantyNonBillable =
    (req.serviceType === "Warranty" || req.serviceType === "AMC") && grandTotal <= 0;

  const hasExplicitInvoiceTax = invoice?.taxAmount !== undefined && invoice?.taxAmount !== null;
  let taxAmount = Number(invoice?.taxAmount ?? 0);
  const subtotalFromInvoice = Number(invoice?.subtotal ?? 0);

  if (!hasExplicitInvoiceTax && !isWarrantyNonBillable && grandTotal > 0 && defaultGstRate > 0) {
    const taxable = Math.round((grandTotal * 100) / (100 + defaultGstRate));
    taxAmount = Math.max(0, grandTotal - taxable);
  }

  const netBeforeTax = subtotalFromInvoice > 0 ? subtotalFromInvoice : Math.max(0, grandTotal - taxAmount);
  const sparePartsCost = sparesFromList > 0 ? sparesFromList : 0;
  const remainingService = Math.max(0, netBeforeTax - sparePartsCost);

  // Split service vs labour cleanly when itemized rows aren't separately stored
  const serviceCharges = remainingService;
  const labourCharges = 0;

  return {
    serviceCharges,
    labourCharges,
    sparePartsCost,
    discountAmount,
    taxAmount,
    grandTotal,
    paidAmount,
    balanceDue,
    isWarrantyNonBillable,
  };
}

function isInternalClosureAuditNote(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return (
    /^service verified and closed by/i.test(trimmed) ||
    /^verified\s*&\s*closed by/i.test(trimmed) ||
    /\bCash Handover:/i.test(trimmed) ||
    /\bCustomer Outstanding Due:/i.test(trimmed) ||
    /\bBill #/i.test(trimmed)
  );
}

function cleanInvoiceServiceNote(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  if (isInternalClosureAuditNote(raw)) return undefined;
  const cleaned = raw
    .split("•")
    .map((part) => part.trim())
    .filter((part) => part && !/^verified by:/i.test(part))
    .join(" • ")
    .trim();
  return cleaned || undefined;
}

export function mapServiceRequestToTemplateData(
  req: CustomerServiceRequest,
  branding: CompanyBranding,
  invoice?: UnifiedInvoice | null,
  spareParts: ServiceReplacedSpare[] = [],
  options?: { isInterState?: boolean }
): InvoiceTemplateData {
  const gstRate = parseGstRate(branding.defaultGstRate, 18);
  const breakdown = extractServiceBillingBreakdown(req, invoice, spareParts, gstRate);

  const items: InvoiceTemplateLineItem[] = [];

  for (const sp of spareParts) {
    const qty = Math.max(1, Number(sp.quantity || 1));
    const unitPrice = Number(sp.unitPrice || 0);
    const spGst = sp.gstRate !== undefined && sp.gstRate !== null ? Number(sp.gstRate) : gstRate;
    const disc = Number(sp.discountAmount || 0);
    const taxable = Math.max(0, unitPrice * qty - disc);
    const taxAmt = Math.round(taxable * spGst) / 100;
    items.push({
      id: sp.id,
      name: sp.name,
      description: undefined,
      hsn: sp.hsn || "8421",
      itemType: "spare_part",
      quantity: qty,
      unit: "Nos",
      unitPrice,
      discountAmount: disc,
      gstRate: spGst,
      taxableAmount: taxable,
      taxAmount: taxAmt,
      lineTotal: Number(sp.lineTotal ?? taxable + taxAmt),
    });
  }

  if (breakdown.serviceCharges > 0 || items.length === 0) {
    const taxable = breakdown.serviceCharges;
    const spareTaxTotal = items.reduce((s, i) => s + i.taxAmount, 0);
    const taxAmt = Math.max(0, Math.round((breakdown.taxAmount - spareTaxTotal) * 100) / 100);
    const laborTitle = req.serviceCategory
      ? `${req.serviceCategory} — Service & Labor Charges`
      : "Service & Labor Charges";
    const laborDesc = breakdown.isWarrantyNonBillable
      ? `Covered under ${req.serviceType || "Warranty"}`
      : "Field service & labor";
    items.push({
      id: `srv-charge-${req.serviceRequestId}`,
      name: laborTitle,
      description: laborDesc,
      hsn: "9987",
      itemType: "service",
      quantity: 1,
      unit: "Job",
      unitPrice: taxable,
      discountAmount: breakdown.discountAmount,
      gstRate: taxable > 0 && taxAmt > 0 ? gstRate : breakdown.taxAmount === 0 ? 0 : gstRate,
      taxableAmount: taxable,
      taxAmount: taxAmt,
      lineTotal: taxable + taxAmt,
    });
  }

  const taxableAmount = items.reduce((s, i) => s + i.taxableAmount, 0);
  const hasExplicitZeroTax = invoice?.taxAmount === 0 || breakdown.isWarrantyNonBillable;
  const taxTotal = hasExplicitZeroTax
    ? breakdown.taxAmount
    : breakdown.taxAmount > 0
      ? breakdown.taxAmount
      : items.reduce((s, i) => s + i.taxAmount, 0);
  const isInterState = Boolean(options?.isInterState);
  const { cgstAmount, sgstAmount } = isInterState
    ? { cgstAmount: 0, sgstAmount: 0 }
    : splitIntraStateTax(taxTotal);
  const igstAmount = isInterState ? taxTotal : 0;

  const paymentStatus = breakdown.isWarrantyNonBillable
    ? `Covered (${req.serviceType})`
    : invoice?.status ||
      (breakdown.grandTotal === 0
        ? "Paid"
        : breakdown.balanceDue <= 0
          ? "Paid"
          : breakdown.paidAmount > 0
            ? "Partially Paid"
            : "Pending");

  return {
    kind: "service_maintenance",
    documentTitle: "SERVICE & MAINTENANCE INVOICE",
    documentNumber: invoice?.invoiceNumber || req.manualBillNumber || req.requestNumber,
    issueDate: invoice?.invoiceDate
      ? formatUnixOrDate(invoice.invoiceDate)
      : req.billDate
        ? formatUnixOrDate(req.billDate)
        : formatUnixOrDate(req.completedDate || req.scheduledDate, formatDisplayDate(new Date())),
    dueDate: invoice?.dueDate ? formatUnixOrDate(invoice.dueDate) : undefined,
    status: paymentStatus,
    placeOfSupply: getPlaceOfSupply(branding),
    isInterState,
    paymentMethod: req.paymentMode || undefined,
    partyLabel: "Service Billed To",
    party: {
      name: invoice?.customerName || req.customerName || "Customer",
      address: invoice?.customerAddress || req.serviceLocation || undefined,
      phone: invoice?.customerPhone || req.customerPhone || undefined,
    },
    serviceContext: {
      ticketNumber: req.requestNumber,
      assetName: req.productName || req.serviceCategory,
      assetCategory: req.productCategoryName || undefined,
      serialNumber: req.serialNumber || undefined,
      technicianName: req.technicianName || undefined,
      warrantyStatus: req.serviceType,
      serviceDate: formatUnixOrDate(req.scheduledDate),
      completionDate: req.completedDate ? formatUnixOrDate(req.completedDate) : undefined,
      visitType: req.serviceCategory,
    },
    items,
    subtotal: taxableAmount + breakdown.discountAmount,
    discountTotal: breakdown.discountAmount,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxTotal,
    grandTotal: breakdown.grandTotal,
    paidAmount: breakdown.paidAmount,
    balanceDue: breakdown.balanceDue,
    notes: cleanInvoiceServiceNote(req.completionNotes) || cleanInvoiceServiceNote(invoice?.notes),
  };
}
