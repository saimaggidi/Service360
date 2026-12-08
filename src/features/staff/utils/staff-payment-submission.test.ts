import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { StaffCashSubmissionItem } from "../services/staff.service.ts";
import { computeStaffFifoAllocations } from "./staff-payment-submission.ts";

function makeSubmissionItem(
  overrides: Partial<StaffCashSubmissionItem> & { serviceRequestId: string },
): StaffCashSubmissionItem {
  return {
    requestNumber: "SR-001",
    invoiceId: "inv-1",
    invoiceNumber: "INV-001",
    serviceDate: "2026-12-08",
    closureTimestamp: 1000,
    customerId: "cust-1",
    customerName: "Test Customer",
    customerPhone: "9999999999",
    paymentMode: "Cash",
    invoiceTotal: 1000,
    collectedAmount: 1000,
    submittedAmount: 0,
    pendingAmount: 1000,
    status: "Pending",
    shortfallReason: null,
    settlementNotes: null,
    ...overrides,
  };
}

describe("computeStaffFifoAllocations", () => {
  it("filters out settled items and allocates oldest-first (FIFO) across partial and full invoices", () => {
    const items: StaffCashSubmissionItem[] = [
      makeSubmissionItem({
        serviceRequestId: "sr-newer",
        invoiceNumber: "INV-003",
        closureTimestamp: 3000,
        pendingAmount: 800,
      }),
      makeSubmissionItem({
        serviceRequestId: "sr-already-settled",
        invoiceNumber: "INV-001",
        closureTimestamp: 1000,
        pendingAmount: 0,
        status: "Settled",
      }),
      makeSubmissionItem({
        serviceRequestId: "sr-oldest",
        invoiceNumber: "INV-002",
        closureTimestamp: 2000,
        pendingAmount: 500,
      }),
    ];

    const result = computeStaffFifoAllocations(items, 900);

    assert.equal(result.length, 2);
    assert.equal(result[0].serviceRequestId, "sr-oldest");
    assert.equal(result[0].appliedAmount, 500);
    assert.equal(result[0].afterPending, 0);

    assert.equal(result[1].serviceRequestId, "sr-newer");
    assert.equal(result[1].appliedAmount, 400);
    assert.equal(result[1].afterPending, 400);
  });

  it("caps allocations at total pending when submitTotal exceeds pending amounts", () => {
    const items: StaffCashSubmissionItem[] = [
      makeSubmissionItem({
        serviceRequestId: "sr-1",
        closureTimestamp: 1000,
        pendingAmount: 350,
      }),
    ];

    const result = computeStaffFifoAllocations(items, 1000);
    assert.equal(result[0].appliedAmount, 350);
    assert.equal(result[0].afterPending, 0);
  });

  it("handles zero or negative submitTotal without negative allocations", () => {
    const items: StaffCashSubmissionItem[] = [
      makeSubmissionItem({
        serviceRequestId: "sr-1",
        closureTimestamp: 1000,
        pendingAmount: 600,
      }),
    ];

    const result = computeStaffFifoAllocations(items, -50);
    assert.equal(result[0].appliedAmount, 0);
    assert.equal(result[0].afterPending, 600);
  });
});
