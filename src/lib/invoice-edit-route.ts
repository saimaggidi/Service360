import type { OrgUnifiedTransaction } from "@/types/payment.types";

export interface EditRouteTarget {
  to: "/billing/new" | "/purchase/new" | "/expenses" | "/credit-notes";
  search: { editId: string };
  label: string;
}

/**
 * Maps a Unified Ledger / Day-Wise Cashbook transaction to its original
 * creation UI route in edit mode. Returns null for read-only ledger events
 * (e.g. refunds, referral payouts, sales returns) that do not have an edit form.
 */
export function getTransactionEditRoute(
  tx: Pick<OrgUnifiedTransaction, "sourceModule" | "documentType" | "documentId" | "id"> &
    Partial<Pick<OrgUnifiedTransaction, "category" | "moduleGroup">>,
): EditRouteTarget | null {
  const targetId = tx.documentId || tx.id;
  if (!targetId) return null;

  // Service Payments are permanently read-only and never directly editable.
  // Corrections are permitted only during Service Call Pending Approval.
  if (tx.category === "Service Payment" || tx.moduleGroup === "service") {
    return null;
  }

  if (tx.sourceModule === "purchase_order_payment" || tx.documentType === "purchase_order") {
    return {
      to: "/purchase/new",
      search: { editId: targetId },
      label: "Edit Purchase Order",
    };
  }

  if (tx.sourceModule === "expense" || tx.documentType === "expense") {
    return {
      to: "/expenses",
      search: { editId: targetId },
      label: "Edit Expense",
    };
  }

  if (tx.sourceModule === "credit_note" || tx.documentType === "credit_note") {
    return {
      to: "/credit-notes",
      search: { editId: targetId },
      label: "Edit Credit Note",
    };
  }

  if (
    tx.sourceModule === "sales_order_payment" ||
    tx.sourceModule === "invoice_payment" ||
    tx.sourceModule === "payment_transaction" ||
    tx.documentType === "invoice"
  ) {
    return {
      to: "/billing/new",
      search: { editId: targetId },
      label: "Edit Sales Invoice",
    };
  }

  return null;
}
