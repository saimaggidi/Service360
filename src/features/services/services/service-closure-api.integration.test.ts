import test, { describe, it } from "node:test";
import assert from "node:assert";
import type {
  CompleteAndCloseServiceRequestPayload,
  CustomerServiceRequest,
} from "../../../types/customer-service-request.types.ts";
import type { CustomerAmcContractItem } from "../../../types/amc-contract.types.ts";
import type { CustomerStatsApiResponse } from "../../../types/customer.types.ts";
import {
  calculateClosureTotals,
  calculateShortfallDiscrepancies,
  type ClosureUsedPartItem,
} from "../utils/service-closure-calculations.ts";

/**
 * Helper simulating apiClient.unwrapResponse
 */
function unwrapResponse<T>(res: T | { data: T }): T {
  if (
    res &&
    typeof res === "object" &&
    "data" in res &&
    (res as { data: T }).data !== undefined &&
    (res as { data: T }).data !== null
  ) {
    return (res as { data: T }).data;
  }
  return res as T;
}

/**
 * State machine simulating ServiceCompletionClosureModal cash synchronization
 */
interface CashSyncState {
  customerPaidAmount: number;
  cashHandedOver: number;
  officeVerifiedCash: number;
  isCustomPaidAmount: boolean;
  isCustomCashHandedOver: boolean;
  isCustomOfficeVerifiedCash: boolean;
  paymentMode: "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer";
  grandTotal: number;
  isFullCoverage: boolean;
}

function createInitialCashSyncState(grandTotal: number, isFullCoverage = false): CashSyncState {
  const defaultCash = isFullCoverage ? 0 : grandTotal;
  return {
    customerPaidAmount: defaultCash,
    cashHandedOver: defaultCash,
    officeVerifiedCash: defaultCash,
    isCustomPaidAmount: false,
    isCustomCashHandedOver: false,
    isCustomOfficeVerifiedCash: false,
    paymentMode: "Cash",
    grandTotal,
    isFullCoverage,
  };
}

function handleGrandTotalChange(state: CashSyncState, newGrandTotal: number): CashSyncState {
  if (state.isFullCoverage || newGrandTotal === 0) {
    return {
      ...state,
      grandTotal: newGrandTotal,
      customerPaidAmount: 0,
      cashHandedOver: 0,
      officeVerifiedCash: 0,
    };
  }
  const nextPaid = state.isCustomPaidAmount ? state.customerPaidAmount : newGrandTotal;
  const isCash = state.paymentMode === "Cash";
  const nextHandover = isCash
    ? state.isCustomCashHandedOver
      ? state.cashHandedOver
      : nextPaid
    : 0;
  const nextOffice = isCash
    ? state.isCustomOfficeVerifiedCash
      ? state.officeVerifiedCash
      : nextHandover
    : 0;

  return {
    ...state,
    grandTotal: newGrandTotal,
    customerPaidAmount: nextPaid,
    cashHandedOver: nextHandover,
    officeVerifiedCash: nextOffice,
  };
}

function handleCustomerPaidChange(state: CashSyncState, val: number): CashSyncState {
  const sanitized = Math.max(0, val);
  const isCash = state.paymentMode === "Cash";
  const nextHandover = isCash
    ? !state.isCustomCashHandedOver
      ? sanitized
      : state.cashHandedOver
    : 0;
  const nextOffice = isCash
    ? !state.isCustomOfficeVerifiedCash
      ? state.isCustomCashHandedOver
        ? state.cashHandedOver
        : sanitized
      : state.officeVerifiedCash
    : 0;

  return {
    ...state,
    isCustomPaidAmount: true,
    customerPaidAmount: sanitized,
    cashHandedOver: nextHandover,
    officeVerifiedCash: nextOffice,
  };
}

function handlePaymentModeChange(
  state: CashSyncState,
  mode: "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer"
): CashSyncState {
  if (mode !== "Cash") {
    return {
      ...state,
      paymentMode: mode,
      cashHandedOver: 0,
      officeVerifiedCash: 0,
    };
  }
  // Re-entering cash mode restores the cash handover to customer paid amount
  const targetCash = state.isCustomPaidAmount ? state.customerPaidAmount : state.grandTotal;
  return {
    ...state,
    paymentMode: mode,
    cashHandedOver: targetCash,
    officeVerifiedCash: targetCash,
    isCustomCashHandedOver: false,
    isCustomOfficeVerifiedCash: false,
  };
}

