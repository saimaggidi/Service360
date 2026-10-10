import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Building, Phone, Mail } from "lucide-react";
import type { useCompanyBranding } from "@/features/settings";
import type { QuotationDetailData, QuotationDetailItem } from "./QuotationDetailPage";

export interface QuotationDocumentCardProps {
  quote: QuotationDetailData;
  branding: ReturnType<typeof useCompanyBranding>["branding"];
  subtotal: number;
  totalGst: number;
  isGstExcluded: boolean;
  isInterState: boolean;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
}

/**
 * Converts a numeric amount to Indian Currency words (e.g. 25000 -> Rupees Twenty Five Thousand Only)
 */
function numberToWordsINR(num: number): string {
  if (!num || isNaN(num) || num <= 0) return "Rupees Zero Only";
  const rounded = Math.round(num);

  const a = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function inWords(n: number): string {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + a[n % 10] : "");
    if (n < 1000) return a[Math.floor(n / 100)] + " Hundred" + (n % 100 !== 0 ? " " + inWords(n % 100) : "");
    if (n < 100000) return inWords(Math.floor(n / 1000)) + " Thousand" + (n % 1000 !== 0 ? " " + inWords(n % 1000) : "");
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + " Lakh" + (n % 100000 !== 0 ? " " + inWords(n % 100000) : "");
    return inWords(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 !== 0 ? " " + inWords(n % 10000000) : "");
  }

  return `Rupees ${inWords(rounded)} Only`;
}

