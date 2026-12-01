import { describe, it } from "node:test";
import assert from "node:assert";
import {
  isUuid,
  toPaise,
  fromPaise,
  getCanonicalInvoiceId,
  distributePaymentFIFO,
  computeAllocationSummary,
  computeInvoiceBalanceAndStatus,
  resolveDatePresetBounds,
  formatInrAmount,
  buildCollectModalTarget,
  type DueAllocationTarget,
} from "./payment-calculations.ts";
import { ApiError } from "../../../services/api/api-error.ts";

describe("Frontend Payment Calculations & Error Contracts (PR #88)", () => {
  const invUuid1 = "11111111-1111-4111-8111-111111111111";
  const invUuid2 = "22222222-2222-4222-8222-222222222222";
  const invUuid3 = "33333333-3333-4333-8333-333333333333";

  const sampleInvoices: DueAllocationTarget[] = [
    { id: "INV-001", rawInvoiceId: invUuid1, balanceDue: 1000.5 },
    { id: "INV-002", rawInvoiceId: invUuid2, balanceDue: 2000.25 },
    { id: "INV-003", rawInvoiceId: invUuid3, balanceDue: 500 },
  ];

  describe("1. Canonical Invoice ID & UUID Validation", () => {
    it("should prefer rawInvoiceId UUID over display invoice number", () => {
      assert.strictEqual(getCanonicalInvoiceId(sampleInvoices[0]), invUuid1);
      assert.strictEqual(
        isUuid(getCanonicalInvoiceId(sampleInvoices[0])),
        true,
      );
    });

    it("should reject non-UUID invoice numbers like INV-001", () => {
      const localOnly: DueAllocationTarget = {
        id: "INV-LOCAL-1",
        balanceDue: 500,
      };
      assert.strictEqual(getCanonicalInvoiceId(localOnly), "INV-LOCAL-1");
      assert.strictEqual(isUuid(getCanonicalInvoiceId(localOnly)), false);
    });
  });

  describe("2. Integer-Paise Precision & FIFO Distribution", () => {
    it("should eliminate floating-point drift on decimal additions (0.1 + 0.2 = 0.3)", () => {
      const paise = toPaise(0.1) + toPaise(0.2);
      assert.strictEqual(paise, 30);
      assert.strictEqual(fromPaise(paise), 0.3);
    });

    it("should distribute lump-sum FIFO across active selected invoices and skip unchecked rows", () => {
      const allocations = distributePaymentFIFO(1250.75, sampleInvoices, [
        invUuid1,
        invUuid3,
      ]);
      assert.deepStrictEqual(allocations, {
        [invUuid1]: 1000.5,
        [invUuid2]: 0,
        [invUuid3]: 250.25,
      });
    });
  });

  describe("3. Single vs Consolidated Allocation Summary, Advance Credit & Next Promised Date", () => {
    it("should require Next Promised Payment Date when partial payment leaves balance remaining", () => {
      const summary = computeAllocationSummary({
        mode: "single",
        totalAmountInput: 400,
        pendingInvoices: sampleInvoices,
        selectedInvoiceId: invUuid1,
        allocations: { [invUuid1]: 400 },
        allowUnallocatedAdvance: false,
      });

      assert.strictEqual(summary.normalizedTotalAmount, 400);
      assert.strictEqual(summary.unallocatedPaise, 0);
      assert.strictEqual(summary.hasBlockedUnallocated, false);
      assert.strictEqual(summary.remainingDuePaise, 60050);
      assert.strictEqual(summary.requiresNextPromisedDate, true);
    });

    it("should hide Next Promised Payment Date when selected invoice balance is fully cleared", () => {
      const summary = computeAllocationSummary({
        mode: "single",
        totalAmountInput: 1000.5,
        pendingInvoices: sampleInvoices,
        selectedInvoiceId: invUuid1,
        allocations: { [invUuid1]: 1000.5 },
        allowUnallocatedAdvance: false,
      });

      assert.strictEqual(summary.remainingDuePaise, 0);
      assert.strictEqual(summary.requiresNextPromisedDate, false);
      assert.strictEqual(summary.hasBlockedUnallocated, false);
    });

    it("should block unallocated overpayment by default in single-invoice mode until advance opt-in is enabled", () => {
      const blocked = computeAllocationSummary({
        mode: "single",
        totalAmountInput: 1500,
        pendingInvoices: sampleInvoices,
        selectedInvoiceId: invUuid1,
        allocations: { [invUuid1]: 1000.5 },
        allowUnallocatedAdvance: false,
      });

      assert.strictEqual(blocked.unallocatedAmount, 499.5);
      assert.strictEqual(blocked.hasBlockedUnallocated, true);
      assert.strictEqual(blocked.requiresNextPromisedDate, false);

      const allowed = computeAllocationSummary({
        mode: "single",
        totalAmountInput: 1500,
        pendingInvoices: sampleInvoices,
        selectedInvoiceId: invUuid1,
        allocations: { [invUuid1]: 1000.5 },
        allowUnallocatedAdvance: true,
      });

      assert.strictEqual(allowed.hasBlockedUnallocated, false);
      assert.strictEqual(allowed.unallocatedAmount, 499.5);
    });
  });

  describe("4. Due Invoice Status & Balance Normalization", () => {
    it("should display Partially Paid when paid > 0 and balance > 0 even if raw status lags as Partial/Pending", () => {
      const res = computeInvoiceBalanceAndStatus(1000.5, 400.25, "Partial");
      assert.strictEqual(res.balance, 600.25);
      assert.strictEqual(res.isCleared, false);
      assert.strictEqual(res.displayStatus, "Partially Paid");
    });

    it("should derive Received from zero balance even when raw status is stale (Pending / Partially Paid / Overdue)", () => {
      for (const staleStatus of [
        "Paid",
        "Settled",
        "Pending",
        "Partially Paid",
        "Overdue",
      ]) {
        const res = computeInvoiceBalanceAndStatus(1000.5, 1000.5, staleStatus);
        assert.strictEqual(res.balance, 0);
        assert.strictEqual(res.isCleared, true);
        assert.strictEqual(res.displayStatus, "Received");
      }
    });

    it("should not mark Cancelled or Void zero-balance invoices as Received", () => {
      const cancelled = computeInvoiceBalanceAndStatus(0, 0, "Cancelled");
      assert.strictEqual(cancelled.isCleared, false);
      assert.strictEqual(cancelled.displayStatus, "Cancelled");
    });

    it("should not mark positive-balance invoices as Received even when raw status is stale Paid", () => {
      const unpaid = computeInvoiceBalanceAndStatus(1000, 0, "Paid");
      assert.strictEqual(unpaid.balance, 1000);
      assert.strictEqual(unpaid.isCleared, false);
      assert.strictEqual(unpaid.displayStatus, "Pending");

      const partial = computeInvoiceBalanceAndStatus(1000, 300, "Paid");
      assert.strictEqual(partial.balance, 700);
      assert.strictEqual(partial.isCleared, false);
      assert.strictEqual(partial.displayStatus, "Partially Paid");
    });

    it("should preserve Overdue badge when invoice is marked Overdue with balance remaining", () => {
      const overdue = computeInvoiceBalanceAndStatus(1500, 500, "Overdue");
      assert.strictEqual(overdue.balance, 1000);
      assert.strictEqual(overdue.isCleared, false);
      assert.strictEqual(overdue.displayStatus, "Overdue");
    });
  });

  describe("5. ApiError 404 vs Backend/Network Outage Distinction", () => {
    it("should identify 404 ApiError as not-found while treating 500/network errors as retryable failures", () => {
      const notFound = new ApiError(
        "Payment receipt not found",
        404,
        "HTTP_404",
      );
      const serverErr = new ApiError("Internal Server Error", 500, "HTTP_500");
      const networkErr = new ApiError("Failed to fetch", 500, "NETWORK_ERROR");

      assert.strictEqual(
        ApiError.isApiError(notFound) && notFound.status === 404,
        true,
      );
      assert.strictEqual(
        ApiError.isApiError(serverErr) && serverErr.status === 404,
        false,
      );
      assert.strictEqual(
        ApiError.isApiError(networkErr) && networkErr.status === 404,
        false,
      );
    });
  });

  describe("6. Multi-Invoice FIFO Clearance Across Registered & Walk-In Dues", () => {
    it("should allocate partial payment across multiple UUID invoices and require next promised date", () => {
      const allocs = distributePaymentFIFO(1500, sampleInvoices, [
        invUuid1,
        invUuid2,
        invUuid3,
      ]);
      assert.deepStrictEqual(allocs, {
        [invUuid1]: 1000.5,
        [invUuid2]: 499.5,
        [invUuid3]: 0,
      });

      const summary = computeAllocationSummary({
        mode: "consolidated",
        totalAmountInput: 1500,
        pendingInvoices: sampleInvoices,
        selectedInvoiceId: "",
        allocations: allocs,
        allowUnallocatedAdvance: false,
      });

      assert.strictEqual(summary.totalAllocated, 1500);
      assert.strictEqual(summary.unallocatedPaise, 0);
      assert.strictEqual(summary.remainingDuePaise, 200075);
      assert.strictEqual(summary.requiresNextPromisedDate, true);
    });
  });

  describe("7. Unified Ledger Date Presets, Formatting & Collect Target Builders", () => {
    it("should resolve localized YYYY-MM-DD bounds for presets accurately across month boundaries", () => {
      const wednesday = new Date(2026, 11, 2, 14, 30, 0); // 2026-12-02 (Wednesday)
      assert.deepStrictEqual(
        resolveDatePresetBounds("all", undefined, undefined, wednesday),
        {},
      );
      assert.deepStrictEqual(
        resolveDatePresetBounds("today", undefined, undefined, wednesday),
        {
          fromDate: "2026-12-02",
          toDate: "2026-12-02",
        },
      );
      assert.deepStrictEqual(
        resolveDatePresetBounds("this_week", undefined, undefined, wednesday),
        {
          fromDate: "2026-11-30",
          toDate: "2026-12-02",
        },
      );
      assert.deepStrictEqual(
        resolveDatePresetBounds("this_month", undefined, undefined, wednesday),
        {
          fromDate: "2026-12-01",
          toDate: "2026-12-02",
        },
      );
      assert.deepStrictEqual(
        resolveDatePresetBounds("last_month", undefined, undefined, wednesday),
        {
          fromDate: "2026-11-01",
          toDate: "2026-11-30",
        },
      );
      assert.deepStrictEqual(
        resolveDatePresetBounds(
          "custom",
          "2026-10-01",
          "2026-10-15",
          wednesday,
        ),
        { fromDate: "2026-10-01", toDate: "2026-10-15" },
      );
    });

    it("should format INR values without float noise and map pending due rows for CollectPaymentModal", () => {
      assert.strictEqual(formatInrAmount(1200.5), "₹1,200.50");
      assert.strictEqual(formatInrAmount(5000), "₹5,000");
      assert.strictEqual(formatInrAmount(-590), "-₹590");
      assert.strictEqual(formatInrAmount(-590.5, true), "-₹590.50");

      const target = buildCollectModalTarget({
        partyId: null,
        partyKey: "walkin::9876543210::guest",
        partyName: "Guest Buyer",
        partyPhone: "9876543210",
        documentId: invUuid1,
        documentNumber: "INV-0099",
        category: "Service Booking",
        originalAmount: 1500,
        paidAmount: 500,
        outstandingAmount: 1000,
        dueDate: 1796169600,
      });

      assert.strictEqual(target.customer.id, null);
      assert.strictEqual(
        target.customer.ledgerKey,
        "walkin::9876543210::guest",
      );
      assert.strictEqual(target.preselectedInvoiceId, invUuid1);
      assert.strictEqual(target.invoices[0].rawInvoiceId, invUuid1);
      assert.strictEqual(target.invoices[0].balanceDue, 1000);
      assert.ok(
        typeof target.invoices[0].dueDate === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(target.invoices[0].dueDate),
      );
    });
  });
});