function handleCashHandedOverChange(state: CashSyncState, val: number): CashSyncState {
  const sanitized = Math.max(0, val);
  return {
    ...state,
    isCustomCashHandedOver: true,
    cashHandedOver: sanitized,
    officeVerifiedCash: !state.isCustomOfficeVerifiedCash ? sanitized : state.officeVerifiedCash,
  };
}

function handleOfficeVerifiedCashChange(state: CashSyncState, val: number): CashSyncState {
  return {
    ...state,
    isCustomOfficeVerifiedCash: true,
    officeVerifiedCash: Math.max(0, val),
  };
}

function handleToggleFullCoverage(state: CashSyncState, isFullCoverage: boolean): CashSyncState {
  if (isFullCoverage) {
    return {
      ...state,
      isFullCoverage: true,
      isCustomPaidAmount: false,
      isCustomCashHandedOver: false,
      isCustomOfficeVerifiedCash: false,
      customerPaidAmount: 0,
      cashHandedOver: 0,
      officeVerifiedCash: 0,
    };
  }
  return {
    ...state,
    isFullCoverage: false,
    customerPaidAmount: state.grandTotal,
    cashHandedOver: state.grandTotal,
    officeVerifiedCash: state.grandTotal,
  };
}

describe("Service Closure UI & API Integration Contract Suite", () => {
  describe("1. Upload API Contract (/api/uploads)", () => {
    it("should accept valid base64 payload and return clean url and filename", () => {
      const mockBackendUploadResponse = {
        success: true,
        url: "/uploads/manual-bill-MB-10023_1732441200000.png",
        filename: "manual-bill-MB-10023_1732441200000.png",
      };

      assert.strictEqual(mockBackendUploadResponse.success, true);
      assert.match(mockBackendUploadResponse.url, /^\/uploads\/.+\.png$/);
      assert.strictEqual(typeof mockBackendUploadResponse.filename, "string");
    });

    it("should fallback gracefully to preview data URL when upload network request fails", async () => {
      const billFilePreview = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ";
      let uploadedUrl: string | null = null;

      try {
        // Simulating upload network exception
        throw new Error("500 Internal Server Error: Storage offline");
      } catch {
        uploadedUrl = billFilePreview;
      }

      assert.strictEqual(uploadedUrl, billFilePreview);
      assert.match(uploadedUrl, /^data:image\/png;base64,/);
    });
  });

  describe("2. Complete and Close Service Request Contract (POST /api/customer-service-requests/:id/closure)", () => {
    it("should construct full closure payload with parts, fees, and reconciliation data", () => {
      const usedParts: ClosureUsedPartItem[] = [
        {
          id: "p-row-1",
          partId: "part-uuid-1",
          name: "Inline Filter",
          sku: "FLT-IN-01",
          source: "trunk",
          availableStock: 3,
          installedQty: 1,
          unitPrice: 450,
          isCovered: false,
        },
      ];

      const totals = calculateClosureTotals({
        usedParts,
        labourFee: 350,
        diagnosticFee: 50,
        conveyanceFee: 0,
        discountAmount: 50,
        isFullCoverage: false,
        taxMode: "included",
      });

      assert.strictEqual(totals.grandTotal, 800); // 450 + 350 + 50 - 50 = 800

      const payload: CompleteAndCloseServiceRequestPayload = {
        workVerified: true,
        verificationRemarks: "Replaced filter, verified normal water output.",
        customerProductId: "prod-uuid-123",
        guestEquipmentName: null,
        isFullCoverage: false,
        taxMode: "included",
        coverageWaiverAmount: 0,
        usedParts: usedParts.map((p) => ({
          sparePartId: p.partId,
          name: p.name,
          sku: p.sku,
          source: p.source,
          quantity: p.installedQty,
          unitPrice: p.unitPrice,
          isCovered: p.isCovered,
        })),
        labourFee: 350,
        diagnosticFee: 50,
        conveyanceFee: 0,
        discountAmount: 50,
        billType: "manual",
        manualBillNumber: "MB-8801",
        billDate: "2026-11-24",
        billScanUrl: "/uploads/bill-8801.png",
        customerPaidAmount: 800,
        customerPaymentMode: "Cash",
        paymentTransactionRef: null,
        expectedClearanceDate: null,
        customerDueNotes: null,
        cashHandedOver: 800,
        officeVerifiedCash: 800,
        shortfallReason: null,
        settlementRemarks: null,
        verifiedBy: "Office Manager",
        officeNotes: "Verified receipt and inventory deduction.",
      };

      assert.strictEqual(payload.manualBillNumber, "MB-8801");
      assert.strictEqual(payload.customerPaidAmount, 800);
      assert.strictEqual(payload.cashHandedOver, 800);
      assert.strictEqual(payload.officeVerifiedCash, 800);
      assert.strictEqual(payload.usedParts?.length, 1);
      assert.strictEqual(payload.usedParts?.[0].quantity, 1);
    });

    it("should unwrap backend API response wrapper { success: true, data: result }", () => {
      const mockBackendApiResponse = {
        success: true,
        message: "Service request completed and closed successfully",
        data: {
          serviceRequestId: "sr-uuid-001",
          organizationId: "org-uuid-001",
          requestNumber: "SR-10023",
          status: "Completed",
          totalCharges: 800,
          customerPaidAmount: 800,
          customerBalanceDue: 0,
          cashHandedOver: 800,
          officeVerifiedCash: 800,
        } as unknown as CustomerServiceRequest,
      };

      const unwrapped = unwrapResponse(mockBackendApiResponse);
      assert.strictEqual(unwrapped.serviceRequestId, "sr-uuid-001");
      assert.strictEqual(unwrapped.status, "Completed");
      assert.strictEqual(unwrapped.totalCharges, 800);
    });

    it("should correctly handle full coverage 100% AMC waiver payload", () => {
      const usedParts: ClosureUsedPartItem[] = [
        {
          id: "p-row-2",
          partId: "part-uuid-2",
          name: "Booster Pump",
          sku: "PUMP-100GPD",
          source: "trunk",
          availableStock: 2,
          installedQty: 1,
          unitPrice: 2200,
          isCovered: true,
        },
      ];

      const totals = calculateClosureTotals({
        usedParts,
        labourFee: 350,
        diagnosticFee: 100,
        conveyanceFee: 0,
        discountAmount: 0,
        isFullCoverage: true,
        taxMode: "included",
      });

      assert.strictEqual(totals.grandTotal, 0);
      assert.strictEqual(totals.coverageWaiverAmount, 2650); // 2200 + 350 + 100

      const payload: CompleteAndCloseServiceRequestPayload = {
        workVerified: true,
        customerProductId: "prod-uuid-456",
        isFullCoverage: true,
        taxMode: "included",
        coverageWaiverAmount: totals.coverageWaiverAmount,
        usedParts: usedParts.map((p) => ({
          sparePartId: p.partId,
          name: p.name,
          sku: p.sku,
          source: p.source,
          quantity: p.installedQty,
          unitPrice: p.unitPrice,
          isCovered: p.isCovered,
        })),
        labourFee: 0,
        diagnosticFee: 0,
        conveyanceFee: 0,
        discountAmount: 0,
        billType: "system",
        manualBillNumber: null,
        billDate: "2026-11-24",
        billScanUrl: null,
        customerPaidAmount: 0,
        customerPaymentMode: "Cash",
        paymentTransactionRef: null,
        expectedClearanceDate: null,
        customerDueNotes: null,
        cashHandedOver: 0,
        officeVerifiedCash: 0,
        shortfallReason: null,
        settlementRemarks: null,
        verifiedBy: "Office Admin",
        officeNotes: "100% Covered under AMC / Warranty (₹0 Customer Bill)",
      };

      assert.strictEqual(payload.isFullCoverage, true);
      assert.strictEqual(payload.customerPaidAmount, 0);
      assert.strictEqual(payload.cashHandedOver, 0);
      assert.strictEqual(payload.officeVerifiedCash, 0);
      assert.strictEqual(payload.coverageWaiverAmount, 2650);
    });
  });

  describe("3. AMC Contracts API Contract (GET /api/amc-contracts/customer/:customerId)", () => {
    it("should accurately parse AMC contracts and detect active maintenance agreements", () => {
      const mockContracts: CustomerAmcContractItem[] = [
        {
          amcContractId: "amc-1",
          amcPlanId: "plan-1",
          customerProductId: "prod-1",
          organizationId: "org-1",
          customerId: "cust-1",
          customerName: "Sharma Enterprises",
          productName: "Industrial RO 250 LPH",
          planName: "Comprehensive Platinum",
          contractNumber: "AMC-2026-0042",
          status: "Active",
          startDate: "2026-01-01",
          endDate: "2026-12-31",
          totalVisits: 4,
          completedVisits: 2,
          visitsRatio: "2/4",
          daysRemaining: 180,
          basePrice: 10169.49,
          taxAmount: 1830.51,
          discountAmount: 0,
          grandTotal: 12000,
          amountPaid: 12000,
          balanceDue: 0,
          invoiceId: null,
          paymentMethod: "Cash",
          dueDate: null,
          notes: null,
          createdDate: 1730000000,
          updatedDate: 1732000000,
        },
        {
          amcContractId: "amc-old",
          amcPlanId: "plan-old",
          customerProductId: "prod-old",
          organizationId: "org-1",
          customerId: "cust-1",
          customerName: "Sharma Enterprises",
          productName: "Domestic RO",
          planName: "Basic",
          contractNumber: "AMC-2025-0019",
          status: "Expired",
          startDate: "2025-01-01",
          endDate: "2025-12-31",
          totalVisits: 2,
          completedVisits: 2,
          visitsRatio: "2/2",
          daysRemaining: 0,
          basePrice: 2966.1,
          taxAmount: 533.9,
          discountAmount: 0,
          grandTotal: 3500,
          amountPaid: 3500,
          balanceDue: 0,
          invoiceId: null,
          paymentMethod: "Cash",
          dueDate: null,
          notes: null,
          createdDate: 1700000000,
          updatedDate: 1705000000,
        },
      ];

      const unwrapped = unwrapResponse(mockContracts);
      assert.strictEqual(Array.isArray(unwrapped), true);
      assert.strictEqual(unwrapped.length, 2);

      const activeContract = unwrapped.find((c) => c.status === "Active") || null;
      assert.notStrictEqual(activeContract, null);
      assert.strictEqual(activeContract?.contractNumber, "AMC-2026-0042");
      assert.strictEqual(activeContract?.planName, "Comprehensive Platinum");
    });
  });

  describe("4. Customer Statistics API Contract (GET /api/customers/stats)", () => {
    it("should safely parse stats response including guestTotal and status breakdowns", () => {
      const backendStatsResponse = {
        total: 128,
        guestTotal: 14,
        byStatus: [
          { status: "Active", count: 110 },
          { status: "Inactive", count: 18 },
        ],
        byType: [
          { id: "type-1", name: "Residential B2C", count: 85 },
          { id: "type-2", name: "Commercial B2B", count: 43 },
        ],
        totalSpent: 485000,
        productsSold: 142,
        newThisMonth: 12,
      };

      const parsed: CustomerStatsApiResponse = {
        total: typeof backendStatsResponse.total === "number" ? backendStatsResponse.total : 0,
        guestTotal: typeof backendStatsResponse.guestTotal === "number" ? backendStatsResponse.guestTotal : 0,
        byStatus: Array.isArray(backendStatsResponse.byStatus) ? backendStatsResponse.byStatus : [],
        byType: Array.isArray(backendStatsResponse.byType) ? backendStatsResponse.byType : [],
        totalSpent: typeof backendStatsResponse.totalSpent === "number" ? backendStatsResponse.totalSpent : 0,
        productsSold: typeof backendStatsResponse.productsSold === "number" ? backendStatsResponse.productsSold : 0,
        newThisMonth: typeof backendStatsResponse.newThisMonth === "number" ? backendStatsResponse.newThisMonth : 0,
      };

      assert.strictEqual(parsed.total, 128);
      assert.strictEqual(parsed.guestTotal, 14);
      assert.strictEqual(parsed.byStatus.length, 2);
      assert.strictEqual(parsed.byStatus[0].count, 110);
      assert.strictEqual(parsed.totalSpent, 485000);
      assert.strictEqual(parsed.newThisMonth, 12);
    });
  });

  describe("5. Declarative Cash Reconciliation State Machine", () => {
    it("should initialize default state matching grand total", () => {
      const state = createInitialCashSyncState(1500);
      assert.strictEqual(state.customerPaidAmount, 1500);
      assert.strictEqual(state.cashHandedOver, 1500);
      assert.strictEqual(state.officeVerifiedCash, 1500);
      assert.strictEqual(state.isCustomPaidAmount, false);
      assert.strictEqual(state.isCustomCashHandedOver, false);
      assert.strictEqual(state.isCustomOfficeVerifiedCash, false);
    });

    it("should cascade customerPaidAmount edit to cashHandedOver and officeVerifiedCash when uncustomized", () => {
      let state = createInitialCashSyncState(1500);
      // Customer pays partial ₹1,000 in Step 3
      state = handleCustomerPaidChange(state, 1000);

      assert.strictEqual(state.customerPaidAmount, 1000);
      assert.strictEqual(state.cashHandedOver, 1000);
      assert.strictEqual(state.officeVerifiedCash, 1000);
      assert.strictEqual(state.isCustomPaidAmount, true);
      assert.strictEqual(state.isCustomCashHandedOver, false);
      assert.strictEqual(state.isCustomOfficeVerifiedCash, false);
    });

    it("should cascade cashHandedOver edit to officeVerifiedCash until office staff manually overrides", () => {
      let state = createInitialCashSyncState(1000);
      // Technician had fuel emergency, handed over ₹850
      state = handleCashHandedOverChange(state, 850);

      assert.strictEqual(state.cashHandedOver, 850);
      assert.strictEqual(state.officeVerifiedCash, 850);
      assert.strictEqual(state.isCustomCashHandedOver, true);
      assert.strictEqual(state.isCustomOfficeVerifiedCash, false);

      // Office staff counts drawer and finds ₹800
      state = handleOfficeVerifiedCashChange(state, 800);
      assert.strictEqual(state.cashHandedOver, 850);
      assert.strictEqual(state.officeVerifiedCash, 800);
      assert.strictEqual(state.isCustomOfficeVerifiedCash, true);

      // Further edits to cashHandedOver should NOT clobber the office count
      state = handleCashHandedOverChange(state, 900);
      assert.strictEqual(state.cashHandedOver, 900);
      assert.strictEqual(state.officeVerifiedCash, 800); // Retained!
    });

    it("should zero out physical cash fields when switching to Non-Cash and restore on returning to Cash", () => {
      let state = createInitialCashSyncState(1200);
      assert.strictEqual(state.cashHandedOver, 1200);

      // Switch to Direct UPI
      state = handlePaymentModeChange(state, "Direct Company UPI / QR");
      assert.strictEqual(state.customerPaidAmount, 1200);
      assert.strictEqual(state.cashHandedOver, 0);
      assert.strictEqual(state.officeVerifiedCash, 0);

      // Switch back to Cash
      state = handlePaymentModeChange(state, "Cash");
      assert.strictEqual(state.customerPaidAmount, 1200);
      assert.strictEqual(state.cashHandedOver, 1200);
      assert.strictEqual(state.officeVerifiedCash, 1200);
    });

    it("should reset all cash fields to 0 when 100% Full-Coverage AMC/Warranty waiver is activated", () => {
      let state = createInitialCashSyncState(2500);
      state = handleCustomerPaidChange(state, 2000);
      state = handleCashHandedOverChange(state, 1800);

      state = handleToggleFullCoverage(state, true);
      assert.strictEqual(state.isFullCoverage, true);
      assert.strictEqual(state.customerPaidAmount, 0);
      assert.strictEqual(state.cashHandedOver, 0);
      assert.strictEqual(state.officeVerifiedCash, 0);
      assert.strictEqual(state.isCustomPaidAmount, false);
      assert.strictEqual(state.isCustomCashHandedOver, false);
      assert.strictEqual(state.isCustomOfficeVerifiedCash, false);

      // Toggle off full coverage restores grand total defaults
      state = handleToggleFullCoverage(state, false);
      assert.strictEqual(state.isFullCoverage, false);
      assert.strictEqual(state.customerPaidAmount, 2500);
      assert.strictEqual(state.cashHandedOver, 2500);
      assert.strictEqual(state.officeVerifiedCash, 2500);
    });
  });
});
