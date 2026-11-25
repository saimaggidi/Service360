import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Printer, X } from 'lucide-react';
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

  useEffect(() => {
    if (initialData) {
      setReceiptData(initialData);
      return;
    }
    if (open && receiptNumberOrId) {
      setLoading(true);
      paymentService
        .getReceipt(receiptNumberOrId)
        .then((data) => {
          setReceiptData(data);
        })
        .finally(() => {
          setLoading(false);
        });
    } else if (!open) {
      setReceiptData(null);
    }
  }, [open, receiptNumberOrId, initialData]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 print:p-0 print:max-w-none print:max-h-none print:shadow-none">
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
        ) : receiptData ? (
          <div className="mt-3">
            <PaymentReceiptDocumentCard receipt={receiptData} />
          </div>
        ) : (
          <div className="py-16 text-center text-xs text-muted-foreground">
            Receipt details could not be found or loaded.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
