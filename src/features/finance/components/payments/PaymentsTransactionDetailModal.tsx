import { Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  Printer,
  Receipt,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type { OrgUnifiedTransaction } from "@/types/payment.types";
import { formatInrAmount } from "../../utils/payment-calculations";

interface PaymentsTransactionDetailModalProps {
  transaction: OrgUnifiedTransaction | null;
  onClose: () => void;
  onOpenReceipt: (receiptNumberOrId: string) => void;
  onOpenServiceInvoice?: (tx: OrgUnifiedTransaction) => void;
}

const CATEGORY_TONE_MAP: Record<string, StatusTone> = {
  "Due Cleared": "success",
  "Sale Payment": "primary",
  "Product Sale": "primary",
  "Service Payment": "info",
  "AMC Subscription": "info",
  "Due Collection": "warning",
  "Advance Payment": "info",
  "Credit Note Advance": "info",
  "Supplier Purchase": "warning",
  "Operating Expense": "muted",
  "Customer Refund": "destructive",
  "Sales Return Refund": "destructive",
};

type DocRouteTarget =
  | { label: string; to: "/billing/$id"; params: { id: string } }
  | { label: string; to: "/purchase/$id"; params: { id: string } }
  | { label: string; to: "/credit-notes" }
  | { label: string; to: "/expenses" };

function resolveDocumentRoute(tx: OrgUnifiedTransaction): DocRouteTarget | null {
  if (tx.documentType === "invoice" || tx.documentType === "sales_return") {
    const target = tx.allocatedInvoiceNumbers[0] || tx.documentNumber;
    if (!target) return null;
    return {
      label: "Open Invoice",
      to: "/billing/$id",
      params: { id: target },
    };
  }
  if (
    tx.documentType === "receipt" &&
    tx.allocatedInvoiceNumbers.length === 1
  ) {
    return {
      label: `Open ${tx.allocatedInvoiceNumbers[0]}`,
      to: "/billing/$id",
      params: { id: tx.allocatedInvoiceNumbers[0] },
    };
  }
  if (tx.documentType === "purchase_order" && tx.documentId) {
    return {
      label: "Open Purchase Order",
      to: "/purchase/$id",
      params: { id: tx.documentId },
    };
  }
  if (tx.documentType === "credit_note" || tx.documentType === "refund") {
    return {
      label: "Open Credit Notes",
      to: "/credit-notes",
    };
  }
  if (tx.documentType === "expense") {
    return {
      label: "Open Expenses",
      to: "/expenses",
    };
  }
  return null;
}

export function PaymentsTransactionDetailModal({
  transaction,
  onClose,
  onOpenReceipt,
  onOpenServiceInvoice,
}: PaymentsTransactionDetailModalProps) {
  if (!transaction) return null;

  const isCredit = transaction.direction === "Credit";
  const isServicePayment =
    transaction.category === "Service Payment" ||
    Boolean(transaction.serviceRequestId);
  const canOpenServiceInvoice = Boolean(
    isServicePayment &&
      onOpenServiceInvoice &&
      (transaction.serviceRequestId || transaction.documentId),
  );
  const statusTone: StatusTone =
    transaction.status === "Completed"
      ? "success"
      : transaction.status === "Reversed"
        ? "destructive"
        : "muted";
  const categoryTone: StatusTone =
    CATEGORY_TONE_MAP[transaction.category] ?? "muted";
  const docRoute = resolveDocumentRoute(transaction);
  const canPrintReceipt =
    Boolean(transaction.receiptNumber) &&
    transaction.sourceModule === "payment_transaction";

  return (
    <Dialog
      open={Boolean(transaction)}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="sm:max-w-[540px] max-h-[88dvh] sm:max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-lg font-bold flex items-center gap-2 flex-wrap">
                <Receipt className="h-5 w-5 text-primary" />
                <span>Transaction Details</span>
                <Badge
                  variant="outline"
                  className="font-mono text-xs text-primary"
                >
                  {transaction.code}
                </Badge>
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs">
                Recorded on {formatDisplayDateTime(transaction.transactionDate)}
              </DialogDescription>
            </div>
            <StatusBadge tone={statusTone}>{transaction.status}</StatusBadge>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          {/* Primary Amount & Direction Banner */}
          <div
            className={cn(
              "rounded-xl border p-4 flex items-center justify-between gap-3",
              transaction.status !== "Completed"
                ? "bg-muted/40 border-border"
                : isCredit
                  ? "bg-emerald-500/5 border-emerald-500/20"
                  : "bg-destructive/5 border-destructive/20",
            )}
          >
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                {isCredit ? (
                  <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <ArrowUpRight className="h-3.5 w-3.5 text-destructive" />
                )}
                <span>
                  {isCredit ? "Money Inflow (Credit)" : "Money Outflow (Debit)"}
                </span>
              </div>
              <div
                className={cn(
                  "mt-1 text-2xl font-bold font-mono tracking-tight",
                  transaction.status !== "Completed"
                    ? "line-through text-muted-foreground"
                    : isCredit
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-destructive",
                )}
              >
                {isCredit ? "+" : "-"}
                {formatInrAmount(transaction.amount, true)}
              </div>
              {transaction.status !== "Completed" && (
                <div className="mt-1 flex items-center gap-1 text-[11px] text-destructive font-medium">
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Excluded from realized cashflow totals</span>
                </div>
              )}
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <StatusBadge tone={categoryTone}>
                {transaction.category}
              </StatusBadge>
              {transaction.isDueCleared && (
                <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Due Cleared ({transaction.clearedInvoicesCount || 1})
                </Badge>
              )}
            </div>
          </div>

          {/* Invoice & Payment Breakdown */}
          {(transaction.documentTotal !== undefined && transaction.documentTotal !== null) ||
          (transaction.remainingDue !== undefined && transaction.remainingDue !== null) ? (
            <div className="grid grid-cols-3 gap-3 rounded-lg border border-border/70 bg-background p-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  Invoice / Bill Total
                </div>
                <div className="mt-0.5 font-mono font-bold text-foreground">
                  {formatInrAmount(
                    transaction.documentTotal ?? transaction.amount,
                    true,
                  )}
                </div>
                {transaction.coverageType && (
                  <div
                    className={cn(
                      "mt-1 text-[10px] font-semibold",
                      transaction.coverageType === "AMC"
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-emerald-600 dark:text-emerald-400",
                    )}
                  >
                    {transaction.coverageType} Covered
                    {(transaction.coverageWaiverAmount ?? 0) > 0
                      ? ` · Value: ${formatInrAmount(transaction.coverageWaiverAmount ?? 0, true)}`
                      : ""}
                  </div>
                )}
                {transaction.complaintNumber && (
                  <div className="mt-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                    Complaint · {transaction.complaintNumber}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  Paid ({transaction.paymentMode})
                </div>
                <div className="mt-0.5 font-mono font-bold text-emerald-600">
                  {formatInrAmount(transaction.amount, true)}
                </div>
                {transaction.channelSplit && transaction.channelSplit.length > 0 && (
                  <div className="mt-0.5 text-[10px] font-mono text-muted-foreground">
                    {transaction.channelSplit
                      .map((part) => `${part.channel}: ${formatInrAmount(part.amount, true)}`)
                      .join(" · ")}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  Pending / Due
                </div>
                <div
                  className={cn(
                    "mt-0.5 font-mono font-bold",
                    (transaction.remainingDue ?? 0) > 0
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  {formatInrAmount(transaction.remainingDue ?? 0, true)}
                </div>
              </div>
            </div>
          ) : null}

          {/* Service Agent Cash Handover & Office Submission */}
          {isServicePayment && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  Service Done / Payment Updated
                </div>
                <div className="mt-0.5 font-semibold text-foreground">
                  {formatDisplayDate(
                    transaction.serviceCompletedDate || transaction.transactionDate,
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  Scheduled Date
                </div>
                <div className="mt-0.5 font-semibold text-foreground">
                  {transaction.serviceScheduledDate
                    ? formatDisplayDate(transaction.serviceScheduledDate)
                    : "—"}
                </div>
              </div>
            </div>
          )}

          {transaction.agentHandover && (
            <div
              className={cn(
                "rounded-xl border p-3.5 space-y-2.5 text-xs",
                transaction.agentHandover.remainingAmount > 0
                  ? "border-amber-500/40 bg-amber-500/5"
                  : "border-emerald-500/30 bg-emerald-500/5",
              )}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Agent Cash Handover &amp; Office Submission
                  </div>
                  <div className="text-xs font-bold text-foreground mt-0.5">
                    Service Agent: {transaction.agentHandover.technicianName}
                  </div>
                </div>
                <StatusBadge
                  tone={
                    transaction.agentHandover.remainingAmount > 0
                      ? "warning"
                      : "success"
                  }
                >
                  {transaction.agentHandover.remainingAmount > 0
                    ? "Pending Submission to Office"
                    : "Submitted to Office"}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/60 bg-background/80 p-2.5">
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                    Collected by Agent
                  </div>
                  <div className="mt-0.5 font-mono font-bold text-foreground">
                    {formatInrAmount(transaction.agentHandover.collectedAmount, true)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                    Submitted to Office
                  </div>
                  <div className="mt-0.5 font-mono font-bold text-emerald-600">
                    {formatInrAmount(transaction.agentHandover.submittedAmount, true)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                    Remaining to Submit
                  </div>
                  <div
                    className={cn(
                      "mt-0.5 font-mono font-bold",
                      transaction.agentHandover.remainingAmount > 0
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600",
                    )}
                  >
                    {formatInrAmount(transaction.agentHandover.remainingAmount, true)}
                  </div>
                </div>
              </div>

              {(transaction.agentHandover.shortfallReason ||
                transaction.agentHandover.settlementNotes) && (
                <div className="space-y-1 text-[11px] pt-0.5">
                  {transaction.agentHandover.shortfallReason && (
                    <div>
                      <span className="font-semibold text-muted-foreground">
                        Pending Reason:{" "}
                      </span>
                      <span className="font-medium text-foreground">
                        {transaction.agentHandover.shortfallReason}
                      </span>
                    </div>
                  )}
                  {transaction.agentHandover.settlementNotes && (
                    <div>
                      <span className="font-semibold text-muted-foreground">
                        Settlement Remarks:{" "}
                      </span>
                      <span className="text-foreground whitespace-pre-wrap">
                        {transaction.agentHandover.settlementNotes}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Core Audit Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/70 bg-muted/20 p-3.5">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                {transaction.partyType}
              </div>
              <div className="mt-0.5 font-semibold text-foreground flex items-center gap-1.5 flex-wrap">
                <span>{transaction.partyName}</span>
                {transaction.partyType === "Customer" &&
                  transaction.partyId && (
                    <Link
                      to="/customers/$id"
                      params={{ id: transaction.partyId }}
                      className="text-[11px] text-primary hover:underline inline-flex items-center gap-0.5"
                    >
                      Profile
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
              </div>
              {transaction.partyPhone && (
                <div className="text-xs text-muted-foreground font-mono mt-0.5">
                  {transaction.partyPhone}
                </div>
              )}
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                Payment Mode & Channel
              </div>
              <div className="mt-0.5 font-medium text-foreground">
                {transaction.paymentMode}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Channel:{" "}
                <span className="font-semibold text-foreground">
                  {transaction.channel}
                </span>
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                Document Reference
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-primary">
                {transaction.documentNumber}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                Gateway / UTR / Ref
              </div>
              <div className="mt-0.5 font-mono text-xs text-foreground">
                {transaction.referenceNo || "—"}
              </div>
            </div>
          </div>

          {/* Allocated Invoices list when consolidated */}
          {transaction.allocatedInvoiceNumbers.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-muted-foreground">
                Linked Invoices / Orders (
                {transaction.allocatedInvoiceNumbers.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {transaction.allocatedInvoiceNumbers.map((invNo) =>
                  canOpenServiceInvoice ? (
                    <button
                      key={invNo}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenServiceInvoice?.(transaction);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/5 px-2.5 py-1 text-xs font-mono font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      <FileText className="h-3 w-3" />
                      {invNo}
                    </button>
                  ) : (
                    <Link
                      key={invNo}
                      to="/billing/$id"
                      params={{ id: invNo }}
                      className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/5 px-2.5 py-1 text-xs font-mono font-semibold text-primary hover:bg-primary/10 transition-colors"
                    >
                      <FileText className="h-3 w-3" />
                      {invNo}
                    </Link>
                  ),
                )}
              </div>
            </div>
          )}

          {/* Remarks / Notes */}
          {transaction.remarks && (
            <div className="rounded-lg border border-border/70 bg-background p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                Remarks / Description
              </div>
              <p className="text-xs text-foreground leading-relaxed">
                {transaction.remarks}
              </p>
            </div>
          )}

          {/* Uploaded Bill / Receipt Attachment for Expenses */}
          {transaction.attachmentUrl && (
            <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>Attached Bill / Voucher</span>
                <a
                  href={transaction.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  Open full size
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <img
                src={transaction.attachmentUrl}
                alt={`Attachment for ${transaction.code}`}
                className="max-h-48 w-full object-contain rounded border bg-background p-1"
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 pt-2 border-t flex-wrap sm:justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            {canPrintReceipt && transaction.receiptNumber && (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  onOpenReceipt(transaction.receiptNumber || transaction.id)
                }
                className="gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Official Receipt
              </Button>
            )}
            {canOpenServiceInvoice ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenServiceInvoice?.(transaction);
                }}
                className="gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                Open Service Invoice
              </Button>
            ) : (
              docRoute && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  asChild
                  className="gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  {docRoute.to === "/billing/$id" || docRoute.to === "/purchase/$id" ? (
                    <Link to={docRoute.to} params={docRoute.params} onClick={onClose}>
                      <ExternalLink className="h-3.5 w-3.5" />
                      {docRoute.label}
                    </Link>
                  ) : (
                    <Link to={docRoute.to} onClick={onClose}>
                      <ExternalLink className="h-3.5 w-3.5" />
                      {docRoute.label}
                    </Link>
                  )}
                </Button>
              )
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="text-xs font-semibold cursor-pointer"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

