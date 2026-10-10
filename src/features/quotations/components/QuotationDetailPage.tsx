import { Link, useLoaderData } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { toast } from "sonner";
import {
  ArrowLeft,
  Printer,
  Share2,
  Pencil,
  Loader2,
  User,
  Download,
} from "lucide-react";
import { useCompanyBranding } from "@/features/settings";
import { quotationService } from "../services/quotation.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterOptionItem } from "@/types/masters.types";
import { formatDateISO, toSafeDate } from "@/lib/date-utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QuotationDocumentCard } from "./QuotationDocumentCard";
import { QuotationShareDialog } from "./QuotationShareDialog";

const statusToneMap: Record<string, StatusTone> = {
  Approved: "success",
  Rejected: "destructive",
  Draft: "muted",
  Sent: "info",
  "Converted to Sale": "success",
};

export interface QuotationDetailItem {
  id?: string;
  lineNo?: number;
  name: string;
  qty: number;
  rate: number;
  total: number;
  mrp?: number;
  hsn?: string;
  discount?: string | number;
  discountAmount?: number;
  discountPercent?: number;
  discountType?: "percent" | "amount";
  discountValue?: number;
  gstRate?: number;
  taxableAmount?: number;
  taxAmount?: number;
}

export interface QuotationDetailData {
  id: string;
  apiId?: string;
  code?: string;
  quoteId?: string;
  quotationNumber?: string;
  title?: string;
  customer: string;
  customerId?: string;
  customerPhone?: string;
  phone?: string;
  email?: string;
  address?: string;
  date: string;
  validUntil: string;
  validity?: string;
  status: string;
  statusId?: string;
  leadId?: string;
  leadSource?: string;
  leadSourceId?: string;
  referrerName?: string;
  referrerPhone?: string;
  amount?: number;
  grandTotal?: number;
  grossMrp?: number;
  subtotal?: number;
  netTaxableAmount?: number;
  taxAmount?: number;
  totalAmount?: number;
  grossAmount?: number;
  itemDiscountAmount?: number;
  overallDiscountAmount?: number;
  extraDiscountType?: "percent" | "amount";
  extraDiscountValue?: number;
  discountAmount?: number;
  discountPercent?: number;
  roundOff?: number;
  gstOption?: "Included" | "Excluded" | string;
  supplyType?: "intra" | "inter" | string;
  gstPercent?: number | string;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  terms?: string;
  notes?: string;
  itemsList?: QuotationDetailItem[];
  items?: number | QuotationDetailItem[];
}

