import React, { useCallback, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, Loader2, Receipt, History, Calendar, RotateCw, User, ArrowUpRight } from 'lucide-react';
import { formatDisplayDate } from '@/lib/date-utils';
import { paymentService } from '../services/payment.service';
import { PaymentReceiptModal } from './PaymentReceiptModal';
import type { InvoicePaymentHistoryItem } from '@/types/payment.types';

interface InvoicePaymentHistoryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: string;
  invoiceNumber: string;
}

export const InvoicePaymentHistoryDrawer: React.FC<InvoicePaymentHistoryDrawerProps> = ({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
}) => {
  const [history, setHistory] = useState<InvoicePaymentHistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedReceiptNumber, setSelectedReceiptNumber] = useState<string | null>(null);

  const loadHistory = useCallback((targetId: string) => {
    setLoading(true);
    setError(null);
    paymentService
      .getInvoicePaymentHistory(targetId)
      .then((items) => {
        setHistory(items);
      })
      .catch((err: unknown) => {
        setHistory([]);
        setError(err instanceof Error ? err.message : 'Unable to reach server while loading payment history.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (open && invoiceId) {
      loadHistory(invoiceId);
    } else {
      setHistory([]);
      setError(null);
    }
  }, [open, invoiceId, loadHistory]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl max-h-[88dvh] sm:max-h-[85dvh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader className="pb-3 border-b">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                <History className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Payment History & Receipts
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  Invoice <span className="font-mono font-bold text-foreground">{invoiceNumber}</span>
                </p>
              </div>
            </div>
          </DialogHeader>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-xs font-medium">Fetching payment ledger records...</span>
            </div>
          ) : error ? (
            <div className="py-14 flex flex-col items-center justify-center gap-3 text-center">
              <AlertCircle className="h-8 w-8 text-destructive" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-destructive">Failed to load payment history</p>
                <p className="text-xs text-muted-foreground max-w-sm">{error}</p>
              </div>
              {invoiceId && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1.5 cursor-pointer"
                  onClick={() => loadHistory(invoiceId)}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              )}
            </div>
          ) : history.length === 0 ? (
            <div className="py-14 text-center text-xs text-muted-foreground space-y-2">
              <Receipt className="h-8 w-8 mx-auto text-muted-foreground/50" />
              <p>No payment collections recorded against this invoice yet.</p>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Total Payment Transactions ({history.length})
              </div>

              <div className="space-y-2.5">
                {history.map((item) => (
                  <div
                    key={item.allocationId}
                    className="p-3.5 bg-muted/30 hover:bg-muted/50 border border-border/80 rounded-xl transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-primary">{item.receiptNumber}</span>
                        <Badge variant="outline" className="text-[10px] font-semibold">
                          {item.paymentMode}
                        </Badge>
                        {item.status === 'Reversed' && (
                          <Badge variant="destructive" className="text-[10px] font-bold">
                            Reversed
                          </Badge>
                        )}
                      </div>
                      <span className={`text-sm font-bold ${item.status === 'Reversed' ? 'line-through text-muted-foreground' : 'text-emerald-600'}`}>
                        â‚¹{item.allocatedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    {item.status === 'Reversed' && item.reversalReason && (
                      <div className="text-[11px] text-destructive bg-destructive/10 px-2.5 py-1 rounded border border-destructive/20">
                        Reversal Reason: {item.reversalReason}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/40">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3 w-3" />
                        {formatDisplayDate(item.paymentDate)}
                      </div>
                      {item.collectedByName && (
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {item.collectedByName}
                        </div>
                      )}
                    </div>

                    {item.transactionReference && (
                      <div className="text-[11px] text-muted-foreground">
                        Ref: <span className="font-mono text-foreground">{item.transactionReference}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-muted-foreground">
                        Balance after: <strong>â‚¹{item.newBalanceDue.toLocaleString('en-IN')}</strong>
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs font-bold gap-1 text-primary hover:text-primary cursor-pointer p-0"
                        onClick={() => setSelectedReceiptNumber(item.receiptNumber)}
                      >
                        View Official Receipt
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Official Receipt Viewer Modal */}
      {selectedReceiptNumber && (
        <PaymentReceiptModal
          open={!!selectedReceiptNumber}
          onOpenChange={(op) => !op && setSelectedReceiptNumber(null)}
          receiptNumberOrId={selectedReceiptNumber}
        />
      )}
    </>
  );
};

