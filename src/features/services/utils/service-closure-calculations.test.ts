import test, { describe, it } from "node:test";
import assert from "node:assert";
import {
  calculateClosureTotals,
  calculateShortfallDiscrepancies,
  isProductUnderWarranty,
  isEquipmentUnderCoverage,
  parseHandoverSplitFromPayments,
  syncNonCustomHandoverChannels,
  type ClosureUsedPartItem,
} from "./service-closure-calculations.ts";

describe("Service Closure Financial & Coverage Calculations", () => {
  const sampleParts: ClosureUsedPartItem[] = [
    {
      id: "part-1",
      partId: "p-101",
      name: "Sediment Filter",
      sku: "FLT-SED-01",
      source: "trunk",
      availableStock: 5,
      installedQty: 2,
      unitPrice: 350,
      isCovered: false,
    },
    {
      id: "part-2",
      partId: "p-102",
      name: "RO Membrane",
      sku: "MEM-RO-75",
      source: "store",
      availableStock: 10,
      installedQty: 1,
      unitPrice: 1500,
      isCovered: false,
    },
  ];

  describe("1. Closure Totals with GST Included (per spare part)", () => {
    it("should compute GST strictly from spare parts with taxRate and 0% for labour/no-tax parts when taxMode is included", () => {
      // No taxRate on sampleParts -> 0% GST even with labour & fees
      const noTaxResult = calculateClosureTotals({
        usedParts: sampleParts,
        labourFee: 400,
        diagnosticFee: 100,
        conveyanceFee: 50,
        discountAmount: 250,
        isFullCoverage: false,
        taxMode: "included",
      });

      assert.strictEqual(noTaxResult.partsGrossSubtotal, 2200);
      assert.strictEqual(noTaxResult.serviceGrossSubtotal, 550);
      assert.strictEqual(noTaxResult.discountAmount, 250);
      assert.strictEqual(noTaxResult.netTaxable, 2500);
      assert.strictEqual(noTaxResult.grandTotal, 2500);
      assert.strictEqual(noTaxResult.taxAmount, 0);
      assert.strictEqual(noTaxResult.coverageWaiverAmount, 0);

      // Spare parts with 18% GST -> 2200 - 2200/1.18 = 335.59 (labour stays 0% GST)
      const taxedResult = calculateClosureTotals({
        usedParts: sampleParts.map((p) => ({ ...p, taxRate: 18 })),
        labourFee: 400,
        diagnosticFee: 0,
        conveyanceFee: 0,
        discountAmount: 0,
        isFullCoverage: false,
        taxMode: "included",
      });
      assert.strictEqual(taxedResult.taxAmount, 335.59);
      assert.strictEqual(taxedResult.grandTotal, 2600);
    });
  });

  describe("2. Closure Totals with GST Excluded (per spare part)", () => {
    it("should add GST strictly for spare parts with taxRate and keep labour/no-tax parts at 0% when taxMode is excluded", () => {
      const noTaxResult = calculateClosureTotals({
        usedParts: sampleParts,
        labourFee: 300,
        diagnosticFee: 0,
        conveyanceFee: 0,
        discountAmount: 0,
        isFullCoverage: false,
        taxMode: "excluded",
      });

      assert.strictEqual(noTaxResult.netTaxable, 2500);
      assert.strictEqual(noTaxResult.taxAmount, 0);
      assert.strictEqual(noTaxResult.grandTotal, 2500);

      // Spare parts with 18% GST -> 2200 * 0.18 = 396 (labour stays 0% GST)
      const taxedResult = calculateClosureTotals({
        usedParts: sampleParts.map((p) => ({ ...p, taxRate: 18 })),
        labourFee: 300,
        diagnosticFee: 0,
        conveyanceFee: 0,
        discountAmount: 0,
        isFullCoverage: false,
        taxMode: "excluded",
      });
      assert.strictEqual(taxedResult.netTaxable, 2500);
      assert.strictEqual(taxedResult.taxAmount, 396);
      assert.strictEqual(taxedResult.grandTotal, 2896);
      assert.strictEqual(taxedResult.coverageWaiverAmount, 0);
    });

    it("should clamp discount so net taxable never drops below zero", () => {
      const result = calculateClosureTotals({
        usedParts: [],
        labourFee: 500,
        diagnosticFee: 0,
        conveyanceFee: 0,
        discountAmount: 1000, // Exceeds gross total
        isFullCoverage: false,
        taxMode: "excluded",
      });

      assert.strictEqual(result.netTaxable, 0);
      assert.strictEqual(result.taxAmount, 0);
      assert.strictEqual(result.grandTotal, 0);
    });
  });

  describe("3. 100% Full-Coverage AMC/Warranty Waivers", () => {
    it("should set billable amounts to zero and calculate complete coverage waiver amount (included tax)", () => {
      const result = calculateClosureTotals({
        usedParts: sampleParts, // 2200
        labourFee: 350,
        diagnosticFee: 150,
        conveyanceFee: 0,
        discountAmount: 0,
        isFullCoverage: true,
        taxMode: "included",
      });

      assert.strictEqual(result.partsSubtotal, 0);
      assert.strictEqual(result.serviceSubtotal, 0);
      assert.strictEqual(result.netTaxable, 0);
      assert.strictEqual(result.taxAmount, 0);
      assert.strictEqual(result.grandTotal, 0);
      // Total value waived = 2200 + 500 = 2700
      assert.strictEqual(result.coverageWaiverAmount, 2700);
    });

    it("should include 18% tax in waiver amount when taxMode is excluded under full coverage", () => {
      const result = calculateClosureTotals({
        usedParts: sampleParts, // 2200
        labourFee: 300, // 300
        diagnosticFee: 0,
        conveyanceFee: 0,
        discountAmount: 0,
        isFullCoverage: true,
        taxMode: "excluded",
      });

      assert.strictEqual(result.grandTotal, 0);
      // 2500 + 18% (450) = 2950
      assert.strictEqual(result.coverageWaiverAmount, 2950);
    });
  });

  describe("4. Partial Part Coverage (Mixed Covered & Billable Spares)", () => {
    it("should exclude only covered parts from billable subtotal while leaving uncovered parts billable", () => {
      const mixedParts: ClosureUsedPartItem[] = [
        {
          id: "part-1",
          partId: "p-101",
          name: "Covered Filter",
          sku: "FLT-01",
          source: "trunk",
          availableStock: 5,
          installedQty: 1,
          unitPrice: 500,
          isCovered: true, // Covered under warranty
        },
        {
          id: "part-2",
          partId: "p-102",
          name: "Billable Adapter",
          sku: "ADP-01",
          source: "store",
          availableStock: 5,
          installedQty: 1,
          unitPrice: 800,
          isCovered: false, // Customer pays
        },
      ];

      const result = calculateClosureTotals({
        usedParts: mixedParts,
        labourFee: 200,
        diagnosticFee: 0,
        conveyanceFee: 0,
        discountAmount: 0,
        isFullCoverage: false,
        taxMode: "included",
      });

      assert.strictEqual(result.partsGrossSubtotal, 1300);
      assert.strictEqual(result.partsSubtotal, 800); // 500 covered, 800 billable
      assert.strictEqual(result.serviceSubtotal, 200);
      assert.strictEqual(result.grandTotal, 1000); // 800 + 200
    });
  });

  describe("5. Cash Handover & Dual Shortfall Discrepancies", () => {
    it("should report zero shortfalls when cash handed over and office count match customer payment", () => {
      const result = calculateShortfallDiscrepancies({
        paymentMode: "Cash",
        customerPaidAmount: 1500,
        cashHandedOver: 1500,
        officeVerifiedCash: 1500,
        isFullCoverage: false,
      });

      assert.strictEqual(result.isCashMode, true);
      assert.strictEqual(result.technicianShortfall, 0);
      assert.strictEqual(result.officeShortfall, 0);
      assert.strictEqual(result.officeDiscrepancy, 0);
      assert.strictEqual(result.hasCashShortfall, false);
    });

    it("should detect technician shortfall when technician hands over less than customer paid", () => {
      const result = calculateShortfallDiscrepancies({
        paymentMode: "Cash",
        customerPaidAmount: 2000,
        cashHandedOver: 1800, // Tech kept 200
        officeVerifiedCash: 1800,
        isFullCoverage: false,
      });

      assert.strictEqual(result.technicianShortfall, 200);
      assert.strictEqual(result.officeShortfall, 200);
      assert.strictEqual(result.officeDiscrepancy, 0);
      assert.strictEqual(result.hasCashShortfall, true);
    });

    it("should detect office counting discrepancy when physical drawer cash is less than handover", () => {
      const result = calculateShortfallDiscrepancies({
        paymentMode: "Cash",
        customerPaidAmount: 2000,
        cashHandedOver: 2000,
        officeVerifiedCash: 1950, // Missing 50 at office drawer
        isFullCoverage: false,
      });

      assert.strictEqual(result.technicianShortfall, 0);
      assert.strictEqual(result.officeDiscrepancy, 50);
      assert.strictEqual(result.officeShortfall, 50);
      assert.strictEqual(result.hasCashShortfall, true);
    });

    it("should ignore cash shortfalls when paymentMode is non-cash (UPI / Card)", () => {
      const result = calculateShortfallDiscrepancies({
        paymentMode: "Direct Company UPI / QR",
        customerPaidAmount: 1200,
        cashHandedOver: 0,
        officeVerifiedCash: 0,
        isFullCoverage: false,
      });

      assert.strictEqual(result.isCashMode, false);
      assert.strictEqual(result.technicianShortfall, 0);
      assert.strictEqual(result.officeShortfall, 0);
      assert.strictEqual(result.officeDiscrepancy, 0);
      assert.strictEqual(result.hasCashShortfall, false);
    });
  });

  describe("6. Warranty & Active Coverage Recognition", () => {
    it("should recognize active warranty status", () => {
      assert.strictEqual(
        isProductUnderWarranty({
          id: "prod-1",
          customerId: "cust-1",
          productName: "Aquaguard RO",
          warrantyStatus: "Active",
          createdDate: 0,
          updatedDate: 0,
        }),
        true
      );
    });

    it("should recognize unexpired future warranty end date", () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);

      assert.strictEqual(
        isProductUnderWarranty({
          id: "prod-2",
          customerId: "cust-1",
          productName: "Water Purifier",
          warrantyStatus: "Expired",
          warrantyEndDate: futureDate.toISOString(),
          createdDate: 0,
          updatedDate: 0,
        }),
        true
      );
    });

    it("should return false for expired warranty or missing product", () => {
      assert.strictEqual(isProductUnderWarranty(null), false);
      assert.strictEqual(
        isProductUnderWarranty({
          id: "prod-3",
          customerId: "cust-1",
          productName: "Old Purifier",
          warrantyStatus: "Expired",
          warrantyEndDate: "2020-01-01",
          createdDate: 0,
          updatedDate: 0,
        }),
        false
      );
    });

    it("should identify full coverage from AMC service type or active contract", () => {
      assert.strictEqual(isEquipmentUnderCoverage("AMC", false, null), true);
      assert.strictEqual(isEquipmentUnderCoverage("Warranty", false, null), true);
      assert.strictEqual(isEquipmentUnderCoverage("Paid Service", true, null), true);
      assert.strictEqual(isEquipmentUnderCoverage("Paid Service", false, null), false);
    });
  });

  describe("6. Cash + UPI Handover Split Parsing & Sync", () => {
    it("should parse Cash + UPI split from service_closure payment notes", () => {
      const parsed = parseHandoverSplitFromPayments(
        [
          {
            paymentSource: "service_closure",
            paymentMode: "Cash + UPI",
            amount: 1000,
            notes: "Handover Split: Cash=400|UPI=600 • Initial on-site payment",
          },
        ],
        1000
      );

      assert.deepStrictEqual(parsed, {
        useHandoverCash: true,
        useHandoverUpi: true,
        handoverCashAmount: 400,
        handoverUpiAmount: 600,
      });
    });

    it("should restore UPI-only handover when paymentMode is UPI", () => {
      const parsed = parseHandoverSplitFromPayments(
        [
          {
            paymentSource: "service_closure",
            paymentMode: "UPI",
            amount: 750,
            notes: "Initial on-site payment",
          },
        ],
        750
      );

      assert.deepStrictEqual(parsed, {
        useHandoverCash: false,
        useHandoverUpi: true,
        handoverCashAmount: 0,
        handoverUpiAmount: 750,
      });
    });

    it("should keep handoverCashAmount + handoverUpiAmount equal to nextTotal when UPI is active", () => {
      assert.deepStrictEqual(
        syncNonCustomHandoverChannels({
          nextTotal: 800,
          useHandoverCash: false,
          useHandoverUpi: true,
          handoverUpiAmount: 1000,
        }),
        { handoverCashAmount: 0, handoverUpiAmount: 800 }
      );

      assert.deepStrictEqual(
        syncNonCustomHandoverChannels({
          nextTotal: 800,
          useHandoverCash: true,
          useHandoverUpi: true,
          handoverUpiAmount: 300,
        }),
        { handoverCashAmount: 500, handoverUpiAmount: 300 }
      );
    });
  });
});
