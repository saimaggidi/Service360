import { useRouter } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { toast } from "sonner";
import {
  ArrowLeft,
  Download,
  Share2,
  FileText,
  Building2,
  Calendar,
  User,
  Phone,
  Printer,
  CheckCircle2,
  Clock,
  Copy,
  Mail,
  MessageCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { purchaseService } from "@/features/finance/services/purchase.service";
import type { PurchaseOrderDto } from "@/types/purchase.types";



export function DraftPurchasePage() {
  const router = useRouter();
  const [po, setPo] = useState<PurchaseOrderDto | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const draftId = localStorage.getItem("service360_draft_preview_id");
    if (draftId) {
      router.navigate({ to: "/purchase/$id", params: { id: draftId } });
      return;
    }
    const all = localStorage.getItem("service360_purchase_orders");
    if (all) {
      try {
        const list = JSON.parse(all);
        if (Array.isArray(list) && list.length > 0 && list[0]?.id) {
          router.navigate({ to: "/purchase/$id", params: { id: list[0].id } });
          return;
        }
      } catch {
        // ignore parse error
      }
    }
    router.navigate({ to: "/purchase" });
  }, [router]);

  if (!po) {
    return (
      <AppShell title="Draft Invoice" subtitle="No draft found.">
        <div className="flex flex-col items-center justify-center h-64 gap-4 text-muted-foreground">
          <FileText className="h-12 w-12 opacity-30" />
          <p className="text-sm">No draft purchase order found.</p>
          <Button variant="outline" onClick={() => router.navigate({ to: "/purchase" })}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Purchase Orders
          </Button>
        </div>
      </AppShell>
    );
  }

  const handleDownload = () => {
    window.print();
    toast.success("Print dialog opened. Save as PDF to download.");
  };

  const handleCopyLink = () => {
    const fakeLink = `${window.location.origin}/purchase/draft?id=${po.id}`;
    navigator.clipboard.writeText(fakeLink).then(() => {
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handlePlaceOrder = () => {
    const all = localStorage.getItem("service360_purchase_orders");
    if (all) {
      const list = JSON.parse(all);
      const updated = list.map((p: PurchaseOrderDto) =>
        p.id === po.id ? { ...p, deliveryStatus: "Completed", status: "Completed" } : p
      );
      localStorage.setItem("service360_purchase_orders", JSON.stringify(updated));
    }
    if (po.id) {
      purchaseService.updateStatus(po.id, "Completed").catch(() => {});
    }
    toast.success(`${po.orderNo || po.id} has been completed!`);
    router.navigate({ to: "/purchase" });
  };

  /* ── Invoice print styles ── */
  const statusTone: StatusTone = po.deliveryStatus === "Draft" ? "info" : po.deliveryStatus === "Placed" ? "warning" : "success";

  return (
    <AppShell
      title="Draft Invoice"
      subtitle={`Saved draft • ${po.id} • Review and share or download below`}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 cursor-pointer border-border/70"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="h-4 w-4" />
            Share
          </Button>
          <Button
            size="sm"
            className="gap-1.5 cursor-pointer bg-[#1a2744] hover:bg-[#1a2744]/90"
            onClick={handleDownload}
          >
            <Download className="h-4 w-4" />
            Download / Print
          </Button>
        </div>
      }
    >
      {/* Back */}
      <div className="mb-5">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground -ml-1 cursor-pointer"
          onClick={() => router.navigate({ to: "/purchase" })}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Purchase Orders
        </Button>
      </div>

      {/* ── Invoice card (printable area) ── */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)] print:shadow-none print:border-0" id="draft-invoice">
        <CardContent className="p-0">

          {/* Invoice header */}
          <div className="px-8 py-6 border-b border-border/60 bg-[#1a2744] text-white rounded-t-xl">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="h-5 w-5 opacity-80" />
                  <span className="text-xs font-bold uppercase tracking-widest opacity-70">Purchase Order</span>
                </div>
                <h1 className="text-2xl font-black tracking-tight">{po.id}</h1>
                <p className="text-sm opacity-70 mt-0.5">Service360 ERP • Procurement Division</p>
              </div>
              <div className="text-right space-y-1">
                <div>
                  <StatusBadge tone={statusTone}>{po.deliveryStatus}</StatusBadge>
                </div>
                <p className="text-xs opacity-60 mt-1">Created: {po.orderDate}</p>
              </div>
            </div>
          </div>

          <div className="px-8 py-6 space-y-6">

            {/* Vendor & Order Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block">
                  Vendor / Supplier
                </span>
                {po.supplierId === "__guest__" ? (
                  <div className="space-y-0.5">
                    <p className="font-bold text-sm flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      {po.supplierName} (Guest)
                    </p>
                    {po.supplierPhone && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" />
                        {po.supplierPhone}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="font-bold text-sm flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                    {po.supplierName}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block">
                  Order Details
                </span>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                  <Calendar className="h-3.5 w-3.5" />
                  Order Date: {po.orderDate}
                </p>
              </div>
            </div>

            {/* Line items table */}
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-3">
                Procured Items
              </h3>
              <div className="rounded-xl overflow-hidden border border-border/60">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b border-border/60 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">Product / Item</th>
                      <th className="px-4 py-2.5">SKU</th>
                      <th className="px-4 py-2.5 text-center">Qty</th>
                      <th className="px-4 py-2.5 text-right">Unit Cost</th>
                      <th className="px-4 py-2.5 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(po.items || []).map((item, idx: number) => (
                      <tr key={idx} className="border-b last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-3 text-muted-foreground text-xs">{idx + 1}</td>
                        <td className="px-4 py-3 font-semibold">{item.name || "—"}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{item.sku || "—"}</td>
                        <td className="px-4 py-3 text-center font-semibold">{item.qty}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground">
                          ₹{(item.cost || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-right font-bold">
                          ₹{(item.subtotal || 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payment + Breakdown side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Applied payments */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-3">
                  Applied Payments
                </h3>
                {(po.payments || []).length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">No payments applied yet.</p>
                ) : (
                  <div className="space-y-2">
                    {(po.payments || []).map((p, i: number) => (
                      <div key={i} className="flex justify-between items-center bg-muted/40 rounded-lg px-3 py-2 text-sm border border-border/40">
                        <span className="text-muted-foreground">{p.method}</span>
                        <span className="font-bold text-success">₹{p.amount.toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                )}

                {po.notes && (
                  <div className="mt-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-1.5">Notes</h3>
                    <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg border border-border/40 leading-relaxed">
                      {po.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Final Breakdown */}
              <div className="rounded-xl border border-border/60 overflow-hidden">
                <div className="bg-muted/30 px-4 py-2.5 border-b border-border/50">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Final Breakdown</span>
                </div>
                <div className="px-4 py-3 space-y-0">
                  {[
                    { label: "MRP", value: `₹${(po.mrp || 0).toLocaleString("en-IN")}`, bold: false },
                    {
                      label: po.discountType === "amount"
                        ? `Total Discount (₹${(po.discountValue ?? po.discountAmt ?? 0).toLocaleString("en-IN")})`
                        : `Total Discount (${po.discountPct || 0}%)`,
                      value: (po.discountAmt || 0) > 0 ? `-₹${(po.discountAmt || 0).toLocaleString("en-IN")}` : "—",
                      bold: false,
                      red: (po.discountAmt || 0) > 0,
                    },
                    {
                      label: `Total GST INC (${po.gstPct || 0}%)`,
                      value: `₹${(po.gstAmt || 0).toLocaleString("en-IN")}`,
                      bold: false,
                    },
                    {
                      label: "Other Charges",
                      value: `₹${(po.otherCharges || 0).toLocaleString("en-IN")}`,
                      bold: false,
                    },
                    { label: "Grand Total", value: `₹${(po.grandTotal || 0).toLocaleString("en-IN")}`, bold: true, divider: true },
                    {
                      label: "Paid",
                      value: `₹${(po.totalPaid || 0).toLocaleString("en-IN")}`,
                      bold: false,
                      green: true,
                    },
                  ].map((row, i) => (
                    <div
                      key={i}
                      className={`flex justify-between items-center py-2 ${row.divider ? "border-t border-b border-border/50 my-1" : "border-b border-border/30 last:border-0"}`}
                    >
                      <span className={`text-sm ${row.bold ? "font-bold" : "text-muted-foreground"}`}>{row.label}</span>
                      <span className={`text-sm font-semibold ${row.bold ? "font-bold text-primary text-base" : ""} ${(row as any).red ? "text-destructive" : ""} ${(row as any).green ? "text-success" : ""}`}>
                        {row.value}
                      </span>
                    </div>
                  ))}

                  {/* Due Payment */}
                  <div className="mt-2 flex justify-between items-center bg-muted/50 rounded-lg px-3 py-2.5 border border-border/50">
                    <span className="text-sm font-bold">Due Payment</span>
                    <span className={`text-sm font-bold ${(po.duePayment || 0) > 0 ? "text-destructive" : "text-success"}`}>
                      ₹{(po.duePayment || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Status footer */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground border-t border-border/40 pt-4">
              <Clock className="h-3.5 w-3.5" />
              <span>Draft saved on {po.orderDate} • Status: <strong>{po.deliveryStatus}</strong></span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bottom actions */}
      <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border/50">
        <Button
          variant="ghost"
          className="gap-2 text-muted-foreground cursor-pointer"
          onClick={() => router.navigate({ to: "/purchase" })}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Purchase Orders
        </Button>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="gap-2 cursor-pointer border-border/70"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="h-4 w-4" />
            Share
          </Button>
          <Button
            variant="outline"
            className="gap-2 cursor-pointer border-border/70"
            onClick={handleDownload}
          >
            <Printer className="h-4 w-4" />
            Print / Download
          </Button>
          {po.deliveryStatus === "Draft" && (
            <Button
              className="gap-2 cursor-pointer bg-[#1a2744] hover:bg-[#1a2744]/90 font-semibold px-6"
              onClick={handlePlaceOrder}
            >
              <CheckCircle2 className="h-4 w-4" />
              Place Order
            </Button>
          )}
        </div>
      </div>

      {/* Share Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-primary" />
              Share Draft Invoice
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              Share this draft PO via the options below.
            </p>

            {/* Copy link */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Share Link</label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={`${typeof window !== "undefined" ? window.location.origin : ""}/purchase/draft?id=${po.id}`}
                  className="text-xs text-muted-foreground"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                  className="shrink-0 gap-1"
                >
                  {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy"}
                </Button>
              </div>
            </div>

            {/* Share via buttons */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Share Via</label>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  className="gap-1.5 text-xs cursor-pointer"
                  onClick={() => {
                    window.open(`mailto:?subject=Draft PO ${po.id}&body=Please review the attached Purchase Order: ${po.id} for ${po.supplierName}.`);
                  }}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </Button>
                <Button
                  variant="outline"
                  className="gap-1.5 text-xs cursor-pointer"
                  onClick={() => {
                    const msg = `Draft PO ${po.id} — Supplier: ${po.supplierName} — Total: ₹${(po.grandTotal || 0).toLocaleString("en-IN")} — Status: ${po.deliveryStatus}`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`);
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </Button>
                <Button
                  variant="outline"
                  className="gap-1.5 text-xs cursor-pointer"
                  onClick={handleDownload}
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </Button>
              </div>
            </div>

            {/* PO summary */}
            <div className="rounded-lg border border-border/50 bg-muted/30 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">PO ID</span>
                <span className="font-bold font-mono">{po.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Supplier</span>
                <span className="font-semibold">{po.supplierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Grand Total</span>
                <span className="font-bold text-primary">₹{(po.grandTotal || 0).toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
