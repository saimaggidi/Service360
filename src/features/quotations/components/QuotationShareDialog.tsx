import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MessageSquare, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { QuotationDetailData, QuotationDetailItem } from "./QuotationDetailPage";

export interface QuotationShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: QuotationDetailData;
  grandTotal: number;
  isGstExcluded: boolean;
  subtotal: number;
}

export function QuotationShareDialog({
  open,
  onOpenChange,
  quote,
  grandTotal,
  isGstExcluded,
  subtotal,
}: QuotationShareDialogProps) {
  const getShareText = () => {
    const itemsText = quote.itemsList && quote.itemsList.length > 0
      ? quote.itemsList
          .map(
            (x: QuotationDetailItem) =>
              `- ${x.name} (Qty: ${x.qty}) @ ₹${x.rate.toLocaleString("en-IN")}`
          )
          .join("\n")
      : "- Proposal items attached";

    return `*QUOTATION ESTIMATE: ${quote.id}*\n\n*Prepared For:* ${quote.customer}\n*Date:* ${quote.date}\n*Validity:* ${quote.validUntil}\n\n*Items List:*\n${itemsText}\n\n*Subtotal:* ₹ ${subtotal.toLocaleString("en-IN")}\n*GST:* ${isGstExcluded ? `${quote.gstPercent || 18}%` : "Included"}\n*Grand Total:* ₹ ${grandTotal.toLocaleString("en-IN")}\n\nThank you for choosing Synergy Sales & Service!`;
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Proposal URL link copied to clipboard!");
    }
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(getShareText());
    toast.success("Quotation text summary copied to clipboard!");
  };

  const handleWhatsAppShare = () => {
    const text = getShareText();
    const cleanPhone = quote.phone ? quote.phone.replace(/\D/g, "") : "";
    const waUrl = cleanPhone
      ? `https://api.whatsapp.com/send?phone=91${cleanPhone}&text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;

    window.open(waUrl, "_blank");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-black text-lg">Share Quotation Proposal</DialogTitle>
          <DialogDescription className="text-xs">
            Distribute estimate details directly to your client via WhatsApp or clipboard copying options.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-3">
          <div className="rounded-lg border p-3.5 bg-muted/20 space-y-2">
            <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Proposal Overview
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-500">Estimate #:</span>{" "}
                <span className="font-bold text-slate-800">{quote.id}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Client:</span>{" "}
                <span className="font-bold text-slate-800">{quote.customer}</span>
              </div>
              <div className="col-span-2">
                <span className="font-semibold text-slate-500">Total Value:</span>{" "}
                <span className="font-extrabold text-primary text-sm">
                  ₹ {grandTotal.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-2">
            <Button
              onClick={handleWhatsAppShare}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 text-xs h-10 w-full cursor-pointer shadow-sm"
            >
              <MessageSquare className="h-4 w-4" />
              Send via WhatsApp
            </Button>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={handleCopyText}
                className="font-bold gap-1.5 text-xs h-9 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Text Summary
              </Button>
              <Button
                variant="outline"
                onClick={handleCopyLink}
                className="font-bold gap-1.5 text-xs h-9 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                Copy Page Link
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
