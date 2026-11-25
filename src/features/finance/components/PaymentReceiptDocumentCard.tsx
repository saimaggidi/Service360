import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle2, AlertTriangle, Receipt, Calendar, User, Phone, MapPin, Building, CreditCard } from 'lucide-react';
import { formatDisplayDate } from '@/lib/date-utils';
import { numberToWordsINR } from '@/utils/number-to-words';
import type { PaymentReceiptData } from '@/types/payment.types';

interface PaymentReceiptDocumentCardProps {
  receipt: PaymentReceiptData;
}

export const PaymentReceiptDocumentCard: React.FC<PaymentReceiptDocumentCardProps> = ({ receipt }) => {
  const { transaction: tx, allocations, customer } = receipt;

  return (
    <div className="bg-background text-foreground border border-border/80 rounded-xl p-6 sm:p-8 max-w-3xl mx-auto shadow-sm print:border-none print:shadow-none print:p-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xl print:border print:border-primary">
            <Receipt className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">SERVICE 360</h2>
            <p className="text-xs text-muted-foreground">Official Payment Receipt & Voucher</p>
          </div>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase text-muted-foreground">Receipt No:</span>
            <span className="font-mono text-base font-bold text-primary tracking-wide">{tx.receiptNumber}</span>
          </div>
          <div className="flex items-center gap-2">
            {tx.status === 'Reversed' || tx.status === 'Cancelled' ? (
              <Badge variant="destructive" className="text-xs font-semibold gap-1">
                <AlertTriangle className="h-3 w-3" />
                {tx.status}
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-xs font-semibold gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {tx.status || 'Completed'}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDisplayDate(tx.paymentDate)}
            </span>
          </div>
        </div>
      </div>

      {/* Customer & Transaction Meta */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-border text-sm">
        {/* Customer Information */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" /> Customer Details
          </div>
          <div className="bg-muted/30 p-3.5 rounded-lg border border-border/60 space-y-1.5">
            <div className="font-bold text-foreground flex items-center gap-2">
              {customer?.name || tx.customerName}
              {customer?.code && (
                <Badge variant="secondary" className="text-[10px] font-mono px-1.5 py-0">
                  {customer.code}
                </Badge>
              )}
            </div>
            {(customer?.phone || tx.customerPhone) && (
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Phone className="h-3 w-3" /> {customer?.phone || tx.customerPhone}
              </div>
            )}
            {customer?.address && (
              <div className="text-xs text-muted-foreground flex items-start gap-1.5">
                <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                <span className="line-clamp-2">{customer.address}</span>
              </div>
            )}
            {customer?.gstin && (
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Building className="h-3 w-3" /> GSTIN: {customer.gstin}
              </div>
            )}
          </div>
        </div>

        {/* Payment Collection Details */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5" /> Collection Information
          </div>
          <div className="bg-muted/30 p-3.5 rounded-lg border border-border/60 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Payment Mode:</span>
              <span className="font-bold text-foreground px-2 py-0.5 bg-background rounded border border-border/60">
                {tx.paymentMode}
              </span>
            </div>
            {tx.transactionReference && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Transaction / Cheque Ref:</span>
                <span className="font-mono font-medium text-foreground">{tx.transactionReference}</span>
              </div>
            )}
            {tx.collectedByName && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Collected By:</span>
                <span className="font-medium text-foreground">{tx.collectedByName}</span>
              </div>
            )}
            {tx.nextPromisedDate && (
              <div className="flex justify-between items-center text-amber-700 dark:text-amber-300">
                <span>Next Promised Date:</span>
                <span className="font-semibold">{formatDisplayDate(tx.nextPromisedDate)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invoice Allocation Breakdown Table */}
      <div className="py-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Invoices Settled / Allocated ({allocations.length})
          </h3>
        </div>

        <div className="border border-border/80 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-border/80 font-semibold text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Invoice #</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Previous Due</th>
                <th className="py-2.5 px-3 text-right">Amount Paid</th>
                <th className="py-2.5 px-3 text-right">Remaining Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {allocations.map((alloc) => (
                <tr key={alloc.allocationId} className="hover:bg-muted/20">
                  <td className="py-2.5 px-3 font-mono font-bold text-primary">
                    {alloc.invoiceNumber || 'INV-UNKNOWN'}
                  </td>
                  <td className="py-2.5 px-3 text-muted-foreground">
                    {alloc.invoiceCategory || 'General'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium">
                    ₹{Number(alloc.previousBalanceDue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                    ₹{Number(alloc.allocatedAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium text-foreground">
                    {Number(alloc.newBalanceDue) <= 0 ? (
                      <span className="text-emerald-600 font-bold">Cleared (₹0.00)</span>
                    ) : (
                      <span>₹{Number(alloc.newBalanceDue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Total & Words Summary */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 mb-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Total Amount Received:
          </span>
          <span className={`text-2xl font-bold ${tx.status === 'Reversed' ? 'line-through text-muted-foreground' : 'text-primary'}`}>
            ₹{Number(tx.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>
        {Number(tx.unallocatedAmount || 0) > 0 && (
          <div className="flex flex-wrap gap-4 text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
            <span>Applied to Invoices: <strong>₹{Number(tx.allocatedAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
            <span>Customer Advance Credit: <strong>₹{Number(tx.unallocatedAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
          </div>
        )}
        <Separator className="bg-primary/10" />
        <div className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Amount in Words: </span>
          <span className="italic">{numberToWordsINR(Number(tx.totalAmount))}</span>
        </div>
      </div>

      {/* Reversal Banner */}
      {tx.status === 'Reversed' && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3.5 mb-6 text-xs text-destructive space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4" />
            Payment Reversed — Invoice Balances Restored
          </div>
          {tx.reversalReason && (
            <div>
              <span className="font-semibold">Reason: </span>
              {tx.reversalReason}
            </div>
          )}
        </div>
      )}

      {/* Notes */}
      {tx.notes && (
        <div className="text-xs text-muted-foreground border-l-2 border-primary/50 pl-3 py-1 mb-6">
          <span className="font-semibold text-foreground">Remarks: </span>
          {tx.notes}
        </div>
      )}

      {/* Footer / Signature Block */}
      <div className="pt-8 mt-6 border-t border-border grid grid-cols-2 gap-8 text-xs text-center text-muted-foreground">
        <div>
          <div className="h-12 border-b border-dashed border-border/80 mb-2"></div>
          <span>Customer Signature</span>
        </div>
        <div>
          <div className="h-12 border-b border-dashed border-border/80 mb-2"></div>
          <span>Authorized Signatory (Service 360)</span>
        </div>
      </div>
    </div>
  );
};