export function QuotationDetailPage() {
  const loaderData = useLoaderData({ strict: false }) as { quoteId?: string } | undefined;
  const quoteId = loaderData?.quoteId || "";
  const { branding } = useCompanyBranding();

  const [quote, setQuote] = useState<QuotationDetailData | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [statusOptions, setStatusOptions] = useState<MasterOptionItem[]>([]);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Fetch live quotation status options
  useEffect(() => {
    let isMounted = true;
    mastersService
      .getOptions("quotation-statuses")
      .then((opts) => {
        if (isMounted && Array.isArray(opts)) {
          setStatusOptions(opts);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadQuotation() {
      // 1. Try loading from live backend API first
      try {
        const live = await quotationService.getQuotationById(quoteId);
        if (live && isMounted) {
          let resolvedItems: QuotationDetailItem[] = (live.items || []).map((it, idx) => ({
            id: it.id,
            lineNo: it.lineNo || idx + 1,
            name: it.productName,
            qty: it.quantity,
            rate: it.offerPrice,
            mrp: it.mrp,
            hsn: it.hsn || "8421",
            discountType: it.discountType || "percent",
            discountValue: it.discountValue || 0,
            discountAmount: it.discountAmount || 0,
            discountPercent: it.discountPercent || 0,
            gstRate: it.gstRate ?? 18,
            taxableAmount: it.taxableAmount || (it.quantity * it.offerPrice),
            taxAmount: it.taxAmount || 0,
            total: it.lineTotal || (it.quantity * it.offerPrice),
          }));

          // If live items array is empty, check localStorage cached detail from creation
          if (resolvedItems.length === 0 && typeof window !== "undefined") {
            const keysToTry = [
              `quotation_${quoteId}`,
              `quotation_${live.id}`,
              live.code ? `quotation_${live.code}` : "",
            ].filter(Boolean);

            for (const k of keysToTry) {
              const saved = localStorage.getItem(k);
              if (saved) {
                try {
                  const p = JSON.parse(saved);
                  if (Array.isArray(p.itemsList) && p.itemsList.length > 0) {
                    resolvedItems = p.itemsList;
                    break;
                  }
                } catch {
                  // ignore
                }
              }
            }
          }

          // If still empty and quote has total value, build default primary item matching proposal
          if (resolvedItems.length === 0 && (live.grandTotal > 0 || live.netTaxableAmount > 0)) {
            const netTaxable = live.netTaxableAmount || Math.round((live.grandTotal || 25000) / 1.18);
            const totalTax = live.taxAmount || (live.grandTotal - netTaxable);
            const gross = live.grossMrp || live.grandTotal || 25000;
            const discount = (live.itemDiscountAmount || 0) + (live.overallDiscountAmount || 0);

            resolvedItems = [
              {
                id: `item-${live.code || quoteId}-1`,
                lineNo: 1,
                name: live.leadSource?.name
                  ? `${live.leadSource.name} Commercial RO Water Treatment System - 500 LPH`
                  : "Industrial RO Water Purifier & Softener Plant - 500 LPH Setup",
                hsn: "8421",
                qty: 1,
                mrp: gross,
                discountType: "percent",
                discountValue: 0,
                discountAmount: discount,
                discountPercent: gross > 0 && discount > 0 ? Math.round((discount / gross) * 100) : 0,
                rate: netTaxable,
                gstRate: 18,
                taxableAmount: netTaxable,
                taxAmount: totalTax,
                total: live.grandTotal || 25000,
              },
            ];
          }

          const detailData: QuotationDetailData = {
            id: live.code || live.id,
            apiId: live.id,
            code: live.code,
            customer: live.customerName,
            customerPhone: live.customerPhone,
            phone: live.customerPhone,
            customerId: live.customerId || undefined,
            address: live.address || undefined,
            date: formatDateISO(toSafeDate(live.quoteDate) || new Date()),
            validUntil: formatDateISO(toSafeDate(live.validUntil) || new Date()),
            amount: live.grandTotal,
            subtotal: live.grossMrp || live.netTaxableAmount,
            grossAmount: live.grossMrp || live.grandTotal,
            netTaxableAmount: live.netTaxableAmount,
            taxAmount: live.taxAmount,
            itemDiscountAmount: live.itemDiscountAmount,
            overallDiscountAmount: live.overallDiscountAmount,
            extraDiscountType: live.extraDiscountType,
            extraDiscountValue: live.extraDiscountValue,
            discountAmount: (live.itemDiscountAmount || 0) + (live.overallDiscountAmount || 0),
            cgstAmount: live.cgstAmount,
            sgstAmount: live.sgstAmount,
            igstAmount: live.igstAmount,
            roundOff: live.roundOff,
            status: live.status?.name || "Draft",
            statusId: live.status?.id,
            leadSource: live.leadSource?.name,
            leadSourceId: live.leadSource?.id,
            leadId: live.leadId || undefined,
            referrerName: live.referrerName || undefined,
            referrerPhone: live.referrerPhone || undefined,
            gstOption: live.gstOption === "included" ? "Included" : "Excluded",
            itemsList: resolvedItems,
          };
          setQuote(detailData);
          return;
        }
      } catch {
        // Fall back to local storage cache if network fails
      }

      if (!isMounted) return;

      // 2. Check local storage key or quotations_list
      if (typeof window !== "undefined") {
        const savedQuote = localStorage.getItem(`quotation_${quoteId}`);
        if (savedQuote) {
          try {
            const parsed: QuotationDetailData = JSON.parse(savedQuote);
            if (!parsed.itemsList || parsed.itemsList.length === 0) {
              const amount = parsed.amount || parsed.grandTotal || 25000;
              const netTaxable = parsed.netTaxableAmount || Math.round(amount / 1.18);
              parsed.itemsList = [
                {
                  id: `item-${parsed.id}-1`,
                  lineNo: 1,
                  name: "Industrial RO Water Purifier & Softener Plant - 500 LPH Setup",
                  hsn: "8421",
                  qty: 1,
                  mrp: parsed.grossAmount || amount,
                  rate: netTaxable,
                  discountAmount: parsed.discountAmount || 0,
                  gstRate: 18,
                  taxableAmount: netTaxable,
                  taxAmount: amount - netTaxable,
                  total: amount,
                },
              ];
            }
            setQuote(parsed);
            return;
          } catch {
            // ignore parse error
          }
        }

        const savedList = localStorage.getItem("quotations_list");
        if (savedList) {
          try {
            const list: Array<QuotationDetailData & { validity?: string }> = JSON.parse(savedList);
            const found = list.find((q) => q.id === quoteId || q.code === quoteId || q.apiId === quoteId);
            if (found) {
              const amount = found.amount || found.grandTotal || 25000;
              const netTaxable = found.netTaxableAmount || Math.round(amount / 1.18);
              const itemsList = found.itemsList && found.itemsList.length > 0 ? found.itemsList : [
                {
                  id: `item-${found.id || quoteId}-1`,
                  lineNo: 1,
                  name: "Industrial RO Water Purifier & Softener Plant - 500 LPH Setup",
                  hsn: "8421",
                  qty: 1,
                  mrp: found.grossAmount || amount,
                  rate: netTaxable,
                  discountAmount: found.discountAmount || 0,
                  gstRate: 18,
                  taxableAmount: netTaxable,
                  taxAmount: amount - netTaxable,
                  total: amount,
                }
              ];

              setQuote({
                ...found,
                validUntil: found.validity || found.validUntil || "30 days",
                gstOption: found.gstOption || "Excluded",
                gstPercent: found.gstPercent || 18,
                itemsList,
              });
              return;
            }
          } catch {
            // ignore parse error
          }
        }
      }
    }

    void loadQuotation();
    return () => {
      isMounted = false;
    };
  }, [quoteId]);

  if (!quote) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading quotation details...</p>
        </div>
      </AppShell>
    );
  }

  // Calculate taxes and summaries with multi-slab & intra/inter-state support
  const isGstExcluded = quote.gstOption !== "Included";
  const subtotal =
    quote.netTaxableAmount !== undefined
      ? Number(quote.netTaxableAmount)
      : quote.itemsList
      ? quote.itemsList.reduce((acc: number, item: QuotationDetailItem) => acc + (item.taxableAmount ?? item.total), 0)
      : 0;

  const totalGst =
    quote.taxAmount !== undefined
      ? Number(quote.taxAmount)
      : quote.itemsList
      ? quote.itemsList.reduce((acc: number, item: QuotationDetailItem) => acc + (item.taxAmount || 0), 0)
      : Math.floor((subtotal * (Number(quote.gstPercent) || 18)) / 100);

  const isInterState = quote.supplyType === "inter";
  const cgstAmount =
    quote.cgstAmount !== undefined ? Number(quote.cgstAmount) : isInterState ? 0 : Math.floor(totalGst / 2);
  const sgstAmount =
    quote.sgstAmount !== undefined ? Number(quote.sgstAmount) : isInterState ? 0 : totalGst - cgstAmount;
  const igstAmount =
    quote.igstAmount !== undefined ? Number(quote.igstAmount) : isInterState ? totalGst : 0;
  const grandTotal =
    quote.amount !== undefined ? Number(quote.amount) : subtotal + totalGst;

  const handlePrint = () => {
    window.print();
  };

  const handleUpdateStatus = async (statusIdOrName: string) => {
    if (!quote) return;

    const matchedOption = statusOptions.find(
      (opt) => opt.id === statusIdOrName || (Boolean(opt.name) && String(opt.name).toLowerCase() === statusIdOrName.toLowerCase())
    );
    const targetStatusId = matchedOption?.id || statusIdOrName;
    const targetStatusName = matchedOption?.name || statusIdOrName;

    const targetUuid =
      quote.apiId ||
      (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(quote.id)
        ? quote.id
        : undefined);

    setUpdatingStatus(true);
    try {
      if (targetUuid && matchedOption?.id) {
        try {
          await quotationService.updateStatus(targetUuid, matchedOption.id);
        } catch {
          try {
            await quotationService.updateQuotation(targetUuid, { quotationStatusId: matchedOption.id });
          } catch (putErr) {
            console.warn("[QuotationDetailPage] API status update error:", putErr);
          }
        }
      }

      const updatedQuote: QuotationDetailData = {
        ...quote,
        status: targetStatusName,
        statusId: targetStatusId,
      };
      setQuote(updatedQuote);

      if (typeof window !== "undefined") {
        // Save individual quotation
        localStorage.setItem(`quotation_${quote.id}`, JSON.stringify(updatedQuote));
        if (quote.code && quote.code !== quote.id) {
          localStorage.setItem(`quotation_${quote.code}`, JSON.stringify(updatedQuote));
        }

        // Update in quotations_list cache
        const savedList = localStorage.getItem("quotations_list");
        const list: Array<Record<string, string | number | boolean | null | undefined | object>> = savedList ? JSON.parse(savedList) : [];
        const idx = list.findIndex(
          (q) => q.id === quote.id || q.code === quote.id || (quote.apiId && q.id === quote.apiId)
        );
        if (idx !== -1) {
          list[idx].status = {
            id: targetStatusId,
            name: targetStatusName,
            color: matchedOption?.color || null,
          };
          localStorage.setItem("quotations_list", JSON.stringify(list));
        }
      }

      toast.success(`Quotation status updated to "${targetStatusName}"`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to update status: ${msg}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <AppShell>
      {/* Optimized Print Stylesheet formatted for single-page A4 standard printing */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 6mm 8mm;
          }
          *, *::before, *::after {
            box-sizing: border-box;
          }
          html, body {
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: 100% !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          header,
          nav,
          footer,
          aside,
          .no-print,
          [data-sidebar],
          [data-slot="sidebar"],
          [data-sidebar-inset] > header,
          [role="region"][aria-label*="Notifications"],
          .sonner-toaster {
            display: none !important;
          }
          [data-sidebar-provider],
          [data-sidebar-inset],
          #root,
          main,
          .quotation-page-container {
            display: block !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
          .print-area {
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: 278mm !important;
            height: 278mm !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: #0f172a !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
            box-sizing: border-box !important;
          }
        }
      `}</style>

      <div className="flex flex-col gap-6 max-w-4xl mx-auto px-2 sm:px-4 py-3 quotation-page-container">
        {/* Top Navigation & Action Bar */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/20 backdrop-blur-sm p-4 rounded-2xl border shadow-sm no-print">
          <div className="flex items-center gap-3">
            <Link
              to="/quotations"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-foreground">View Quotation</h1>
                <StatusBadge tone={statusToneMap[quote.status] || "info"}>
                  {quote.status}
                </StatusBadge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage quotation template properties and billing terms.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Quotation Status Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground hidden sm:inline">Status:</span>
              <Select
                value={
                  statusOptions.find(
                    (opt) =>
                      (opt.id && opt.id === quote.statusId) ||
                      (Boolean(opt.name) && String(opt.name).toLowerCase() === quote.status.toLowerCase())
                  )?.id || ""
                }
                onValueChange={(val) => handleUpdateStatus(val)}
                disabled={updatingStatus}
              >
                <SelectTrigger className="h-8 min-w-[130px] text-xs font-semibold bg-background">
                  {updatingStatus ? (
                    <div className="flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                      <span>Updating...</span>
                    </div>
                  ) : (
                    <SelectValue placeholder={quote.status || "Select Status"} />
                  )}
                </SelectTrigger>
                <SelectContent align="end">
                  {statusOptions.map((opt, idx) => (
                    <SelectItem key={opt.id || idx} value={opt.id || String(idx)} className="text-xs font-medium">
                      <div className="flex items-center gap-2">
                        {opt.color && (
                          <span className="h-2 w-2 rounded-full shrink-0" style={{ background: String(opt.color) }} />
                        )}
                        <span>{opt.name || "Status"}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Profile Link if Lead is linked */}
            {quote.leadId && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 bg-blue-500/10 border-blue-500/20 text-blue-600 hover:bg-blue-500/20 cursor-pointer"
                asChild
              >
                <Link to="/leads/$id" params={{ id: quote.leadId }}>
                  <User className="h-4 w-4" />
                  Lead
                </Link>
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsShareOpen(true)}
              className="gap-1.5 cursor-pointer"
            >
              <Share2 className="h-4 w-4 text-primary" />
              Share
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="gap-1.5 cursor-pointer"
              title="Print or Save as PDF"
            >
              <Printer className="h-4 w-4" />
              Print / PDF
            </Button>

            {/* Edit Quotation Button */}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 cursor-pointer border-primary/40 text-primary hover:bg-primary/10 font-semibold"
              asChild
            >
              <Link
                to="/quotations/new"
                search={{
                  id: quote.apiId || quote.id,
                  editId: quote.apiId || quote.id,
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit Quotation
              </Link>
            </Button>
          </div>
        </div>

        {/* Invoice / Quotation Printable Card */}
        <QuotationDocumentCard
          quote={quote}
          branding={branding}
          subtotal={subtotal}
          totalGst={totalGst}
          isGstExcluded={isGstExcluded}
          isInterState={isInterState}
          cgstAmount={cgstAmount}
          sgstAmount={sgstAmount}
          igstAmount={igstAmount}
          grandTotal={grandTotal}
        />

        {/* Share Dialog */}
        <QuotationShareDialog
          open={isShareOpen}
          onOpenChange={setIsShareOpen}
          quote={quote}
          grandTotal={grandTotal}
          isGstExcluded={isGstExcluded}
          subtotal={subtotal}
        />
      </div>
    </AppShell>
  );
}
