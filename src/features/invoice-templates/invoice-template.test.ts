import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_INVOICE_TEMPLATE_NAME,
  INVOICE_TEMPLATES,
  getSampleTemplateData,
  getTemplatesForKind,
  isValidInvoiceTemplateName,
  resolveInvoiceTemplateName,
  resolveTemplateForKind,
} from "./invoice-template.registry.ts";
import type { CompanyBranding } from "../../types/branding.types.ts";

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
