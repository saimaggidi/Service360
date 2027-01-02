import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { chunkRowsForModule, detectMigrationModule } from "./zip-migration.utils.ts";

describe("zip-migration.utils", () => {
  it("detects Customers CSV by generic and Servewell headers", () => {
    const res = detectMigrationModule("07_customers_master_clean.csv", [
      "Servewell_Key",
      "Customer Full Name",
      "Phone Number",
      "Zone",
      "Main Area",
    ]);
    assert.equal(res.key, "customers");
  });

  it("detects AMC / Warranty / Equipment CSV", () => {
    const res = detectMigrationModule("08_customer_contracts_amc_warranty.csv", [
      "Servewell_Customer_Key",
      "Product Name",
      "Vyavastha Module Type",
      "Recommended Plan",
    ]);
    assert.equal(res.key, "amc_contracts");
  });

  it("distinguishes Opening Dues from Service History using filename", () => {
    const headers = ["Calls Ref.", "Call Reg. Date", "Total Amt", "Balance Amt"];
    assert.equal(detectMigrationModule("11_due_payments_and_balances.csv", headers).key, "opening_dues");
    assert.equal(detectMigrationModule("09_due_payments.csv", headers).key, "opening_dues");
    assert.equal(detectMigrationModule("10_service_history_calls_archive.csv", headers).key, "service_history");
    assert.equal(detectMigrationModule("11_service_history_part1.csv", headers).key, "service_history");
  });

  it("detects Service Reminders CSV", () => {
    const res = detectMigrationModule("12_upcoming_service_reminders.csv", [
      "Customer Name",
      "Contract Type",
      "Next Due Date",
      "Service Count",
    ]);
    assert.equal(res.key, "service_reminders");
  });

  it("detects Historical Invoices CSV and ignores quarantine logs", () => {
    assert.equal(
      detectMigrationModule("13_billing_invoices_clean.csv", ["Invoice No.", "Invoice Date", "NET Total"]).key,
      "historical_invoices",
    );
    const q = detectMigrationModule("09_review_quarantine_and_anomalies.csv", ["Reason"]);
    assert.equal(q.key, null);
    assert.ok(q.reason?.includes("Review"));
  });

  it("detects Payment Receipts and flags Installment Dues", () => {
    assert.equal(
      detectMigrationModule("14_payment_receipts_pilot.csv", ["Paid Date", "Receipt No.", "Paid Amount"]).key,
      "payment_receipts",
    );
    const inst = detectMigrationModule("15_installment_dues.csv", ["Customer Name", "Amount"]);
    assert.equal(inst.key, null);
    assert.ok(inst.reason?.toLowerCase().includes("installment"));
  });

  it("keeps multi-line historical invoices together when chunking", () => {
    const rows = [
      { invoiceNo: "INV-1", invoiceDate: "2025-01-01", total: "100" },
      { invoiceNo: "INV-1", invoiceDate: "2025-01-01", total: "200" },
      { invoiceNo: "INV-2", invoiceDate: "2025-01-02", total: "300" },
    ];
    const chunks = chunkRowsForModule("historical_invoices", rows, 2);
    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].length, 2);
    assert.equal(chunks[0][0].invoiceNo, "INV-1");
    assert.equal(chunks[0][1].invoiceNo, "INV-1");
    assert.equal(chunks[1].length, 1);
    assert.equal(chunks[1][0].invoiceNo, "INV-2");
  });
});
