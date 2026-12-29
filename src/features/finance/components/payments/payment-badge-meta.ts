import type { StatusTone } from "@/components/data-primitives";
import type {
  NormalizedPaymentChannel,
  OrgPendingDueItem,
  OrgTransactionCategory,
  OrgTransactionSourceModule,
  OrgUnifiedTransaction,
} from "@/types/payment.types";

export const CATEGORY_TONE_MAP: Record<OrgTransactionCategory, StatusTone> = {
  "Sale Payment": "success",
  "Product Sale": "primary",
  "Service Payment": "info",
  "AMC Subscription": "info",
  "Due Collection": "primary",
  "Due Cleared": "success",
  "Advance Payment": "info",
  "Credit Note Advance": "warning",
  "Supplier Purchase": "warning",
  "Operating Expense": "destructive",
  "Customer Refund": "destructive",
  "Sales Return Refund": "destructive",
  "Referral Payout": "warning",
};

export const SOURCE_MODULE_LABEL: Record<OrgTransactionSourceModule, string> = {
  payment_transaction: "Receipt Collection",
  invoice_payment: "Invoice Settlement",
  sales_order_payment: "Sales Order Payment",
  credit_note: "Credit Note",
  purchase_order_payment: "Purchase Order",
  expense: "Expense Claim",
  customer_refund: "Advance Refund",
  sales_return: "Sales Return",
  referral_commission: "Referral Payout",
};

export const CHANNEL_COLOR_MAP: Record<NormalizedPaymentChannel, string> = {
  Cash: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
  UPI: "text-violet-600 bg-violet-500/10 border-violet-500/20",
  Card: "text-blue-600 bg-blue-500/10 border-blue-500/20",
  "Bank Transfer": "text-amber-600 bg-amber-500/10 border-amber-500/20",
  Cheque: "text-cyan-600 bg-cyan-500/10 border-cyan-500/20",
  Other: "text-slate-600 bg-slate-500/10 border-slate-500/20",
};

export const DUE_STATUS_TONE_MAP: Record<
  OrgPendingDueItem["status"],
  StatusTone
> = {
  Overdue: "destructive",
  Pending: "warning",
  "Partially Paid": "info",
  Settled: "success",
};

export const TX_STATUS_TONE_MAP: Record<
  OrgUnifiedTransaction["status"],
  StatusTone
> = {
  Completed: "success",
  Reversed: "destructive",
  Cancelled: "muted",
};

export function getCategoryTone(category: OrgTransactionCategory): StatusTone {
  return CATEGORY_TONE_MAP[category] || "muted";
}

export function getDueStatusTone(
  status: OrgPendingDueItem["status"],
): StatusTone {
  return DUE_STATUS_TONE_MAP[status] || "muted";
}

export function getTxStatusTone(
  status: OrgUnifiedTransaction["status"],
): StatusTone {
  return TX_STATUS_TONE_MAP[status] || "muted";
}

export function getSourceLabel(source: OrgTransactionSourceModule): string {
  return SOURCE_MODULE_LABEL[source] || source;
}

export function getCoverageBadgeClass(
  coverageType?: "AMC" | "Warranty" | null,
): string {
  if (coverageType === "AMC") {
    return "border-indigo-200 bg-indigo-50 text-indigo-700";
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

export function getCoverageBadgeLabel(
  coverageType?: "AMC" | "Warranty" | null,
): string | null {
  if (coverageType === "AMC") return "AMC Covered";
  if (coverageType === "Warranty") return "Warranty Covered";
  return null;
}
