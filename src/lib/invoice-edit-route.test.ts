import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getTransactionEditRoute } from "./invoice-edit-route.ts";

describe("getTransactionEditRoute", () => {
  it("returns null for Service Payment transactions so they open the Service Closure modal instead of Edit Sales Invoice", () => {
    assert.equal(
      getTransactionEditRoute({
        id: "ip-1",
        sourceModule: "invoice_payment",
        documentType: "invoice",
        documentId: "inv-1",
        category: "Service Payment",
        moduleGroup: "service",
      }),
      null,
    );

    assert.equal(
      getTransactionEditRoute({
        id: "ip-2",
        sourceModule: "invoice_payment",
        documentType: "invoice",
        documentId: "inv-2",
        moduleGroup: "service",
      }),
      null,
    );
  });

  it("routes purchase order payments to /purchase/new in edit mode", () => {
    assert.deepEqual(
      getTransactionEditRoute({
        id: "po-pay-1",
        sourceModule: "purchase_order_payment",
        documentType: "purchase_order",
        documentId: "po-1",
      }),
      {
        to: "/purchase/new",
        search: { editId: "po-1" },
        label: "Edit Purchase Order",
      },
    );
  });

  it("routes expenses and credit notes to their respective edit routes", () => {
    assert.deepEqual(
      getTransactionEditRoute({
        id: "exp-1",
        sourceModule: "expense",
        documentType: "expense",
        documentId: "exp-1",
      }),
      {
        to: "/expenses",
        search: { editId: "exp-1" },
        label: "Edit Expense",
      },
    );

    assert.deepEqual(
      getTransactionEditRoute({
        id: "cn-1",
        sourceModule: "credit_note",
        documentType: "credit_note",
        documentId: "cn-1",
      }),
      {
        to: "/credit-notes",
        search: { editId: "cn-1" },
        label: "Edit Credit Note",
      },
    );
  });

  it("routes non-service sales and invoice payments to /billing/new in edit mode", () => {
    assert.deepEqual(
      getTransactionEditRoute({
        id: "so-pay-1",
        sourceModule: "sales_order_payment",
        documentType: "invoice",
        documentId: "so-1",
        category: "Sale Payment",
        moduleGroup: "sales",
      }),
      {
        to: "/billing/new",
        search: { editId: "so-1" },
        label: "Edit Sales Invoice",
      },
    );
  });
});
