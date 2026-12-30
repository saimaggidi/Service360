import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_INVOICE_TEMPLATE_NAME,
  INVOICE_TEMPLATES,
  getSampleTemplateData,
  getTemplatesForKind,
  isValidInvoiceTemplateName,
  resolveInvoiceTemplateName,
  resolveTemplateForKind,
} from "./invoice-template.registry.ts";
import {
  detectInterStateSupply,
  parseGstRate,
  sanitizeRenderUrl,
  splitIntraStateTax,
} from "./invoice-tax.utils.ts";
import {
  extractServiceBillingBreakdown,
  hasGstTax,
  mapPurchaseOrderToTemplateData,
  mapQuotationToTemplateData,
  mapSalesOrderToTemplateData,
  mapServiceRequestToTemplateData,
  resolveInvoiceTitle,
} from "./invoice-template.mappers.ts";
import { buildStandaloneA4Html, escapeHtml } from "./invoice-html.utils.ts";
import type { CompanyBranding } from "../../types/branding.types.ts";
import type { SalesOrderDetailDto } from "../../types/sales.types.ts";
import type { PurchaseOrderDto } from "../../types/purchase.types.ts";
import type { CustomerServiceRequest } from "../../types/customer-service-request.types.ts";
import type { UnifiedInvoice } from "../../types/invoice.types.ts";

const MOCK_BRANDING: CompanyBranding = {
  showLogoOnInvoice: true,
  logoHeight: 44,
  companyName: "Test Corp",
  companyEmail: "billing@testcorp.in",
  companyPhone: "+91 99999 00000",
  addressLine1: "Plot 1",
  addressLine2: "Hyderabad",
  gstin: "36ABCDE1234F1Z5",
  invoicePrefix: "TC-",
  defaultGstRate: "18",
  stateName: "Telangana",
  stateCode: "36",
  showBankDetailsOnInvoice: true,
  paymentDisplayMode: "both",
  upiQrSourceType: "auto_generated",
  signatoryName: "Test Signatory",
  signatoryDesignation: "Director",
  showSignatureOnInvoice: true,
  showStampOnInvoice: true,
  signatureAlignment: "right",
};