export function QuotationDocumentCard({
  quote,
  branding,
  subtotal,
  totalGst,
  isGstExcluded,
  isInterState,
  cgstAmount,
  sgstAmount,
  igstAmount,
  grandTotal,
}: QuotationDocumentCardProps) {
  const [logoError, setLogoError] = useState(false);
  const [sigError, setSigError] = useState(false);
  const [stampError, setStampError] = useState(false);

  const items = quote.itemsList || [];

  // Calculate gross MRP total from line items if not directly supplied
  const calculatedGrossMrp = items.reduce((acc, it) => {
    const mrp = it.mrp || it.rate || 0;
    return acc + mrp * (it.qty || 1);
  }, 0);

  const listPriceTotal = quote.grossAmount || quote.grossMrp || (calculatedGrossMrp > 0 ? calculatedGrossMrp : subtotal);

  // Calculate item discounts
  const calculatedItemDiscounts = items.reduce((acc, it) => {
    const mrp = it.mrp || it.rate || 0;
    let dAmt = it.discountAmount || 0;
    if (!dAmt && it.discountValue && it.discountValue > 0) {
      dAmt = it.discountType === "percent" ? (mrp * it.discountValue) / 100 : it.discountValue;
    } else if (!dAmt && it.rate && mrp > it.rate) {
      dAmt = mrp - it.rate;
    }
    return acc + dAmt * (it.qty || 1);
  }, 0);

  const itemDiscountTotal = quote.itemDiscountAmount || calculatedItemDiscounts;

  // Calculate overall extra discount
  const calculatedOverallDiscount =
    quote.overallDiscountAmount ||
    (quote.extraDiscountValue && quote.extraDiscountValue > 0
      ? quote.extraDiscountType === "percent"
        ? ((listPriceTotal - itemDiscountTotal) * quote.extraDiscountValue) / 100
        : quote.extraDiscountValue
      : 0);

  const overallDiscountTotal = calculatedOverallDiscount;

  // Total discount combined
  const totalDiscount = (quote.discountAmount || 0) || (itemDiscountTotal + overallDiscountTotal);

  const hasValidLogo =
    branding.showLogoOnInvoice &&
    branding.logoUrl &&
    !logoError &&
    (branding.logoUrl.startsWith("http") || branding.logoUrl.startsWith("data:") || branding.logoUrl.startsWith("/"));

  // Number of empty rows needed to fill table height nicely down to the totals bar
  const emptyRowsCount = Math.max(0, 5 - items.length);

  return (
    <Card className="w-full bg-white text-slate-900 border border-slate-300 shadow-md rounded-xl print-area p-6 sm:p-8 relative font-sans print:shadow-none print:border-none print:p-0 print:rounded-none flex flex-col justify-between min-h-[920px] print:min-h-[278mm] print:h-[278mm]">
      {/* ── ZONE 1 & 2: TOP & MIDDLE (Header, Customer & Stretched Table) ── */}
      <div className="flex-1 flex flex-col">
        {/* 1. Header Banner - Clean Brand Identity & Quote Reference */}
        <div className="flex flex-col sm:flex-row justify-between items-start border-b border-slate-300 pb-3 gap-4">
          {/* Company Identity */}
          <div className="space-y-1 max-w-lg">
            <div className="flex items-center gap-3">
              {hasValidLogo ? (
                <img
                  src={branding.logoUrl}
                  alt="Company Logo"
                  className="object-contain"
                  onError={() => setLogoError(true)}
                  style={{ height: `${branding.logoHeight || 44}px`, maxWidth: "220px" }}
                />
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="h-10 w-10 bg-primary text-primary-foreground rounded-xl flex items-center justify-center font-black text-lg shadow-sm">
                    {branding.companyName ? branding.companyName.charAt(0).toUpperCase() : "S"}
                  </div>
                  <div>
                    <span className="text-lg font-black tracking-tight text-slate-900 block uppercase leading-none">
                      {branding.companyName || "SYNERGY SALES & SERVICE"}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 tracking-wider block uppercase mt-1">
                      {branding.companyTagline || "WATER PURIFICATION & CLIMATE CONTROL SOLUTIONS"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="text-xs text-slate-600 leading-relaxed space-y-0.5 pt-0.5">
              <p className="flex items-center gap-1.5">
                <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>
                  {branding.addressLine1 || "Plot #44, Industrial Area Phase 2, Hitec City"}
                  {branding.addressLine2 ? `, ${branding.addressLine2}` : ""}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-mono">{branding.companyPhone || "+91 90000 12345"}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{branding.companyEmail || "billing@synergy.com"}</span>
                </p>
              </div>
              <p className="font-medium text-slate-700 pt-0.5">
                GSTIN: <strong className="font-mono text-slate-900">{branding.gstin || "36AAAAA1111A1Z1"}</strong>
                {branding.panNumber && (
                  <span className="ml-2.5 font-normal text-slate-500">
                    | PAN: <strong className="font-mono text-slate-800">{branding.panNumber}</strong>
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Quotation Metadata Card */}
          <div className="text-left sm:text-right space-y-1.5 shrink-0 w-full sm:w-auto">
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[11px] uppercase font-black tracking-wider text-primary bg-primary/10 border border-primary/20 px-3 py-0.5 rounded-md">
                ESTIMATE / QUOTATION
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight font-mono leading-none">{quote.id}</h2>

            <div className="bg-slate-50 border border-slate-200/90 rounded-lg p-2.5 text-xs space-y-1 w-full sm:w-64 sm:ml-auto">
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-medium text-slate-500">Quote Date:</span>
                <span className="font-semibold font-mono text-slate-900">{quote.date}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-medium text-slate-500">Valid Until:</span>
                <span className="font-semibold font-mono text-slate-900">{quote.validUntil}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Client Billing Information (Single-sided clean vertical layout) */}
        <div className="py-2.5 border border-slate-200 bg-slate-50/50 rounded-xl p-3 my-2.5">
          <span className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider block mb-1">
            BILLED TO / CUSTOMER DETAILS
          </span>
          <div className="space-y-0.5 text-xs text-slate-700">
            <h4 className="text-sm font-bold text-slate-900 leading-tight">{quote.customer}</h4>
            {quote.phone && (
              <p className="flex items-center gap-1.5 text-slate-600">
                <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Contact: <strong className="font-mono text-slate-800">{quote.phone}</strong></span>
              </p>
            )}
            {quote.email && (
              <p className="flex items-center gap-1.5 text-slate-600">
                <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Email: <span className="text-slate-800">{quote.email}</span></span>
              </p>
            )}
            {quote.address ? (
              <p className="flex items-start gap-1.5 text-slate-600 pt-0.5">
                <Building className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>Address: <span className="text-slate-800">{quote.address}</span></span>
              </p>
            ) : (
              <p className="text-slate-400 italic text-[11px]">Address: Registered Client Site</p>
            )}
          </div>
        </div>

        {/* 3. Itemized Products Table with Extended Vertical Column Lines */}
        <div className="flex-1 flex flex-col overflow-hidden rounded-lg border border-slate-300 shadow-sm min-h-[220px] print:min-h-[240px] mb-2">
          <table className="w-full text-left text-xs border-collapse h-full">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-800 text-[10.5px] uppercase tracking-wider">
                <th className="py-2.5 px-2.5 w-8 text-center border-r border-slate-300">#</th>
                <th className="py-2.5 px-3 border-r border-slate-300 min-w-[220px]">Product</th>
                <th className="py-2.5 px-2 w-16 text-center border-r border-slate-300">HSN</th>
                <th className="py-2.5 px-2 w-12 text-center border-r border-slate-300">Qty</th>
                <th className="py-2.5 px-2 w-20 text-right border-r border-slate-300">MRP (₹)</th>
                <th className="py-2.5 px-2 w-20 text-right border-r border-slate-300">Disc (₹)</th>
                <th className="py-2.5 px-2 w-20 text-right border-r border-slate-300">Rate (₹)</th>
                <th className="py-2.5 px-2 w-14 text-center border-r border-slate-300">GST %</th>
                <th className="py-2.5 px-2.5 w-24 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.length > 0 ? (
                items.map((item: QuotationDetailItem, idx: number) => {
                  const itemMrp = item.mrp || item.rate || 0;
                  let discountAmt = item.discountAmount || 0;
                  let discountPct = item.discountPercent || 0;

                  if (!discountAmt && item.discountValue && item.discountValue > 0) {
                    if (item.discountType === "percent") {
                      discountPct = item.discountValue;
                      discountAmt = (itemMrp * item.discountValue) / 100;
                    } else {
                      discountAmt = item.discountValue;
                      discountPct = itemMrp > 0 ? Math.round((discountAmt / itemMrp) * 100) : 0;
                    }
                  } else if (!discountAmt && item.rate && itemMrp > item.rate) {
                    discountAmt = itemMrp - item.rate;
                    discountPct = itemMrp > 0 ? Math.round((discountAmt / itemMrp) * 100) : 0;
                  }

                  const itemRate = item.rate || (itemMrp > 0 ? itemMrp - discountAmt : 0);
                  const lineTotal = item.total || (item.qty || 1) * itemRate;

                  return (
                    <tr key={item.id || idx} className="hover:bg-slate-50/80">
                      <td className="py-2 px-2.5 text-center text-slate-400 font-bold border-r border-slate-300 align-top">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900 border-r border-slate-300 leading-snug align-top">{item.name}</td>
                      <td className="py-2 px-2 text-center font-mono text-slate-500 text-[11px] border-r border-slate-300 align-top">
                        {item.hsn || "8421"}
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800 border-r border-slate-300 align-top">{item.qty}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600 border-r border-slate-300 align-top">
                        ₹{itemMrp.toLocaleString("en-IN")}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums border-r border-slate-300 align-top">
                        {discountAmt > 0 ? (
                          <span className="text-emerald-600 font-semibold">
                            -₹{discountAmt.toLocaleString("en-IN")}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-slate-800 border-r border-slate-300 align-top">
                        ₹{itemRate.toLocaleString("en-IN")}
                      </td>
                      <td className="py-2 px-2 text-center font-mono text-slate-700 border-r border-slate-300 align-top">
                        {item.gstRate !== undefined ? `${item.gstRate}%` : "18%"}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums font-bold text-slate-900 align-top">
                        ₹{lineTotal.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-4 text-center text-slate-400 font-medium">
                    No itemized product lines attached to this proposal
                  </td>
                </tr>
              )}

              {/* Empty filler rows with vertical grid borders to fill table height */}
              {Array.from({ length: emptyRowsCount }).map((_, emptyIdx) => (
                <tr key={`empty-${emptyIdx}`} className="h-full">
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="border-r border-slate-300 py-1.5">&nbsp;</td>
                  <td className="py-1.5">&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── ZONE 3: STICKY BOTTOM SECTION (Totals, Terms, Signatures & Footer) ── */}
      <div className="space-y-2.5 pt-1">
        {/* 4. Financial Calculations & Terms Breakdown */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-t border-slate-300 pt-2.5">
          {/* Left: Amount in Words & Terms */}
          <div className="flex-1 space-y-2 w-full">
            <div>
              <span className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider block mb-1">
                AMOUNT IN WORDS
              </span>
              <p className="text-xs font-bold text-slate-800 bg-slate-50 p-2 rounded-lg border border-slate-200 italic">
                {numberToWordsINR(grandTotal)}
              </p>
            </div>

            <div>
              <span className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider block mb-1">
                TERMS & CONDITIONS
              </span>
              {quote.terms ? (
                <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200 whitespace-pre-line leading-relaxed font-medium">
                  {quote.terms}
                </p>
              ) : (
                <ul className="text-[10px] text-slate-600 list-decimal pl-4 space-y-0.5 leading-relaxed bg-slate-50/60 p-2 rounded-lg border border-slate-200">
                  <li>Tax Invoice will be generated upon confirmation of proposal order.</li>
                  <li>Quotation estimate is strictly valid until the stated expiration date.</li>
                  <li>Payment terms: 50% advance along with confirmed order, balance upon delivery.</li>
                  <li>All products carry standard manufacturer OEM warranty.</li>
                </ul>
              )}
            </div>
          </div>

          {/* Right: Summary Totals Box */}
          <div className="w-full sm:w-80 space-y-1.5 bg-slate-50/90 p-3 rounded-xl border border-slate-300 text-xs">
            {listPriceTotal > 0 && (listPriceTotal > subtotal || totalDiscount > 0) && (
              <div className="flex justify-between items-center text-slate-600">
                <span>List Price Total (MRP)</span>
                <span className="font-mono font-medium">₹{Number(listPriceTotal).toLocaleString("en-IN")}</span>
              </div>
            )}

            {itemDiscountTotal > 0 && (
              <div className="flex justify-between items-center text-emerald-600 font-semibold">
                <span>Item Discounts</span>
                <span className="font-mono">-₹{Number(itemDiscountTotal).toLocaleString("en-IN")}</span>
              </div>
            )}

            {overallDiscountTotal > 0 && (
              <div className="flex justify-between items-center text-emerald-600 font-semibold">
                <span>Special Discount</span>
                <span className="font-mono">-₹{Number(overallDiscountTotal).toLocaleString("en-IN")}</span>
              </div>
            )}

            {itemDiscountTotal === 0 && overallDiscountTotal === 0 && totalDiscount > 0 && (
              <div className="flex justify-between items-center text-emerald-600 font-semibold">
                <span>Total Discount</span>
                <span className="font-mono">-₹{Number(totalDiscount).toLocaleString("en-IN")}</span>
              </div>
            )}

            <div className="flex justify-between items-center text-slate-800 pt-1 border-t border-slate-200 font-semibold">
              <span>Net Taxable Subtotal</span>
              <span className="font-mono font-bold text-slate-900">₹{subtotal.toLocaleString("en-IN")}</span>
            </div>

            {totalGst > 0 && (
              <div className="flex justify-between items-center text-slate-600">
                <span>GST</span>
                <span className="font-mono font-semibold text-slate-800">₹{totalGst.toLocaleString("en-IN")}</span>
              </div>
            )}

            {quote.roundOff !== undefined && quote.roundOff !== 0 && (
              <div className="flex justify-between items-center text-slate-500">
                <span>Round-off</span>
                <span className="font-mono">
                  {quote.roundOff > 0 ? `+₹${quote.roundOff}` : `-₹${Math.abs(quote.roundOff)}`}
                </span>
              </div>
            )}

            {/* Highlighted Net Grand Total */}
            <div className="flex justify-between items-center bg-primary/10 border border-primary/20 p-2.5 rounded-lg text-slate-900 mt-1 font-bold">
              <span className="text-xs uppercase text-primary font-extrabold">Net Grand Total</span>
              <span className="text-primary text-base font-black font-mono">
                ₹{grandTotal.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* 5. Signatures & Official Authorization */}
        <div className="grid grid-cols-2 gap-8 pt-2.5 border-t border-slate-300 text-xs text-slate-500">
          <div>
            <div className="h-9 border-b border-slate-300 w-44 flex items-end pb-0.5">
              <span className="text-[10px] text-slate-400 italic">Client signature & stamp</span>
            </div>
            <p className="mt-1 font-bold text-slate-800 text-xs">Customer Signature</p>
            <p className="text-[10px] text-slate-400">Accepted & Approved</p>
          </div>
          <div className="text-right flex flex-col items-end">
            <div className="min-h-[38px] border-b border-slate-300 w-48 flex flex-col items-end justify-end pb-0.5 relative">
              {branding.showSignatureOnInvoice && branding.signatureUrl && !sigError ? (
                <div className="relative flex items-center justify-end">
                  <img
                    src={branding.signatureUrl}
                    alt="Authorized Signature"
                    className="h-9 max-w-[130px] object-contain"
                    onError={() => setSigError(true)}
                  />
                  {branding.showStampOnInvoice && branding.stampUrl && !stampError && (
                    <img
                      src={branding.stampUrl}
                      alt="Official Seal"
                      className="absolute -top-2 -right-2 h-9 w-9 object-contain opacity-80 pointer-events-none transform -rotate-12"
                      onError={() => setStampError(true)}
                    />
                  )}
                </div>
              ) : (
                <div className="h-5" />
              )}
            </div>
            <p className="mt-1 font-bold text-slate-800 text-xs">
              {branding.signatoryName || "Synergy Sales Authority"}
            </p>
            <p className="text-[10px] text-slate-400">
              {branding.signatoryDesignation || "Authorized Signatory"}
            </p>
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center pt-2 border-t border-slate-100 text-[10px] text-slate-400">
          <p>This is a computer generated quotation • {branding.companyEmail || "billing@synergy.com"} • Page 1 of 1</p>
        </div>
      </div>
    </Card>
  );
}
