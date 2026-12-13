import React, { useCallback, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle, Loader2, Printer, RotateCw, X } from 'lucide-react';
import { PaymentReceiptDocumentCard } from './PaymentReceiptDocumentCard';
import { paymentService } from '../services/payment.service';
import type { PaymentReceiptData } from '@/types/payment.types';

interface PaymentReceiptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receiptNumberOrId?: string | null;
  initialData?: PaymentReceiptData | null;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  open,
  onOpenChange,
  receiptNumberOrId,
  initialData,
}) => {
  const [receiptData, setReceiptData] = useState<PaymentReceiptData | null>(initialData || null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadReceipt = useCallback((id: string) => {
    setLoading(true);
    setError(null);
    paymentService
      .getReceipt(id)
      .then((data) => {
        setReceiptData(data);
      })
      .catch((err: unknown) => {
        setReceiptData(null);
        setError(err instanceof Error ? err.message : 'Unable to reach server while loading receipt.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (initialData) {
      setReceiptData(initialData);
      setError(null);
      return;
    }
    if (open && receiptNumberOrId) {
      loadReceipt(receiptNumberOrId);
    } else if (!open) {
      setReceiptData(null);
      setError(null);
    }
  }, [open, receiptNumberOrId, initialData, loadReceipt]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[88dvh] sm:max-h-[92dvh] overflow-y-auto p-4 sm:p-6 print:p-0 print:max-w-none print:max-h-none print:shadow-none">
        <DialogHeader className="flex flex-row items-center justify-between pb-3 border-b no-print">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            Payment Receipt Voucher
          </DialogTitle>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 h-8 text-xs font-semibold cursor-pointer"
              onClick={handlePrint}
              disabled={loading || !!error || !receiptData}
            >
              <Printer className="h-3.5 w-3.5" />
              Print Receipt
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 cursor-pointer"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-xs font-medium">Loading official receipt...</span>
          </div>
        ) : error ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-destructive">Failed to load receipt</p>
              <p className="text-xs text-muted-foreground max-w-md">{error}</p>
            </div>
            {receiptNumberOrId && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-xs gap-1.5 cursor-pointer"
                onClick={() => loadReceipt(receiptNumberOrId)}
              >
                <RotateCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            )}
          </div>
        ) : receiptData ? (
          <div className="mt-3">
            <PaymentReceiptDocumentCard receipt={receiptData} />
          </div>
        ) : (
          <div className="py-16 text-center text-xs text-muted-foreground">
            Payment receipt not found.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