describe("invoice-template.registry", () => {
  it("exposes 4 Sales (3 A4 + POS), 3 Quotation, 3 Purchase, and 3 Service & Maintenance templates", () => {
    assert.equal(INVOICE_TEMPLATES.length, 7);
    assert.deepEqual(
      getTemplatesForKind("sales").map((t) => t.id),
      ["professional-corporate", "modern-minimal", "gst-tax-invoice", "pos-thermal-receipt"]
    );
    assert.deepEqual(
      getTemplatesForKind("quotation").map((t) => t.id),
      ["professional-corporate", "modern-minimal", "gst-tax-invoice"]
    );
    assert.deepEqual(
      getTemplatesForKind("purchase").map((t) => t.id),
      ["professional-corporate", "modern-minimal", "gst-tax-invoice"]
    );
    assert.deepEqual(
      getTemplatesForKind("service_maintenance").map((t) => t.id),
      ["service-classic", "service-modern", "service-technical"]
    );
    assert.equal(isValidInvoiceTemplateName("pos-thermal-receipt"), true);
    assert.equal(isValidInvoiceTemplateName("service-technical"), true);
    assert.equal(isValidInvoiceTemplateName("unknown-template"), false);
    assert.equal(resolveInvoiceTemplateName(undefined), DEFAULT_INVOICE_TEMPLATE_NAME);
    assert.equal(resolveInvoiceTemplateName("service-maintenance"), "service-classic");
    assert.equal(resolveInvoiceTemplateName("modern-minimal"), "modern-minimal");
  });

  it("generates dynamic sample data for sales, purchase, quotation, and service_maintenance", () => {
    const sales = getSampleTemplateData("sales", MOCK_BRANDING);
    assert.equal(sales.documentNumber, "TC-2026-0891");
    assert.equal(sales.placeOfSupply, "Telangana (36)");
    assert.ok(sales.items.length >= 2);
    assert.ok(sales.grandTotal > sales.taxableAmount);

    const purchase = getSampleTemplateData("purchase", MOCK_BRANDING);
    assert.equal(purchase.kind, "purchase");
    assert.ok(purchase.documentNumber.startsWith("PO-"));

    const quotation = getSampleTemplateData("quotation", MOCK_BRANDING);
    assert.equal(quotation.kind, "quotation");
    assert.ok(quotation.documentNumber.startsWith("QT-"));

    const service = getSampleTemplateData("service_maintenance", MOCK_BRANDING);
    assert.equal(service.kind, "service_maintenance");
    assert.ok(service.documentNumber.startsWith("SRV-"));
    assert.ok(service.serviceContext?.technicianName);
    assert.ok(service.items.some((i) => i.itemType === "service"));
    assert.ok(service.items.some((i) => i.itemType === "spare_part"));
  });

  it("resolves independent default templates per document kind without cross-contamination", () => {
    const perKindBranding: CompanyBranding = {
      ...MOCK_BRANDING,
      salesTemplateName: "pos-thermal-receipt",
      quotationTemplateName: "modern-minimal",
      purchaseTemplateName: "gst-tax-invoice",
      serviceTemplateName: "service-technical",
    };

    assert.equal(resolveTemplateForKind(perKindBranding, "sales"), "pos-thermal-receipt");
    assert.equal(resolveTemplateForKind(perKindBranding, "quotation"), "modern-minimal");
    assert.equal(resolveTemplateForKind(perKindBranding, "purchase"), "gst-tax-invoice");
    assert.equal(resolveTemplateForKind(perKindBranding, "service_maintenance"), "service-technical");

    // Invalid template for a kind falls back safely to that kind's default
    const invalidKindBranding: CompanyBranding = {
      ...MOCK_BRANDING,
      quotationTemplateName: "pos-thermal-receipt",
      serviceTemplateName: "professional-corporate",
    };
    assert.equal(resolveTemplateForKind(invalidKindBranding, "quotation"), "professional-corporate");
    assert.equal(resolveTemplateForKind(invalidKindBranding, "service_maintenance"), "service-classic");
  });
});

describe("invoice-tax.utils & invoice-template.mappers", () => {
  it("splits decimal rupee GST into exact paise-balanced CGST and SGST", () => {
    const even = splitIntraStateTax(180.5);
    assert.equal(even.cgstAmount, 90.25);
    assert.equal(even.sgstAmount, 90.25);

    const oddPaise = splitIntraStateTax(100.01);
    assert.equal(oddPaise.cgstAmount, 50.01);
    assert.equal(oddPaise.sgstAmount, 50);

    assert.deepEqual(splitIntraStateTax(0), { cgstAmount: 0, sgstAmount: 0 });
  });

  it("preserves explicit 0% GST rate instead of falling back to 18%", () => {
    assert.equal(parseGstRate("0", 18), 0);
    assert.equal(parseGstRate(0, 18), 0);
    assert.equal(parseGstRate("", 18), 18);
    assert.equal(parseGstRate(undefined, 18), 18);
  });

  it("detects inter-state supply from seller vs party GSTIN/stateCode", () => {
    assert.equal(
      detectInterStateSupply(MOCK_BRANDING, { gstin: "29ABCDE1234F1Z5" }),
      true
    );
    assert.equal(
      detectInterStateSupply(MOCK_BRANDING, { gstin: "36ABCDE1234F1Z5" }),
      false
    );
  });

  it("maps inter-state Sales & Purchase Orders cleanly without losing decimal precision", () => {
    const salesOrder: SalesOrderDetailDto = {
      id: "so-1",
      code: "INV-2026-101",
      customerId: "cust-1",
      customerName: "Bengaluru Buyer",
      customerPhone: "9999999999",
      customerGstin: "29AABCB1234E1Z2",
      orderDate: 1775001600,
      status: "Completed",
      grossAmount: 1000,
      discountAmount: 0,
      taxableAmount: 1000,
      taxAmount: 180.5,
      otherCharges: 0,
      grandTotal: 1180.5,
      amountPaid: 500,
      balanceDue: 680.5,
      completedAt: 1775001600,
      itemsCount: 0,
      createdAt: 1775001600,
      items: [],
    };
    const salesTemplate = mapSalesOrderToTemplateData(salesOrder, MOCK_BRANDING);
    assert.equal(salesTemplate.isInterState, true);
    assert.equal(salesTemplate.igstAmount, 180.5);
    assert.equal(salesTemplate.cgstAmount, 0);
    assert.equal(salesTemplate.sgstAmount, 0);

    const intraPo: PurchaseOrderDto = {
      id: "po-1",
      orderNo: "PO-2026-11",
      supplierName: "Hyderabad Supplier",
      supplierGstin: "36AABCS9999D1Z1",
      orderDate: "2026-04-01",
      deliveryStatus: "Received",
      paymentStatus: "Paid",
      subtotal: 1000,
      taxAmount: 180.5,
      grandTotal: 1180.5,
      items: [],
    };
    const poTemplate = mapPurchaseOrderToTemplateData(intraPo, MOCK_BRANDING);
    assert.equal(poTemplate.isInterState, false);
    assert.equal(poTemplate.cgstAmount, 90.25);
    assert.equal(poTemplate.sgstAmount, 90.25);
    assert.equal(poTemplate.igstAmount, 0);
  });

  it("maps inter-state quotations properly", () => {
    const quote = mapQuotationToTemplateData(
      {
        quote: {
          id: "qt-1",
          customer: "Chennai Corp",
          date: "2026-04-01",
          validUntil: "2026-04-15",
          status: "Approved",
          itemsList: [{ name: "RO System", qty: 1, rate: 10000, total: 11800, gstRate: 18 }],
        },
        subtotal: 10000,
        totalGst: 1800,
        isInterState: true,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 1800,
        grandTotal: 11800,
      },
      MOCK_BRANDING
    );
    assert.equal(quote.isInterState, true);
    assert.equal(quote.igstAmount, 1800);
    assert.equal(quote.cgstAmount, 0);
    assert.equal(quote.sgstAmount, 0);
  });

  it("preserves zero-tax AMC warranty coverage and explicit 0% service invoices", () => {
    const amcReq: CustomerServiceRequest = {
      serviceRequestId: "srv-amc-1",
      organizationId: "org-1",
      requestNumber: "SRV-AMC-1",
      customerId: "cust-1",
      customerName: "Asha Rao",
      serviceCategory: "Preventive Maintenance",
      serviceType: "AMC",
      serviceLocation: "Hyderabad",
      scheduledDate: "2026-04-01",
      timeSlot: "10:00 AM",
      priority: "Medium",
      status: "Completed",
      totalCharges: 0,
      customerPaidAmount: 0,
      customerBalanceDue: 0,
      createdDate: 1700000000,
      updatedDate: 1700000100,
    };
    const amcMapped = mapServiceRequestToTemplateData(amcReq, MOCK_BRANDING);
    assert.equal(amcMapped.status, "AMC Covered");
    assert.equal(amcMapped.taxTotal, 0);
    assert.equal(amcMapped.grandTotal, 0);

    const exemptReq: CustomerServiceRequest = {
      ...amcReq,
      serviceRequestId: "srv-paid-0",
      requestNumber: "SRV-PAID-0",
      serviceType: "Paid Service",
      totalCharges: 500,
    };
    const exemptInvoice: UnifiedInvoice = {
      id: "inv-exempt",
      invoiceNumber: "INV-EX-1",
      customerId: "cust-1",
      customerName: "Asha Rao",
      invoiceCategory: "Service Booking",
      sourceType: "service_booking",
      invoiceDate: 1700000000,
      grandTotal: 500,
      subtotal: 500,
      taxAmount: 0,
      amountPaid: 500,
      balanceDue: 0,
      discountAmount: 0,
      status: "Paid",
    };
    const exemptBreakdown = extractServiceBillingBreakdown(exemptReq, exemptInvoice, [], 18);
    assert.equal(exemptBreakdown.taxAmount, 0);
    assert.equal(exemptBreakdown.serviceCharges, 500);
  });

  it("populates paid/due/dueDate from linkedInvoice and strips internal closure audit logs from service invoice items and notes", () => {
    const req: CustomerServiceRequest = {
      serviceRequestId: "srv-due-1",
      organizationId: "org-1",
      requestNumber: "SR-10022",
      customerId: "cust-1",
      customerName: "bharat",
      serviceCategory: "Breakdown",
      serviceType: "Out-of-Warranty",
      serviceLocation: "Nizamabad",
      scheduledDate: "2026-12-07",
      timeSlot: "Afternoon",
      priority: "High",
      status: "Completed",
      completionNotes:
        "Service verified and closed by Office Admin.\nBill #MB-10010 (Manual Paper Bill), Total: ₹1,550.\nCustomer Paid: ₹1,000 via Cash.\nCustomer Outstanding Due: ₹550.",
      totalCharges: 1550,
      customerPaidAmount: 1000,
      customerBalanceDue: 550,
      createdDate: 1796659757,
      updatedDate: 1796659784,
    };

    const linkedInvoice: UnifiedInvoice = {
      id: "inv-due-1",
      invoiceNumber: "MB-10010",
      customerId: "cust-1",
      customerName: "bharat",
      invoiceCategory: "Service Booking",
      sourceType: "service_booking",
      invoiceDate: 1796601600,
      dueDate: 1797206400,
      grandTotal: 1550,
      subtotal: 1550,
      taxAmount: 236.44,
      amountPaid: 1000,
      balanceDue: 550,
      discountAmount: 0,
      status: "Partially Paid",
      notes: "Service Request #SR-10022 • Verified by: Office Admin",
    };

    const mapped = mapServiceRequestToTemplateData(req, MOCK_BRANDING, linkedInvoice, [
      { id: "sp-1", name: "Battery 12V 7Ah", quantity: 1, unitPrice: 1200, gstRate: 18, lineTotal: 1200 },
    ]);

    assert.equal(mapped.paidAmount, 1000);
    assert.equal(mapped.balanceDue, 550);
    assert.ok(mapped.dueDate);
    assert.equal(mapped.status, "Partially Paid");
    assert.equal(mapped.items[0].name, "Battery 12V 7Ah");
    assert.equal(mapped.items[0].description, undefined);
    assert.equal(mapped.items[1].name, "Breakdown — Service & Labor Charges");
    assert.equal(mapped.items[1].description, "Field service & labor");
    assert.equal(mapped.notes, "Service Request #SR-10022");
  });

  it("keeps declared labour exact (₹500) and never subtracts spare-part included GST from labour", () => {
    const req: CustomerServiceRequest = {
      serviceRequestId: "sr-500",
      organizationId: "org-1",
      requestNumber: "SR-10099",
      customerId: "cust-1",
      customerName: "Test Customer",
      serviceCategory: "install",
      serviceType: "Paid Service",
      serviceLocation: "Hyderabad",
      scheduledDate: "2026-12-28",
      timeSlot: "Morning (09:00 - 12:00)",
      priority: "Medium",
      status: "Completed",
      additionalCharges: [{ label: "Extra Pipe Fitting", amount: 300 }],
      totalCharges: 1050,
      customerPaidAmount: 1050,
      customerBalanceDue: 0,
      createdDate: 1796659757,
      updatedDate: 1796659784,
    };

    const linkedInvoice: UnifiedInvoice = {
      id: "inv-500",
      invoiceNumber: "MB-10099",
      customerId: "cust-1",
      customerName: "Test Customer",
      invoiceCategory: "Service Booking",
      sourceType: "service_booking",
      invoiceDate: 1796601600,
      grandTotal: 1050,
      subtotal: 1050,
      taxAmount: 38.14,
      amountPaid: 1050,
      balanceDue: 0,
      discountAmount: 0,
      status: "Paid",
    };

    const mapped = mapServiceRequestToTemplateData(req, MOCK_BRANDING, linkedInvoice, [
      { id: "sp-1", name: 'RO Sediment Filter 10"', quantity: 1, unitPrice: 250, gstRate: 18, lineTotal: 250 },
    ]);

    const spareItem = mapped.items.find((i) => i.itemType === "spare_part");
    const extraItem = mapped.items.find((i) => i.name === "Extra Pipe Fitting");
    const labourItem = mapped.items.find((i) => i.name === "install — Service & Labor Charges");

    assert.ok(spareItem);
    assert.equal(spareItem.taxableAmount, 211.86);
    assert.equal(spareItem.taxAmount, 38.14);
    assert.equal(spareItem.lineTotal, 250);

    assert.ok(extraItem);
    assert.equal(extraItem.unitPrice, 300);
    assert.equal(extraItem.gstRate, 0);
    assert.equal(extraItem.lineTotal, 300);

    assert.ok(labourItem);
    assert.equal(labourItem.unitPrice, 500);
    assert.equal(labourItem.gstRate, 0);
    assert.equal(labourItem.lineTotal, 500);

    assert.equal(mapped.taxTotal, 38.14);
    assert.equal(mapped.grandTotal, 1050);

    // Also verify when an older invoice stored subtotal as (grandTotal - taxAmount) = 1011.86
    const legacySubtotalInvoice: UnifiedInvoice = { ...linkedInvoice, subtotal: 1011.86 };
    const mappedLegacy = mapServiceRequestToTemplateData(req, MOCK_BRANDING, legacySubtotalInvoice, [
      { id: "sp-1", name: 'RO Sediment Filter 10"', quantity: 1, unitPrice: 250, gstRate: 18, lineTotal: 250 },
    ]);
    const legacyLabour = mappedLegacy.items.find((i) => i.name === "install — Service & Labor Charges");
    assert.ok(legacyLabour);
    assert.equal(legacyLabour.unitPrice, 500);
    assert.equal(legacyLabour.lineTotal, 500);
  });

  it("handles AMC full-coverage (MB10026: ₹250 spare, ₹0 No Service) without inventing a labour row", () => {
    const req: CustomerServiceRequest = {
      serviceRequestId: "sr-amc-26",
      organizationId: "org-1",
      requestNumber: "SR-10026",
      customerId: "cust-1",
      customerName: "AMC Customer",
      serviceCategory: "No Service",
      serviceType: "AMC",
      serviceLocation: "Hyderabad",
      scheduledDate: "2026-12-28",
      timeSlot: "Morning (09:00 - 12:00)",
      priority: "Medium",
      status: "Completed",
      labourFee: 0,
      discountAmount: 0,
      taxAmount: 0,
      taxMode: "included",
      isFullCoverage: true,
      coverageWaiverAmount: 250,
      additionalCharges: [],
      totalCharges: 0,
      customerPaidAmount: 0,
      customerBalanceDue: 0,
      createdDate: 1796659757,
      updatedDate: 1796659784,
    };

    const mapped = mapServiceRequestToTemplateData(req, MOCK_BRANDING, null, [
      { id: "sp-1", name: 'RO Sediment Filter 10"', quantity: 1, unitPrice: 250, gstRate: 18, lineTotal: 250 },
    ]);

    assert.equal(mapped.items.length, 1);
    assert.equal(mapped.items[0].name, 'RO Sediment Filter 10"');
    assert.equal(mapped.items[0].lineTotal, 250);
    assert.equal(mapped.discountTotal, 0);
    assert.equal(mapped.coverageWaiverAmount, 250);
    assert.equal(mapped.coverageLabel, "AMC Covered");
    assert.equal(mapped.taxTotal, 0);
    assert.equal(mapped.grandTotal, 0);
    assert.equal(mapped.balanceDue, 0);
  });

  it("preserves exact persisted labourFee (₹500) + spare (₹250) + extra (₹300) under AMC full coverage", () => {
    const req: CustomerServiceRequest = {
      serviceRequestId: "sr-amc-lab",
      organizationId: "org-1",
      requestNumber: "SR-10027",
      customerId: "cust-1",
      customerName: "AMC Customer",
      serviceCategory: "install",
      serviceType: "AMC",
      serviceLocation: "Hyderabad",
      scheduledDate: "2026-12-28",
      timeSlot: "Morning (09:00 - 12:00)",
      priority: "Medium",
      status: "Completed",
      labourFee: 500,
      discountAmount: 0,
      taxAmount: 0,
      taxMode: "included",
      isFullCoverage: true,
      coverageWaiverAmount: 1050,
      additionalCharges: [{ label: "Wall Stand", amount: 300 }],
      totalCharges: 0,
      customerPaidAmount: 0,
      customerBalanceDue: 0,
      createdDate: 1796659757,
      updatedDate: 1796659784,
    };

    const mapped = mapServiceRequestToTemplateData(req, MOCK_BRANDING, null, [
      { id: "sp-1", name: 'RO Sediment Filter 10"', quantity: 1, unitPrice: 250, gstRate: 0, lineTotal: 250 },
    ]);

    assert.equal(mapped.items.length, 3);
    assert.equal(mapped.items[0].lineTotal, 250);
    assert.equal(mapped.items[1].lineTotal, 300);
    assert.equal(mapped.items[2].lineTotal, 500);
    assert.equal(mapped.discountTotal, 0);
    assert.equal(mapped.coverageWaiverAmount, 1050);
    assert.equal(mapped.coverageLabel, "AMC Covered");
    assert.equal(mapped.grandTotal, 0);
  });

  it("displays real spare part GST even when legacy invoice.taxAmount is 0 and keeps labour at 0%", () => {
    const req: CustomerServiceRequest = {
      serviceRequestId: "srv-gst-legacy",
      organizationId: "org-1",
      requestNumber: "SR-10028",
      customerId: "cust-1",
      customerName: "GST Customer",
      serviceCategory: "Repair",
      serviceType: "Paid Service",
      serviceLocation: "Hyderabad",
      scheduledDate: "2026-12-28",
      timeSlot: "Morning (09:00 - 12:00)",
      priority: "Medium",
      status: "Completed",
      labourFee: 500,
      discountAmount: 0,
      taxAmount: 0,
      taxMode: "included",
      isFullCoverage: false,
      totalCharges: 750,
      customerPaidAmount: 750,
      customerBalanceDue: 0,
      createdDate: 1796659757,
      updatedDate: 1796659784,
    };
    const legacyInvoice: UnifiedInvoice = {
      id: "inv-gst-legacy",
      invoiceNumber: "MB-10028",
      customerId: "cust-1",
      customerName: "GST Customer",
      invoiceCategory: "Service Booking",
      sourceType: "service_booking",
      invoiceDate: 1796659757,
      grandTotal: 750,
      subtotal: 750,
      taxAmount: 0,
      amountPaid: 750,
      balanceDue: 0,
      discountAmount: 0,
      status: "Paid",
    };

    const mapped = mapServiceRequestToTemplateData(req, MOCK_BRANDING, legacyInvoice, [
      { id: "sp-gst", name: "RO Membrane", quantity: 1, unitPrice: 250, gstRate: 18, lineTotal: 250 },
    ]);

    assert.equal(mapped.items[0].gstRate, 18);
    assert.equal(mapped.items[0].taxAmount, 38.14);
    assert.equal(mapped.items[1].gstRate, 0);
    assert.equal(mapped.items[1].lineTotal, 500);
    assert.equal(mapped.taxTotal, 38.14);
    assert.equal(mapped.cgstAmount, 19.07);
    assert.equal(mapped.sgstAmount, 19.07);
  });

  it("keeps spare part GST rate visible on Option A full-coverage AMC while waiving total to ₹0", () => {
    const req: CustomerServiceRequest = {
      serviceRequestId: "srv-amc-gst",
      organizationId: "org-1",
      requestNumber: "SR-10029",
      customerId: "cust-1",
      customerName: "AMC GST Customer",
      serviceCategory: "No Service",
      serviceType: "AMC",
      serviceLocation: "Hyderabad",
      scheduledDate: "2026-12-28",
      timeSlot: "Morning (09:00 - 12:00)",
      priority: "Medium",
      status: "Completed",
      labourFee: 0,
      discountAmount: 0,
      taxAmount: 0,
      taxMode: "excluded",
      isFullCoverage: true,
      coverageWaiverAmount: 295,
      totalCharges: 0,
      customerPaidAmount: 0,
      customerBalanceDue: 0,
      createdDate: 1796659757,
      updatedDate: 1796659784,
    };

    const mapped = mapServiceRequestToTemplateData(req, MOCK_BRANDING, null, [
      { id: "sp-amc-gst", name: "RO Filter", quantity: 1, unitPrice: 250, gstRate: 18, lineTotal: 250 },
    ]);

    assert.equal(mapped.items[0].gstRate, 18);
    assert.equal(mapped.items[0].taxAmount, 45);
    assert.equal(mapped.items[0].lineTotal, 295);
    assert.equal(mapped.discountTotal, 0);
    assert.equal(mapped.coverageWaiverAmount, 295);
    assert.equal(mapped.coverageLabel, "AMC Covered");
    assert.equal(mapped.taxTotal, 0);
    assert.equal(mapped.grandTotal, 0);
    assert.equal(mapped.balanceDue, 0);
  });
});

describe("invoice-html.utils & URL sanitization", () => {
  it("sanitizes unsafe URLs and SVG scripts while allowing safe assets", () => {
    assert.equal(sanitizeRenderUrl("https://cdn.example.com/logo.png"), "https://cdn.example.com/logo.png");
    assert.equal(sanitizeRenderUrl("data:image/png;base64,iVBORw0KGgo="), "data:image/png;base64,iVBORw0KGgo=");
    assert.equal(sanitizeRenderUrl("/brand/vyavast-icon.png"), "/brand/vyavast-icon.png");
    assert.equal(sanitizeRenderUrl("javascript:alert(1)"), undefined);
    assert.equal(sanitizeRenderUrl("data:text/html,<script>alert(1)</script>"), undefined);

    const badSvg = `data:image/svg+xml;base64,${Buffer.from("<svg onload=alert(1)></svg>").toString("base64")}`;
    assert.equal(sanitizeRenderUrl(badSvg), undefined);
  });

  it("escapes HTML attributes/titles and emits A4, 80mm POS, and 58mm POS page rules", () => {
    assert.equal(escapeHtml('INV-"1"</title><script>'), "INV-&quot;1&quot;&lt;/title&gt;&lt;script&gt;");

    const a4Html = buildStandaloneA4Html("<p>Body</p>", 'INV-</title><script>alert(1)</script>', false);
    assert.equal(a4Html.includes("<title>INV-&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>"), true);
    assert.equal(a4Html.includes("@page { size: A4 portrait; margin: 6mm; }"), true);
    assert.equal(a4Html.includes(".print-area .a4-sheet { min-height: 280mm !important; }"), true);
    assert.equal(a4Html.includes("color-scheme: light;"), true);
    assert.equal(a4Html.includes(".print-area .overflow-x-auto { overflow: visible !important; }"), true);
    assert.equal(a4Html.includes("thead { display: table-header-group; }"), true);
    assert.equal(a4Html.includes("break-inside: avoid;"), true);

    const pos80 = buildStandaloneA4Html("<p>POS80</p>", "POS-80", true, "80mm");
    assert.equal(pos80.includes("@page { size: 80mm auto; margin: 2mm; }"), true);

    const pos58 = buildStandaloneA4Html("<p>POS58</p>", "POS-58", true, "58mm");
    assert.equal(pos58.includes("@page { size: 58mm auto; margin: 2mm; }"), true);
    assert.equal(pos58.includes("max-width: 58mm !important;"), true);
  });

  it("ensures InvoiceTemplateRenderer uses full-page a4-sheet shells without collapsing md: grids", () => {
    const rendererPath = path.resolve(
      import.meta.dirname,
      "components/InvoiceTemplateRenderer.tsx",
    );
    const source = fs.readFileSync(rendererPath, "utf8");
    assert.equal(/\bmd:(grid-cols-|col-span-)/.test(source), false);
    assert.equal((source.match(/\ba4-sheet\b/g) || []).length >= 6, true);
    assert.equal((source.match(/<SheetFooterSlot\b/g) || []).length >= 6, true);
  });

  it("maps Unpaid, Partially Paid, and Fully Paid statuses without altering original Grand Total", () => {
    const baseOrder = {
      id: "so-pay-1",
      code: "INV-1001",
      customerId: null,
      customerName: "Test Customer",
      customerPhone: "9999999999",
      customerEmail: null,
      customerAddress: null,
      customerGstin: null,
      orderDate: 1796659757,
      grossAmount: 1000,
      discountAmount: 0,
      taxableAmount: 847.46,
      taxAmount: 152.54,
      cgstAmount: 76.27,
      sgstAmount: 76.27,
      otherCharges: 0,
      grandTotal: 1000,
      status: "Completed" as const,
      completedAt: 1796659757,
      itemsCount: 1,
      createdAt: 1796659757,
      items: [],
      notes: null,
    };

    const unpaid = mapSalesOrderToTemplateData(
      { ...baseOrder, amountPaid: 0, balanceDue: 1000 },
      MOCK_BRANDING,
    );
    assert.equal(unpaid.grandTotal, 1000);
    assert.equal(unpaid.paidAmount, 0);
    assert.equal(unpaid.balanceDue, 1000);
    assert.equal(unpaid.status, "Unpaid");

    const partial = mapSalesOrderToTemplateData(
      { ...baseOrder, amountPaid: 400, balanceDue: 600 },
      MOCK_BRANDING,
    );
    assert.equal(partial.grandTotal, 1000);
    assert.equal(partial.paidAmount, 400);
    assert.equal(partial.balanceDue, 600);
    assert.equal(partial.status, "Partially Paid");

    const paid = mapSalesOrderToTemplateData(
      { ...baseOrder, amountPaid: 1000, balanceDue: 0 },
      MOCK_BRANDING,
    );
    assert.equal(paid.grandTotal, 1000);
    assert.equal(paid.paidAmount, 1000);
    assert.equal(paid.balanceDue, 0);
    assert.equal(paid.status, "Fully Paid");
  });

  it("hides GST invoice title and detects non-GST invoices when all items have 0% GST", () => {
    const zeroGstOrder = mapSalesOrderToTemplateData(
      {
        id: "so-zero-1",
        code: "INV-Z-1",
        customerId: "c-1",
        customerName: "Zero GST Customer",
        customerPhone: "9876543210",
        orderDate: 1700000000,
        taxableAmount: 1000,
        taxAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        otherCharges: 0,
        grandTotal: 1000,
        amountPaid: 1000,
        balanceDue: 0,
        status: "Completed",
        completedAt: 1700000000,
        itemsCount: 1,
        createdAt: 1700000000,
        items: [
          {
            itemType: "product",
            itemName: "Non-GST Filter",
            quantity: 1,
            unitPrice: 1000,
            unitMrp: 1000,
            discountAmount: 0,
            gstRate: 0,
            taxableAmount: 1000,
            taxAmount: 0,
            lineTotal: 1000,
          },
        ],
      },
      MOCK_BRANDING,
    );
    assert.equal(hasGstTax(zeroGstOrder), false);
    assert.equal(resolveInvoiceTitle(zeroGstOrder, "TAX INVOICE"), "INVOICE");
    assert.equal(resolveInvoiceTitle(zeroGstOrder, "SERVICE TAX INVOICE"), "SERVICE INVOICE");

    const mixedGstOrder = {
      ...zeroGstOrder,
      taxAmount: 180,
      taxTotal: 180,
      items: [
        ...zeroGstOrder.items,
        {
          id: "item-18",
          name: "Taxable Valve",
          itemType: "product" as const,
          quantity: 1,
          unitPrice: 1000,
          discountAmount: 0,
          gstRate: 18,
          taxableAmount: 1000,
          taxAmount: 180,
          lineTotal: 1180,
        },
      ],
    };
    assert.equal(hasGstTax(mixedGstOrder), true);
    assert.equal(resolveInvoiceTitle(mixedGstOrder, "TAX INVOICE"), "TAX INVOICE");
  });
});
