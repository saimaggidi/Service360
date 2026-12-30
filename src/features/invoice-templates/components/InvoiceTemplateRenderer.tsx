import React from "react";
import { Building2, Calendar, Mail, MapPin, Phone, ShieldCheck, UserCheck, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { UpiPaymentQrBox } from "@/features/settings/components/UpiPaymentQrBox";
import type { CompanyBranding } from "@/types/branding.types";
import { formatInr, numberToWordsINR, sanitizeRenderUrl } from "../invoice-tax.utils";
import { hasGstTax, resolveInvoiceTitle } from "../invoice-template.mappers";
import type {
  InvoiceTemplateData,
  InvoiceTemplateRendererProps,
  PosReceiptWidth,
} from "../invoice-template.types";

function CoverageDeclarationBanner({ data }: { data: InvoiceTemplateData }) {
  if (!data.coverageLabel && !data.complaintNumber) return null;
  const isAmc = data.coverageLabel === "AMC Covered";
  const waived = Number(data.coverageWaiverAmount ?? 0);
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-t-md border border-b-0 px-4 py-2 text-[11px] print:rounded-none",
        !data.coverageLabel
          ? "border-rose-200 bg-rose-50 text-rose-900"
          : isAmc
            ? "border-indigo-200 bg-indigo-50 text-indigo-900"
            : "border-emerald-200 bg-emerald-50 text-emerald-900",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 font-bold">
        {data.coverageLabel && (
          <>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                isAmc
                  ? "border-indigo-300 bg-indigo-100 text-indigo-800"
                  : "border-emerald-300 bg-emerald-100 text-emerald-800",
              )}
            >
              <ShieldCheck className="h-3 w-3" />
              {data.coverageLabel}
            </span>
            <span>
              Zero-billing service covered under {isAmc ? "active AMC plan" : "product warranty"}
            </span>
          </>
        )}
        {data.complaintNumber && (
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-800">
            Complaint · {data.complaintNumber}
          </span>
        )}
      </div>
      {data.coverageLabel && waived > 0 && (
        <span className="font-mono font-bold">
          Covered Value: {formatInr(waived)}
        </span>
      )}
    </div>
  );
}

function TaxBreakdownRows({
  data,
  rowClassName = "flex justify-between",
  valueClassName = "font-mono",
}: {
  data: InvoiceTemplateData;
  rowClassName?: string;
  valueClassName?: string;
}) {
  const waived = Number(data.coverageWaiverAmount ?? 0);
  const coverageRow =
    data.coverageLabel && waived > 0 ? (
      <div
        className={cn(
          rowClassName,
          data.coverageLabel === "AMC Covered"
            ? "font-semibold text-indigo-700"
            : "font-semibold text-emerald-700",
        )}
      >
        <span>{data.coverageLabel}</span>
        <span className={valueClassName}>-{formatInr(waived)}</span>
      </div>
    ) : null;

  if (!hasGstTax(data)) {
    return coverageRow;
  }

  if (data.isInterState) {
    return (
      <>
        {coverageRow}
        <div className={rowClassName}>
          <span>IGST</span>
          <span className={valueClassName}>{formatInr(data.igstAmount || data.taxTotal)}</span>
        </div>
      </>
    );
  }
  return (
    <>
      {coverageRow}
      <div className={rowClassName}>
        <span>CGST</span>
        <span className={valueClassName}>{formatInr(data.cgstAmount)}</span>
      </div>
      <div className={rowClassName}>
        <span>SGST</span>
        <span className={valueClassName}>{formatInr(data.sgstAmount)}</span>
      </div>
    </>
  );
}

function PaymentSummaryRows({
  data,
  paidLabel = "Total Amount Paid",
  balanceLabel = "Balance Due",
  paidClassName = "flex justify-between text-emerald-700 font-semibold pt-0.5",
  balancePositiveClassName = "flex justify-between font-bold text-amber-700",
  balanceClearedClassName = "flex justify-between font-bold text-emerald-700",
  statusClassName = "flex justify-between text-[10px] font-semibold pt-0.5",
  valueClassName = "font-mono",
}: {
  data: InvoiceTemplateData;
  paidLabel?: string;
  balanceLabel?: string;
  paidClassName?: string;
  balancePositiveClassName?: string;
  balanceClearedClassName?: string;
  statusClassName?: string;
  valueClassName?: string;
}) {
  if (data.kind === "quotation" || data.balanceDue === undefined) return null;
  const paid = Math.max(0, Number(data.paidAmount ?? 0));
  const balance = Math.max(0, Number(data.balanceDue ?? 0));
  const statusLabel =
    data.status && /^covered\b/i.test(data.status)
      ? data.status
      : balance <= 0
        ? "Fully Paid"
        : paid > 0
          ? "Partially Paid"
          : "Unpaid";
  const statusToneClass =
    balance <= 0
      ? "text-emerald-700"
      : paid > 0
        ? "text-amber-700"
        : "text-rose-600";

  return (
    <>
      {data.paidAmount !== undefined && (
        <div className={paidClassName}>
          <span>{paidLabel}</span>
          <span className={valueClassName}>{formatInr(paid)}</span>
        </div>
      )}
      {Number(data.advanceAppliedAmount || 0) > 0 && (
        <div className="flex justify-between text-sky-700 font-semibold pt-0.5">
          <span>Advance Applied</span>
          <span className={valueClassName}>-{formatInr(Number(data.advanceAppliedAmount))}</span>
        </div>
      )}
      {Number(data.refundedAmount || 0) > 0 && (
        <div className="flex justify-between text-rose-700 font-semibold pt-0.5">
          <span>Refunded to Customer</span>
          <span className={valueClassName}>-{formatInr(Number(data.refundedAmount))}</span>
        </div>
      )}
      <div className={balance <= 0 ? balanceClearedClassName : balancePositiveClassName}>
        <span>{balanceLabel}</span>
        <span className={valueClassName}>{formatInr(balance)}</span>
      </div>
      <div className={statusClassName}>
        <span className="text-slate-500">Payment Status</span>
        <span className={statusToneClass}>{statusLabel}</span>
      </div>
      {balance > 0 && data.dueDate && (
        <div className="flex justify-between text-[10px] text-slate-600">
          <span>Due Date</span>
          <span className={cn(valueClassName, "font-semibold")}>{data.dueDate}</span>
        </div>
      )}
    </>
  );
}

function PartySegmentTag({ party }: { party: InvoiceTemplateData["party"] }) {
  if (party.customerSegment !== "B2B") return null;
  return (
    <span className="inline-flex items-center rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wide text-indigo-700 align-middle">
      B2B
    </span>
  );
}

function BrandLogo({
  branding,
  darkBg = false,
  maxHeight = 42,
}: {
  branding: CompanyBranding;
  darkBg?: boolean;
  maxHeight?: number;
}) {
  const safeLogoUrl = sanitizeRenderUrl(branding.logoUrl);
  if (branding.showLogoOnInvoice && safeLogoUrl) {
    return (
      <img
        src={safeLogoUrl}
        alt={branding.companyName || "Company Logo"}
        style={{ maxHeight: `${Math.min(branding.logoHeight || 44, maxHeight)}px` }}
        className={cn("object-contain", darkBg && "rounded bg-white/95 px-2 py-1")}
      />
    );
  }
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-md text-sm font-black",
          darkBg ? "bg-white text-slate-900" : "bg-slate-900 text-white"
        )}
      >
        {(branding.companyName || "S").charAt(0).toUpperCase()}
      </div>
      <span className={cn("text-base font-extrabold tracking-tight", darkBg ? "text-white" : "text-slate-900")}>
        {branding.companyName}
      </span>
    </div>
  );
}

function RemittanceBlock({
  branding,
  qrSize = 68,
  kind,
}: {
  branding: CompanyBranding;
  qrSize?: number;
  kind?: InvoiceTemplateData["kind"];
}) {
  if (kind === "purchase" || !branding.showBankDetailsOnInvoice) return null;
  const showBank = branding.paymentDisplayMode !== "upi_qr_only";
  const showQr = branding.paymentDisplayMode !== "bank_only";

  return (
    <div className="pdf-avoid-break flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-[11px] text-slate-700">
      {showBank && (
        <div className="space-y-0.5 min-w-[170px] flex-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Bank &amp; Remittance Details
          </div>
          {branding.bankName && (
            <p>
              <span className="font-semibold text-slate-900">Bank:</span> {branding.bankName}
            </p>
          )}
          {branding.accountNumber && (
            <p className="font-mono">
              <span className="font-sans font-semibold text-slate-900">A/C No:</span> {branding.accountNumber}
            </p>
          )}
          <p className="font-mono">
            {branding.ifscCode && (
              <>
                <span className="font-sans font-semibold text-slate-900">IFSC:</span> {branding.ifscCode}
              </>
            )}
            {branding.branchName && (
              <span className="font-sans text-slate-500"> · {branding.branchName}</span>
            )}
          </p>
        </div>
      )}
      {showQr && (
        <div className="shrink-0">
          <UpiPaymentQrBox
            upiId={branding.upiId || ""}
            payeeName={branding.upiPayeeName || branding.companyName}
            customQrUrl={sanitizeRenderUrl(branding.customUpiQrUrl)}
            sourceType={branding.upiQrSourceType}
            size={qrSize}
            variant="inline"
          />
        </div>
      )}
    </div>
  );
}

function SignatoryBlock({
  branding,
  showCustomerSign = true,
  kind,
}: {
  branding: CompanyBranding;
  showCustomerSign?: boolean;
  kind?: InvoiceTemplateData["kind"];
}) {
  const safeStampUrl = sanitizeRenderUrl(branding.stampUrl);
  const safeSignatureUrl = sanitizeRenderUrl(branding.signatureUrl);
  const isPurchase = kind === "purchase";
  return (
    <div className="pdf-avoid-break flex items-end justify-between gap-6 pt-1">
      {showCustomerSign ? (
        <div className="space-y-1 text-left">
          <div className="h-9 w-36 border-b border-dashed border-slate-300" />
          <p className="text-[11px] font-bold text-slate-800">
            {isPurchase ? "Supplier / Vendor Acknowledgement" : "Customer Acknowledgement"}
          </p>
          <p className="text-[9px] text-slate-500">
            {isPurchase ? "Authorized vendor / dispatch confirmation" : "Received goods/services in good condition"}
          </p>
        </div>
      ) : (
        <div />
      )}

      <div className="flex flex-col items-end space-y-1 text-right">
        <p className="text-[10px] font-semibold text-slate-500">For {branding.companyName}</p>
        <div className="flex min-h-[42px] items-center justify-end gap-2">
          {branding.showStampOnInvoice && safeStampUrl && (
            <img
              src={safeStampUrl}
              alt="Company Seal"
              className="h-11 w-11 -rotate-6 object-contain opacity-90"
            />
          )}
          {branding.showSignatureOnInvoice && safeSignatureUrl ? (
            <img
              src={safeSignatureUrl}
              alt="Authorized Signature"
              className="h-10 max-w-[140px] object-contain"
            />
          ) : (
            <div className="h-8 w-36 border-b border-dashed border-slate-300" />
          )}
        </div>
        <div className="w-40 border-t border-slate-300 pt-1">
          <p className="truncate text-[11px] font-bold text-slate-900">
            {branding.signatoryName || branding.companyName}
          </p>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
            {branding.signatoryDesignation || "Authorized Signatory"}
          </p>
        </div>
      </div>
    </div>
  );
}

function TermsFooterBlock({
  branding,
  notes,
}: {
  branding: CompanyBranding;
  notes?: string;
}) {
  const terms = branding.termsAndConditions || branding.invoiceNotes;
  const hasBottomMeta = Boolean(branding.jurisdiction || branding.footerText);
  if (!terms && !notes && !hasBottomMeta) return null;

  return (
    <div className="pdf-avoid-break space-y-2 border-t border-slate-200 pt-3 text-[10px] text-slate-600">
      {(terms || notes) && (
        <div className={cn("grid gap-3", terms && notes ? "grid-cols-2" : "grid-cols-1")}>
          {terms && (
            <div>
              <span className="font-bold uppercase tracking-wider text-slate-800 block mb-0.5 text-[9px]">
                Terms &amp; Conditions
              </span>
              <p className="whitespace-pre-line leading-relaxed">{terms}</p>
            </div>
          )}
          {notes && (
            <div>
              <span className="font-bold uppercase tracking-wider text-slate-800 block mb-0.5 text-[9px]">
                Document Notes
              </span>
              <p className="leading-relaxed">{notes}</p>
            </div>
          )}
        </div>
      )}
      {hasBottomMeta && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[9px] text-slate-500">
          <span>{branding.jurisdiction || ""}</span>
          <span className="font-medium text-slate-600">{branding.footerText || ""}</span>
        </div>
      )}
    </div>
  );
}

function SheetFooterSlot({
  branding,
  notes,
  showCustomerSign = true,
  kind,
  className,
}: {
  branding: CompanyBranding;
  notes?: string;
  showCustomerSign?: boolean;
  kind?: InvoiceTemplateData["kind"];
  className?: string;
}) {
  return (
    <div className={cn("mt-auto pt-5 space-y-3 pdf-avoid-break", className)}>
      <SignatoryBlock branding={branding} showCustomerSign={showCustomerSign} kind={kind} />
      <TermsFooterBlock branding={branding} notes={notes} />
    </div>
  );
}

/* 1. Professional Corporate — Navy executive banner, dual cards, structured ledger */
function ProfessionalCorporateTemplate({ data, branding }: { data: InvoiceTemplateData; branding: CompanyBranding }) {
  const contactLine = [branding.companyEmail, branding.companyPhone, branding.websiteUrl]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="a4-sheet w-full bg-white text-slate-800 font-sans border border-slate-200 rounded-lg overflow-hidden shadow-xs flex flex-col min-h-[960px] print:border-0 print:rounded-none print:shadow-none print:overflow-visible">
      {/* Executive Navy Header Band */}
      <div className="bg-slate-900 text-white px-5 py-4 flex flex-wrap items-start justify-between gap-4 border-b-4 border-amber-500">
        <div className="space-y-1.5 max-w-[60%]">
          <BrandLogo branding={branding} darkBg />
          {branding.companyTagline && (
            <p className="text-[11px] text-slate-300">{branding.companyTagline}</p>
          )}
          <div className="text-[10px] text-slate-300 space-y-0.5 pt-1">
            {[branding.addressLine1, branding.addressLine2].filter(Boolean).length > 0 && (
              <p>{[branding.addressLine1, branding.addressLine2].filter(Boolean).join(", ")}</p>
            )}
            {contactLine && <p>{contactLine}</p>}
            <p className="font-semibold text-amber-300">
              {hasGstTax(data) ? `GSTIN: ${branding.gstin || "—"}` : ""}
              {branding.panNumber ? `${hasGstTax(data) ? " | " : ""}PAN: ${branding.panNumber}` : ""}
            </p>
          </div>
        </div>
        <div className="text-right space-y-1">
          <div className="inline-block rounded bg-amber-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-slate-950">
            {resolveInvoiceTitle(data)}
          </div>
          <div className="font-mono text-lg font-bold text-white">{data.documentNumber}</div>
          <div className="text-[10px] text-slate-300 space-y-0.5">
            <p>Issue Date: <span className="font-semibold text-white">{data.issueDate}</span></p>
            {data.dueDate && <p>Due Date: <span className="font-semibold text-white">{data.dueDate}</span></p>}
            {data.validUntil && <p>Valid Until: <span className="font-semibold text-white">{data.validUntil}</span></p>}
            {branding.invoiceCopyType && <p className="text-slate-400 italic">{branding.invoiceCopyType}</p>}
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col p-5 space-y-4 print:px-0 print:pt-4 print:pb-0">
        {/* Dual Party & Supply Info Cards */}
        <div className="grid grid-cols-2 gap-4 text-[11px]">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{data.partyLabel}</span>
            <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
              <span>{data.party.name}</span>
              <PartySegmentTag party={data.party} />
            </p>
            {data.party.address && <p className="text-slate-600">{data.party.address}</p>}
            <p className="text-slate-600">
              {[data.party.phone, data.party.email].filter(Boolean).join(" · ")}
            </p>
            {data.party.gstin && <p className="font-mono text-[10px] font-semibold text-slate-800">GSTIN: {data.party.gstin}</p>}
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Dispatch &amp; Tax Metadata</span>
            {data.shippingAddress && <p className="text-slate-700"><span className="font-semibold">Ship To:</span> {data.shippingAddress}</p>}
            <p className="text-slate-700"><span className="font-semibold">Place of Supply:</span> {data.placeOfSupply || `${branding.stateName || "Telangana"} (${branding.stateCode || "36"})`}</p>
            {data.status && (
              <p className="text-slate-700">
                <span className="font-semibold">Status:</span>{" "}
                <span className="inline-block rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-800">{data.status}</span>
              </p>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="bg-slate-900 text-white text-[10px] uppercase tracking-wider">
                <th className="p-2.5 w-8 text-center">#</th>
                <th className="p-2.5">Description</th>
                <th className="p-2.5 text-center w-16">HSN</th>
                <th className="p-2.5 text-center w-14">Qty</th>
                <th className="p-2.5 text-right w-24">Rate</th>
                <th className="p-2.5 text-right w-20">Disc.</th>
                {hasGstTax(data) && <th className="p-2.5 text-right w-16">GST</th>}
                <th className="p-2.5 text-right w-28">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.items.map((item, idx) => (
                <tr key={item.id} className={idx % 2 === 1 ? "bg-slate-50/60" : "bg-white"}>
                  <td className="p-2.5 text-center text-slate-500">{idx + 1}</td>
                  <td className="p-2.5">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    {item.description && <p className="text-[10px] text-slate-500">{item.description}</p>}
                  </td>
                  <td className="p-2.5 text-center font-mono text-slate-600">{item.hsn || "—"}</td>
                  <td className="p-2.5 text-center font-semibold">{item.quantity}</td>
                  <td className="p-2.5 text-right font-mono">{formatInr(item.unitPrice)}</td>
                  <td className="p-2.5 text-right font-mono text-slate-500">{item.discountAmount ? formatInr(item.discountAmount) : "—"}</td>
                  {hasGstTax(data) && <td className="p-2.5 text-right">{item.gstRate}%</td>}
                  <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatInr(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Remittance & Totals */}
        <div className="grid grid-cols-12 gap-5 items-start">
          <div className="col-span-7 min-w-0 space-y-2">
            <RemittanceBlock branding={branding} kind={data.kind} />
            <p className="text-[10px] italic text-slate-500">
              <span className="font-semibold not-italic text-slate-700">Amount in Words:</span> {numberToWordsINR(data.grandTotal)}
            </p>
          </div>
          <div className="col-span-5 min-w-0 pdf-avoid-break rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 text-[11px]">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono">{formatInr(data.subtotal)}</span>
            </div>
            {data.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Total Discount</span>
                <span className="font-mono">- {formatInr(data.discountTotal)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Taxable Value</span>
              <span className="font-mono">{formatInr(data.taxableAmount)}</span>
            </div>
            <TaxBreakdownRows data={data} rowClassName="flex justify-between text-slate-600" />
            <div className="flex justify-between border-t border-slate-300 pt-2 text-sm font-black text-slate-900">
              <span>Grand Total</span>
              <span className="font-mono">{formatInr(data.grandTotal)}</span>
            </div>
            <PaymentSummaryRows
              data={data}
              paidClassName="flex justify-between text-[11px] font-semibold text-emerald-700 pt-0.5"
              balancePositiveClassName="flex justify-between text-[11px] font-bold text-amber-700"
              balanceClearedClassName="flex justify-between text-[11px] font-bold text-emerald-700"
            />
          </div>
        </div>

        <SheetFooterSlot branding={branding} notes={data.notes} kind={data.kind} />
      </div>
    </div>
  );
}

/* 2. Modern Minimal — Swiss editorial typography, hairline borders, airy layout */
function ModernMinimalTemplate({ data, branding }: { data: InvoiceTemplateData; branding: CompanyBranding }) {
  const contactLine = [
    branding.companyEmail,
    branding.companyPhone,
    `GSTIN ${branding.gstin || "—"}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const addressLine = [branding.addressLine1, branding.addressLine2].filter(Boolean).join(", ");
  return (
    <div className="a4-sheet w-full bg-white text-slate-800 font-sans p-7 flex flex-col gap-6 border border-slate-200 rounded-lg min-h-[960px] print:border-0 print:rounded-none print:shadow-none print:p-0 print:overflow-visible">
      {/* Minimal Header */}
      <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-5">
        <div className="space-y-1.5">
          <BrandLogo branding={branding} maxHeight={38} />
          {addressLine && <p className="text-[11px] text-slate-500 max-w-sm">{addressLine}</p>}
          <p className="text-[10px] text-slate-400">{contactLine}</p>
        </div>
        <div className="text-right space-y-1.5">
          <p className="text-2xl font-light tracking-tight text-slate-900">{resolveInvoiceTitle(data)}</p>
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-mono font-semibold text-slate-800">
            <span>{data.documentNumber}</span>
            {data.status && <span className="text-[10px] font-sans text-slate-500">· {data.status}</span>}
          </div>
        </div>
      </div>

      {/* 3-Column Editorial Metadata */}
      <div className="grid grid-cols-3 gap-6 text-[11px]">
        <div className="space-y-1">
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Issued By</span>
          <p className="font-semibold text-slate-900">{branding.companyName}</p>
          {branding.panNumber && <p className="text-slate-500">PAN: {branding.panNumber}</p>}
          <p className="text-slate-500">
            {branding.stateName || "Telangana"} ({branding.stateCode || "36"})
          </p>
        </div>
        <div className="space-y-1">
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{data.partyLabel}</span>
          <p className="font-semibold text-slate-900 flex items-center gap-1.5 flex-wrap">
            <span>{data.party.name}</span>
            <PartySegmentTag party={data.party} />
          </p>
          {data.party.address && <p className="text-slate-500">{data.party.address}</p>}
          {data.party.gstin && <p className="font-mono text-[10px] text-slate-600">GSTIN: {data.party.gstin}</p>}
        </div>
        <div className="space-y-1 text-right">
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Dates</span>
          <p className="text-slate-700">Issued: <span className="font-semibold">{data.issueDate}</span></p>
          {data.dueDate && <p className="text-slate-700">Due: <span className="font-semibold">{data.dueDate}</span></p>}
          {data.validUntil && <p className="text-slate-700">Valid Until: <span className="font-semibold">{data.validUntil}</span></p>}
        </div>
      </div>

      {/* Borderless Airy Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead>
            <tr className="border-b-2 border-slate-900 text-[10px] uppercase tracking-widest text-slate-500">
              <th className="py-2.5 pr-3">Item &amp; Description</th>
              <th className="py-2.5 px-2 text-center w-14">Qty</th>
              <th className="py-2.5 px-2 text-right w-24">Rate</th>
              <th className="py-2.5 px-2 text-right w-20">Disc.</th>
              {hasGstTax(data) && <th className="py-2.5 px-2 text-right w-16">Tax</th>}
              <th className="py-2.5 pl-2 text-right w-28">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 pr-3">
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  {item.description && <p className="text-[10px] text-slate-400">{item.description}</p>}
                </td>
                <td className="py-3 px-2 text-center text-slate-700">{item.quantity}</td>
                <td className="py-3 px-2 text-right font-mono text-slate-700">{formatInr(item.unitPrice)}</td>
                <td className="py-3 px-2 text-right font-mono text-slate-400">{item.discountAmount ? formatInr(item.discountAmount) : "—"}</td>
                {hasGstTax(data) && <td className="py-3 px-2 text-right text-slate-500">{item.gstRate}%</td>}
                <td className="py-3 pl-2 text-right font-mono font-semibold text-slate-900">{formatInr(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals & Compact Remittance */}
      <div className="flex flex-row justify-between gap-6 border-t border-slate-200 pt-5">
        <div className="flex-1 max-w-md">
          <RemittanceBlock branding={branding} qrSize={64} kind={data.kind} />
        </div>
        <div className="w-64 pdf-avoid-break space-y-1.5 text-[11px] ml-auto">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal</span>
            <span className="font-mono">{formatInr(data.subtotal)}</span>
          </div>
          {data.discountTotal > 0 && (
            <div className="flex justify-between text-slate-500">
              <span>Discount</span>
              <span className="font-mono">- {formatInr(data.discountTotal)}</span>
            </div>
          )}
          <TaxBreakdownRows data={data} rowClassName="flex justify-between text-slate-500" />
          <div className="flex justify-between border-t-2 border-slate-900 pt-2 text-base font-bold text-slate-900">
            <span>Payable</span>
            <span className="font-mono">{formatInr(data.grandTotal)}</span>
          </div>
          <PaymentSummaryRows
            data={data}
            paidClassName="flex justify-between text-[11px] font-semibold text-emerald-700 pt-1"
            balancePositiveClassName="flex justify-between text-[11px] font-bold text-amber-700"
            balanceClearedClassName="flex justify-between text-[11px] font-bold text-emerald-700"
          />
        </div>
      </div>

      <SheetFooterSlot branding={branding} notes={data.notes} showCustomerSign={false} kind={data.kind} />
    </div>
  );
}

/* 3. GST Tax Invoice — Double-bordered statutory Indian GST grid with CGST/SGST/IGST */
function GstTaxInvoiceTemplate({ data, branding }: { data: InvoiceTemplateData; branding: CompanyBranding }) {
  const gstContact = [
    branding.companyPhone ? `Ph: ${branding.companyPhone}` : "",
    branding.companyEmail ? `Email: ${branding.companyEmail}` : "",
  ]
    .filter(Boolean)
    .join(" | ");
  return (
    <div className="a4-sheet w-full bg-white text-slate-900 font-sans border-2 border-slate-800 p-3 print:p-2.5 flex flex-col gap-3 min-h-[960px] text-[11px]">
      {/* Top Statutory Bar */}
      <div className="flex items-center justify-between border-b-2 border-slate-800 pb-2">
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
          {branding.invoiceCopyType || "Original for Recipient"}
        </span>
        <h2 className="text-base font-black uppercase tracking-wider text-slate-900">{resolveInvoiceTitle(data)}</h2>
        <span className="font-mono text-xs font-bold">{data.documentNumber}</span>
      </div>

      {/* Seller & Invoice Grid */}
      <div className="grid grid-cols-12 border border-slate-700">
        <div className="col-span-7 p-3 border-r border-slate-700 space-y-1">
          <div className="flex items-center gap-3">
            <BrandLogo branding={branding} maxHeight={38} />
          </div>
          {[branding.addressLine1, branding.addressLine2].filter(Boolean).length > 0 && (
            <p className="text-[10px] text-slate-600 pt-1">
              {[branding.addressLine1, branding.addressLine2].filter(Boolean).join(", ")}
            </p>
          )}
          {gstContact && <p className="text-[10px] text-slate-600">{gstContact}</p>}
          <p className="text-[10px] font-bold text-slate-900">
            GSTIN/UIN: <span className="font-mono">{branding.gstin || "—"}</span> | State: {branding.stateName || "Telangana"} ({branding.stateCode || "36"})
            {branding.panNumber ? ` | PAN: ${branding.panNumber}` : ""}
          </p>
        </div>
        <div className="col-span-5 grid grid-cols-2 text-[10px]">
          <div className="p-2 border-b border-r border-slate-300">
            <span className="text-slate-500 block">Invoice No.</span>
            <span className="font-mono font-bold">{data.documentNumber}</span>
          </div>
          <div className="p-2 border-b border-slate-300">
            <span className="text-slate-500 block">Dated</span>
            <span className="font-bold">{data.issueDate}</span>
          </div>
          <div className="p-2 border-r border-slate-300">
            <span className="text-slate-500 block">Place of Supply</span>
            <span className="font-bold">{data.placeOfSupply || `${branding.stateName || "Telangana"} (${branding.stateCode || "36"})`}</span>
          </div>
          <div className="p-2">
            <span className="text-slate-500 block">{data.dueDate ? "Due Date" : "Valid Until"}</span>
            <span className="font-bold">{data.dueDate || data.validUntil || "Immediate"}</span>
          </div>
        </div>
      </div>

      {/* Buyer Details Box */}
      <div className="border border-slate-700 p-3 space-y-0.5 text-[10px]">
        <span className="font-bold uppercase tracking-wider text-slate-500 text-[9px]">{data.partyLabel}</span>
        <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
          <span>{data.party.name}</span>
          <PartySegmentTag party={data.party} />
        </p>
        {data.party.address && <p className="text-slate-600">{data.party.address}</p>}
        <p className="font-semibold">
          GSTIN/UIN: <span className="font-mono">{data.party.gstin || "Unregistered"}</span>
          {data.party.stateName ? ` | State: ${data.party.stateName} (${data.party.stateCode || "—"})` : ""}
        </p>
      </div>

      {/* Statutory HSN & Tax Table */}
      <div className="overflow-x-auto border border-slate-700">
        <table className="w-full border-collapse text-left text-[10px]">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-700 font-bold uppercase">
              <th className="p-1.5 border-r border-slate-300 w-7 text-center">Sl</th>
              <th className="p-1.5 border-r border-slate-300">Description of Goods / Services</th>
              <th className="p-1.5 border-r border-slate-300 text-center w-14">HSN/SAC</th>
              <th className="p-1.5 border-r border-slate-300 text-center w-10">Qty</th>
              <th className="p-1.5 border-r border-slate-300 text-right w-20">Rate</th>
              <th className="p-1.5 border-r border-slate-300 text-right w-16">Disc.</th>
              <th className="p-1.5 border-r border-slate-300 text-right w-20">Taxable</th>
              {hasGstTax(data) && <th className="p-1.5 border-r border-slate-300 text-right w-12">GST %</th>}
              <th className="p-1.5 text-right w-24">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300">
            {data.items.map((item, idx) => (
              <tr key={item.id}>
                <td className="p-1.5 border-r border-slate-300 text-center">{idx + 1}</td>
                <td className="p-1.5 border-r border-slate-300 font-semibold">{item.name}</td>
                <td className="p-1.5 border-r border-slate-300 text-center font-mono">{item.hsn || "8421"}</td>
                <td className="p-1.5 border-r border-slate-300 text-center">{item.quantity}</td>
                <td className="p-1.5 border-r border-slate-300 text-right font-mono">{formatInr(item.unitPrice)}</td>
                <td className="p-1.5 border-r border-slate-300 text-right font-mono">{item.discountAmount ? formatInr(item.discountAmount) : "0.00"}</td>
                <td className="p-1.5 border-r border-slate-300 text-right font-mono">{formatInr(item.taxableAmount)}</td>
                {hasGstTax(data) && <td className="p-1.5 border-r border-slate-300 text-right">{item.gstRate}%</td>}
                <td className="p-1.5 text-right font-mono font-bold">{formatInr(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* GST Tax Summary & Amount in Words */}
      <div className="grid grid-cols-12 border border-slate-700">
        <div className="col-span-7 p-3 border-r border-slate-700 space-y-2">
          <div>
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Amount Chargeable (in words)</span>
            <p className="font-bold text-slate-900">{numberToWordsINR(data.grandTotal)}</p>
          </div>
          <RemittanceBlock branding={branding} qrSize={60} kind={data.kind} />
        </div>
        <div className="col-span-5 pdf-avoid-break p-3 space-y-1 text-[10px]">
          <div className="flex justify-between">
            <span>{hasGstTax(data) ? "Taxable Value" : "Subtotal"}</span>
            <span className="font-mono font-semibold">{formatInr(data.taxableAmount)}</span>
          </div>
          {data.discountTotal !== undefined && data.discountTotal > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span className="font-mono">-{formatInr(data.discountTotal)}</span>
            </div>
          )}
          <TaxBreakdownRows data={data} />
          <div className="flex justify-between border-t border-slate-700 pt-1.5 text-sm font-black">
            <span>Invoice Total</span>
            <span className="font-mono">{formatInr(data.grandTotal)}</span>
          </div>
          <PaymentSummaryRows data={data} />
        </div>
      </div>

      <SheetFooterSlot branding={branding} notes={data.notes} kind={data.kind} />
    </div>
  );
}

/* 4. Supermarket / Retail POS Thermal Billing Receipt (80mm / 58mm) */
function PosReceiptBarcode({ code }: { code: string }) {
  const safeCode = (code || "POS-0001").toUpperCase();
  const bars = Array.from({ length: 44 }, (_, idx) => {
    const ch = safeCode.charCodeAt(idx % safeCode.length);
    const width = ((ch + idx * 3) % 3) + 1;
    const gap = ((ch + idx) % 2) + 1;
    return { x: idx * 4, width, gap };
  });

  return (
    <div className="flex flex-col items-center gap-1 pt-1">
      <svg
        width="176"
        height="28"
        viewBox="0 0 176 28"
        className="max-w-full"
        aria-label={`Barcode ${safeCode}`}
      >
        {bars.map((b, i) => (
          <rect key={i} x={b.x} y={0} width={b.width} height={24} fill="#0f172a" />
        ))}
      </svg>
      <span className="text-[9px] tracking-[0.22em] font-mono text-slate-700">*{safeCode}*</span>
    </div>
  );
}

function PosThermalReceiptTemplate({
  data,
  branding,
  posWidth = "80mm",
}: {
  data: InvoiceTemplateData;
  branding: CompanyBranding;
  posWidth?: PosReceiptWidth;
}) {
  const is58 = posWidth === "58mm";
  const safeLogoUrl = sanitizeRenderUrl(branding.logoUrl);
  const safeCustomQrUrl = sanitizeRenderUrl(branding.customUpiQrUrl);
  const hasUpiQr = Boolean(branding.upiId || safeCustomQrUrl);
  const storeAddress = [branding.addressLine1, branding.addressLine2].filter(Boolean).join(", ");

  return (
    <div
      data-pos-receipt="true"
      data-pos-width={posWidth}
      className={cn(
        "bg-white text-slate-900 font-mono border border-dashed border-slate-300 shadow-xs mx-auto leading-tight",
        is58 ? "w-[219px] max-w-[58mm] p-2.5 text-[9.5px]" : "w-[302px] max-w-[80mm] p-3.5 text-[10.5px]"
      )}
    >
      {/* Store Header */}
      <div className="text-center space-y-1 pb-2 border-b border-dashed border-slate-400">
        {branding.showLogoOnInvoice && safeLogoUrl && (
          <img
            src={safeLogoUrl}
            alt={branding.companyName || "Store Logo"}
            className="mx-auto object-contain mb-1"
            style={{ maxHeight: is58 ? "28px" : "34px", maxWidth: is58 ? "120px" : "160px" }}
          />
        )}
        <p className={cn("font-black uppercase tracking-wide text-slate-950", is58 ? "text-[11px]" : "text-xs")}>
          {branding.companyName || "RETAIL MART"}
        </p>
        {branding.companyTagline && (
          <p className="text-[8.5px] uppercase tracking-wider text-slate-600">{branding.companyTagline}</p>
        )}
        {storeAddress && <p className="text-[9px] text-slate-700">{storeAddress}</p>}
        {branding.companyPhone && <p className="text-[9px] text-slate-700">Tel: {branding.companyPhone}</p>}
        {hasGstTax(data) && branding.gstin && (
          <p className="text-[9px] font-bold text-slate-800">GSTIN: {branding.gstin}</p>
        )}
        <p className="pt-0.5 text-[9.5px] font-extrabold uppercase tracking-widest">
          {hasGstTax(data) ? "*** TAX INVOICE / POS BILL ***" : "*** POS RECEIPT ***"}
        </p>
      </div>

      {/* Bill Meta */}
      <div className="py-2 border-b border-dashed border-slate-400 space-y-0.5 text-[9px]">
        <div className="flex justify-between gap-2">
          <span>Bill No:</span>
          <span className="font-bold text-right">{data.documentNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Date:</span>
          <span className="text-right">{data.issueDate}</span>
        </div>
        {data.cashierName && (
          <div className="flex justify-between gap-2">
            <span>Cashier:</span>
            <span className="text-right truncate">{data.cashierName}</span>
          </div>
        )}
        {data.party.name && (
          <div className="flex justify-between gap-2">
            <span>Customer:</span>
            <span className="text-right truncate inline-flex items-center gap-1">
              <span>{data.party.name}</span>
              <PartySegmentTag party={data.party} />
            </span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span>Pay Mode:</span>
          <span className="font-bold text-right">{data.paymentMethod || "Cash / UPI"}</span>
        </div>
      </div>

      {/* Itemized Rows */}
      <div className="py-2 border-b border-dashed border-slate-400">
        <div className="grid grid-cols-12 font-bold border-b border-dashed border-slate-300 pb-1 mb-1 text-[9px] uppercase">
          <span className="col-span-5">Item</span>
          <span className="col-span-2 text-center">Qty</span>
          <span className="col-span-2 text-right">Rate</span>
          <span className="col-span-3 text-right">Amt</span>
        </div>
        <div className="space-y-1.5">
          {data.items.map((item) => (
            <div key={item.id} className="space-y-0.5">
              <div className="grid grid-cols-12 items-start gap-0.5">
                <span className="col-span-5 font-semibold text-slate-900 break-words">{item.name}</span>
                <span className="col-span-2 text-center">{item.quantity}</span>
                <span className="col-span-2 text-right">{Number(item.unitPrice || 0).toFixed(0)}</span>
                <span className="col-span-3 text-right font-bold">{Number(item.lineTotal || 0).toFixed(2)}</span>
              </div>
              {item.description && (
                <p className="text-[8px] text-slate-500 pl-1">{item.description}</p>
              )}
              {(item.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-[8px] text-slate-600 pl-1">
                  <span>Item Discount</span>
                  <span>-{formatInr(item.discountAmount || 0)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Totals & GST Breakdown */}
      <div className="py-2 space-y-1 text-[9.5px]">
        <div className="flex justify-between">
          <span>Items: {data.items.reduce((s, i) => s + i.quantity, 0)}</span>
          <span>Subtotal: {formatInr(data.subtotal)}</span>
        </div>
        {data.discountTotal > 0 && (
          <div className="flex justify-between text-slate-700">
            <span>Total Discount</span>
            <span>-{formatInr(data.discountTotal)}</span>
          </div>
        )}
        <div className="border-t border-dashed border-slate-300 pt-1 space-y-0.5 text-[8.5px] text-slate-700">
          <TaxBreakdownRows data={data} valueClassName="" />
          {hasGstTax(data) && (
            <div className="flex justify-between font-semibold text-slate-800">
              <span>Total GST</span>
              <span>{formatInr(data.taxTotal)}</span>
            </div>
          )}
        </div>

        <div className="flex justify-between items-center border-y border-dashed border-slate-600 py-1.5 text-xs font-black text-slate-950">
          <span>GRAND TOTAL</span>
          <span>{formatInr(data.grandTotal)}</span>
        </div>

        <PaymentSummaryRows
          data={data}
          paidLabel={`Paid (${data.paymentMethod || "Counter"})`}
          paidClassName="flex justify-between text-[9px]"
          balancePositiveClassName="flex justify-between text-[9px] font-bold"
          balanceClearedClassName="flex justify-between text-[9px] font-bold text-emerald-700"
          statusClassName="flex justify-between text-[9px] font-semibold"
          valueClassName=""
        />
      </div>

      {/* QR & Barcode */}
      {(hasUpiQr || branding.showBankDetailsOnInvoice) && hasUpiQr && (
        <div className="py-2 border-t border-dashed border-slate-400 flex flex-col items-center">
          <span className="text-[8.5px] font-bold uppercase mb-1">Scan & Pay via UPI</span>
          <UpiPaymentQrBox
            upiId={branding.upiId || ""}
            payeeName={branding.upiPayeeName || branding.companyName}
            customQrUrl={safeCustomQrUrl}
            sourceType={branding.upiQrSourceType}
            size={is58 ? 68 : 82}
            variant="compact"
          />
        </div>
      )}

      <div className="pt-2 border-t border-dashed border-slate-400 text-center space-y-1">
        <PosReceiptBarcode code={data.documentNumber} />
        <p className="text-[9px] font-bold uppercase pt-1">
          {branding.footerText || "THANK YOU! VISIT AGAIN"}
        </p>
        {data.kind !== "purchase" && (
          <p className="text-[8px] text-slate-500">E.&O.E. · Goods once sold will not be taken back.</p>
        )}
      </div>
    </div>
  );
}

/* 5. Service & Maintenance Theme 1 — Classic Field & AMC */
function ServiceClassicTemplate({ data, branding }: { data: InvoiceTemplateData; branding: CompanyBranding }) {
  const ctx = data.serviceContext;
  return (
    <div className="a4-sheet w-full bg-white text-slate-800 font-sans border border-emerald-200 rounded-xl overflow-hidden shadow-xs flex flex-col min-h-[960px] print:border-0 print:rounded-none print:shadow-none print:overflow-visible">
      {/* Top Teal Accent Header */}
      <div className="bg-emerald-950 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandLogo branding={branding} darkBg maxHeight={40} />
          <div className="text-[10px] text-emerald-100/90 space-y-0.5">
            {branding.addressLine1 && (
              <p className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {branding.addressLine1}</p>
            )}
            {(branding.companyPhone || branding.companyEmail) && (
              <p className="flex items-center gap-2">
                {branding.companyPhone && (
                  <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {branding.companyPhone}</span>
                )}
                {branding.companyEmail && (
                  <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {branding.companyEmail}</span>
                )}
              </p>
            )}
          </div>
        </div>
        <div className="text-right">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
            <Wrench className="h-3 w-3" /> {resolveInvoiceTitle(data)}
          </span>
          <div className="font-mono text-base font-bold text-white mt-1">{data.documentNumber}</div>
          <p className="text-[10px] text-emerald-200">
            Date: {ctx?.serviceDate || data.issueDate}
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col p-5 space-y-4 print:px-0 print:pt-4 print:pb-0">
        {/* Equipment & Service Request Context Strip */}
        <div className="grid grid-cols-4 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-[10px]">
          <div>
            <span className="text-[9px] font-bold uppercase text-emerald-700 block">Service / Job Ref</span>
            <span className="font-mono font-bold text-slate-900">{ctx?.ticketNumber || data.documentNumber}</span>
          </div>
          <div>
            <span className="text-[9px] font-bold uppercase text-emerald-700 block">Equipment / Asset</span>
            <div className="flex flex-wrap items-center gap-1 mt-0.5">
              <span className="font-semibold text-slate-900">{ctx?.assetName || "Installed Unit"}</span>
              {ctx?.assetCategory && (
                <span className="inline-flex items-center rounded-full bg-emerald-100 border border-emerald-200 px-1.5 py-0.5 text-[8.5px] font-semibold text-emerald-800">
                  {ctx.assetCategory}
                </span>
              )}
            </div>
          </div>
          <div>
            <span className="text-[9px] font-bold uppercase text-emerald-700 block">Serial / AMC Ref</span>
            <span className="font-mono text-slate-800">{ctx?.serialNumber || ctx?.amcRef || "—"}</span>
          </div>
          <div>
            <span className="text-[9px] font-bold uppercase text-emerald-700 block">Coverage / Technician</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
              <ShieldCheck className="h-3 w-3" />
              {ctx?.warrantyStatus || "Standard"}{ctx?.technicianName ? ` · ${ctx.technicianName}` : ""}
            </span>
          </div>
        </div>

        {/* Customer & Seller Summary */}
        <div className="grid grid-cols-2 gap-4 text-[11px]">
          <div className="rounded-lg border border-slate-200 p-3 space-y-0.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{data.partyLabel}</span>
            <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5 flex-wrap">
              <span>{data.party.name}</span>
              <PartySegmentTag party={data.party} />
            </p>
            {data.party.address && <p className="text-slate-600">{data.party.address}</p>}
            <p className="text-slate-500">{[data.party.phone, data.party.email].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3 space-y-0.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Service Provider Tax Info</span>
            <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-emerald-700" /> {branding.companyName}
            </p>
            <p className="text-slate-600">GSTIN: <span className="font-mono">{branding.gstin || "—"}</span></p>
            <p className="text-slate-500">Place of Supply: {data.placeOfSupply || `${branding.stateName || "Telangana"} (${branding.stateCode || "36"})`}</p>
          </div>
        </div>

        {/* Parts & Labour Breakdown Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="bg-emerald-50 text-emerald-950 border-b border-emerald-200 text-[10px] uppercase">
                <th className="p-2.5">Type</th>
                <th className="p-2.5">Part / Service Description</th>
                <th className="p-2.5 text-center w-14">Qty</th>
                <th className="p-2.5 text-right w-24">Rate</th>
                {hasGstTax(data) && <th className="p-2.5 text-right w-16">GST</th>}
                <th className="p-2.5 text-right w-28">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((item) => {
                const badgeLabel =
                  item.itemType === "service"
                    ? "Labour"
                    : item.itemType === "spare_part"
                      ? "Spare"
                      : "Product";
                return (
                  <tr key={item.id}>
                    <td className="p-2.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-700">
                        {badgeLabel}
                      </span>
                    </td>
                    <td className="p-2.5">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      {item.description && <p className="text-[10px] text-slate-500">{item.description}</p>}
                    </td>
                    <td className="p-2.5 text-center">{item.quantity}</td>
                    <td className="p-2.5 text-right font-mono">{formatInr(item.unitPrice)}</td>
                    {hasGstTax(data) && <td className="p-2.5 text-right">{item.gstRate}%</td>}
                    <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatInr(item.lineTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Remittance & Payment Breakdown */}
        <div className="grid grid-cols-12 gap-4 items-start">
          <div className="col-span-7 min-w-0">
            <RemittanceBlock branding={branding} kind={data.kind} />
          </div>
          <div className="col-span-5 min-w-0 pdf-avoid-break rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-1.5 text-[11px]">
            <div className="flex justify-between text-slate-600">
              <span>Taxable Subtotal</span>
              <span className="font-mono">{formatInr(data.taxableAmount)}</span>
            </div>
            {data.discountTotal !== undefined && data.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono">-{formatInr(data.discountTotal)}</span>
              </div>
            )}
            <TaxBreakdownRows data={data} rowClassName="flex justify-between text-slate-600" />
            <div className="flex justify-between border-t border-emerald-200 pt-1.5 text-sm font-black text-emerald-950">
              <span>Net Payable</span>
              <span className="font-mono">{formatInr(data.grandTotal)}</span>
            </div>
            <PaymentSummaryRows
              data={data}
              paidClassName="flex justify-between text-[10px] font-semibold text-emerald-700 pt-0.5"
              balancePositiveClassName="flex justify-between text-[11px] font-bold text-amber-700"
              balanceClearedClassName="flex justify-between text-[11px] font-bold text-emerald-700"
            />
          </div>
        </div>

        <SheetFooterSlot branding={branding} notes={data.notes} kind={data.kind} />
      </div>
    </div>
  );
}

/* 6. Service & Maintenance Theme 2 — Modern Service Executive */
function ServiceModernTemplate({ data, branding }: { data: InvoiceTemplateData; branding: CompanyBranding }) {
  const ctx = data.serviceContext;
  const labourTotal = data.items
    .filter((i) => i.itemType === "service")
    .reduce((s, i) => s + i.taxableAmount, 0);
  const spareTotal = data.items
    .filter((i) => i.itemType !== "service")
    .reduce((s, i) => s + i.taxableAmount, 0);

  return (
    <div className="a4-sheet w-full bg-white text-slate-800 font-sans border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col min-h-[960px] print:border-0 print:rounded-none print:shadow-none print:overflow-visible">
      <div className="border-l-4 border-indigo-600 px-5 py-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap justify-between items-start gap-4">
        <div className="space-y-1.5">
          <BrandLogo branding={branding} maxHeight={42} />
          <div className="text-[10px] text-slate-600 space-y-0.5">
            {branding.addressLine1 && <p>{branding.addressLine1}</p>}
            {(branding.companyPhone || branding.companyEmail) && (
              <p>{[branding.companyPhone, branding.companyEmail].filter(Boolean).join(" · ")}</p>
            )}
            {branding.gstin && <p className="font-mono text-slate-700">GSTIN: {branding.gstin}</p>}
          </div>
        </div>
        <div className="text-right space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            <Wrench className="h-3 w-3" /> Service Invoice
          </span>
          <div className="text-lg font-black font-mono text-slate-900">{data.documentNumber}</div>
          <p className="text-[10px] text-slate-500 flex items-center justify-end gap-1">
            <Calendar className="h-3 w-3 text-indigo-600" />
            Service Date: {ctx?.serviceDate || data.issueDate}
          </p>
          {data.paymentMethod && (
            <p className="text-[10px] text-slate-500">Payment: {data.paymentMethod}</p>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col p-5 space-y-4 print:px-0 print:pt-4 print:pb-0">
        {/* Customer & Dispatch Cards */}
        <div className="grid grid-cols-2 gap-4 text-[11px]">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600">{data.partyLabel}</span>
            <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5 flex-wrap">
              <span>{data.party.name}</span>
              <PartySegmentTag party={data.party} />
            </p>
            {data.party.address && <p className="text-slate-600">{data.party.address}</p>}
            <p className="text-slate-500">{[data.party.phone, data.party.email].filter(Boolean).join(" · ")}</p>
            {data.party.gstin && <p className="font-mono text-[10px] text-slate-700">GSTIN: {data.party.gstin}</p>}
          </div>
          <div className="rounded-lg bg-indigo-50/40 border border-indigo-200 p-3.5 space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
              <UserCheck className="h-3 w-3" /> Technician & Equipment Dispatch
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-bold text-slate-900 text-xs">{ctx?.assetName || "Serviced Equipment"}</p>
              {ctx?.assetCategory && (
                <span className="inline-flex items-center rounded-full bg-indigo-100 border border-indigo-200 px-2 py-0.5 text-[9px] font-semibold text-indigo-700">
                  {ctx.assetCategory}
                </span>
              )}
            </div>
            <p className="text-slate-600">
              Technician: <span className="font-semibold text-slate-800">{ctx?.technicianName || "Assigned Engineer"}</span>
              {ctx?.technicianPhone ? ` (${ctx.technicianPhone})` : ""}
            </p>
            <p className="text-slate-600 font-mono text-[10px]">
              Ticket: {ctx?.ticketNumber || data.documentNumber} · S/N: {ctx?.serialNumber || "—"}
            </p>
            <p className="text-[10px] font-semibold text-indigo-700">
              {ctx?.visitType || "Maintenance Visit"} · {ctx?.warrantyStatus || "Standard"}
            </p>
          </div>
        </div>

        {/* Line Items */}
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="bg-slate-900 text-white text-[10px] uppercase">
                <th className="p-2.5">Category</th>
                <th className="p-2.5">Service / Spare Description</th>
                <th className="p-2.5 text-center w-14">Qty</th>
                <th className="p-2.5 text-right w-24">Rate</th>
                {hasGstTax(data) && <th className="p-2.5 text-right w-16">GST %</th>}
                <th className="p-2.5 text-right w-28">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((item) => (
                <tr key={item.id}>
                  <td className="p-2.5">
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase",
                        item.itemType === "service"
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-amber-50 text-amber-800"
                      )}
                    >
                      {item.itemType === "service" ? "Labour" : "Spare Part"}
                    </span>
                  </td>
                  <td className="p-2.5">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    {item.description && <p className="text-[10px] text-slate-500">{item.description}</p>}
                  </td>
                  <td className="p-2.5 text-center">{item.quantity}</td>
                  <td className="p-2.5 text-right font-mono">{formatInr(item.unitPrice)}</td>
                  {hasGstTax(data) && <td className="p-2.5 text-right">{item.gstRate}%</td>}
                  <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatInr(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-12 gap-4 items-start">
          <div className="col-span-7 min-w-0">
            <RemittanceBlock branding={branding} kind={data.kind} />
          </div>
          <div className="col-span-5 min-w-0 pdf-avoid-break rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 text-[11px]">
            <div className="flex justify-between text-slate-600">
              <span>Taxable Value</span>
              <span className="font-mono">{formatInr(data.taxableAmount)}</span>
            </div>
            {data.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono">-{formatInr(data.discountTotal)}</span>
              </div>
            )}
            <TaxBreakdownRows data={data} rowClassName="flex justify-between text-slate-600" />
            <div className="flex justify-between border-t border-slate-300 pt-1.5 text-sm font-black text-indigo-950">
              <span>Grand Total</span>
              <span className="font-mono">{formatInr(data.grandTotal)}</span>
            </div>
            <PaymentSummaryRows
              data={data}
              paidClassName="flex justify-between text-[10px] font-semibold text-emerald-700 pt-0.5"
              balancePositiveClassName="flex justify-between text-[11px] font-bold text-amber-700"
              balanceClearedClassName="flex justify-between text-[11px] font-bold text-emerald-700"
            />
          </div>
        </div>

        <SheetFooterSlot branding={branding} notes={data.notes} kind={data.kind} />
      </div>
    </div>
  );
}

/* 7. Service & Maintenance Theme 3 — Technical Job Sheet & AMC */
function ServiceTechnicalTemplate({ data, branding }: { data: InvoiceTemplateData; branding: CompanyBranding }) {
  const ctx = data.serviceContext;
  return (
    <div className="a4-sheet w-full bg-white text-slate-900 font-sans border-2 border-slate-800 p-3 print:p-2.5 flex flex-col gap-3 min-h-[960px]">
      <div className="flex flex-wrap justify-between items-start gap-4 border-b-2 border-slate-800 pb-3">
        <div>
          <BrandLogo branding={branding} maxHeight={38} />
          {branding.addressLine1 && <p className="text-[10px] text-slate-600 mt-1">{branding.addressLine1}</p>}
          <p className="text-[10px] text-slate-700 font-mono">
            GSTIN: {branding.gstin || "—"} {branding.panNumber ? `| PAN: ${branding.panNumber}` : ""}
          </p>
        </div>
        <div className="text-right">
          <div className="inline-block border-2 border-slate-800 px-3 py-1 text-[11px] font-black uppercase tracking-widest">
            {hasGstTax(data) ? "TECHNICAL JOB SHEET & TAX INVOICE" : "TECHNICAL JOB SHEET"}
          </div>
          <p className="font-mono text-sm font-black mt-1.5">{data.documentNumber}</p>
          <p className="text-[10px] text-slate-600">
            Service Date: {ctx?.serviceDate || data.issueDate} · Status: {data.status || "Completed"}
          </p>
        </div>
      </div>

      {/* Asset & Job Specification Matrix */}
      <div className="grid grid-cols-4 border border-slate-400 text-[10px]">
        <div className="p-2 border-b border-r border-slate-300">
          <span className="text-[8.5px] font-bold uppercase text-slate-500 block">Job / Ticket #</span>
          <span className="font-mono font-bold">{ctx?.ticketNumber || data.documentNumber}</span>
        </div>
        <div className="p-2 border-b border-r border-slate-300">
          <span className="text-[8.5px] font-bold uppercase text-slate-500 block">Asset / Machine</span>
          <div className="flex flex-wrap items-center gap-1 mt-0.5">
            <span className="font-semibold">{ctx?.assetName || "Service Equipment"}</span>
            {ctx?.assetCategory && (
              <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-300 px-1.5 py-0.5 text-[8px] font-semibold text-slate-700">
                {ctx.assetCategory}
              </span>
            )}
          </div>
        </div>
        <div className="p-2 border-b border-r border-slate-300">
          <span className="text-[8.5px] font-bold uppercase text-slate-500 block">Serial / AMC Ref</span>
          <span className="font-mono">{ctx?.serialNumber || ctx?.amcRef || "—"}</span>
        </div>
        <div className="p-2 border-b border-slate-300">
          <span className="text-[8.5px] font-bold uppercase text-slate-500 block">Technician</span>
          <span className="font-semibold">{ctx?.technicianName || "Field Engineer"}</span>
        </div>
        <div className="p-2 border-r border-slate-300 col-span-2">
          <span className="text-[8.5px] font-bold uppercase text-slate-500 block">{data.partyLabel}</span>
          <span className="font-bold text-[11px] inline-flex items-center gap-1.5 flex-wrap">
            <span>{data.party.name}</span>
            <PartySegmentTag party={data.party} />
          </span>
          {data.party.address && <p className="text-slate-600">{data.party.address}</p>}
        </div>
        <div className="p-2 border-r border-slate-300">
          <span className="text-[8.5px] font-bold uppercase text-slate-500 block">Coverage / Visit</span>
          <span className="font-semibold">{ctx?.warrantyStatus || "Standard"}</span>
          {ctx?.visitType && <p className="text-slate-600">{ctx.visitType}</p>}
        </div>
        <div className="p-2">
          <span className="text-[8.5px] font-bold uppercase text-slate-500 block">Payment Mode</span>
          <span className="font-semibold">{data.paymentMethod || "Standard"}</span>
        </div>
      </div>

      {/* Detailed HSN/SAC Service & Spares Table */}
      <div className="overflow-x-auto border border-slate-400">
        <table className="w-full border-collapse text-left text-[10.5px]">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-400 text-[9.5px] font-bold uppercase">
              <th className="p-2 border-r border-slate-300 text-center w-8">#</th>
              <th className="p-2 border-r border-slate-300">Part / Service Description</th>
              <th className="p-2 border-r border-slate-300 text-center w-16">HSN/SAC</th>
              <th className="p-2 border-r border-slate-300 text-center w-12">Qty</th>
              <th className="p-2 border-r border-slate-300 text-right w-20">Rate</th>
              {hasGstTax(data) && <th className="p-2 border-r border-slate-300 text-right w-14">GST%</th>}
              <th className="p-2 text-right w-24">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data.items.map((item, idx) => (
              <tr key={item.id}>
                <td className="p-2 border-r border-slate-200 text-center">{idx + 1}</td>
                <td className="p-2 border-r border-slate-200">
                  <span className="font-semibold">{item.name}</span>
                  <span className="ml-1.5 text-[9px] uppercase text-slate-500">
                    [{item.itemType === "service" ? "Labour" : "Spare"}]
                  </span>
                  {item.description && <p className="text-[9.5px] text-slate-500">{item.description}</p>}
                </td>
                <td className="p-2 border-r border-slate-200 text-center font-mono">{item.hsn || "9987"}</td>
                <td className="p-2 border-r border-slate-200 text-center">{item.quantity}</td>
                <td className="p-2 border-r border-slate-200 text-right font-mono">{formatInr(item.unitPrice)}</td>
                {hasGstTax(data) && <td className="p-2 border-r border-slate-200 text-right">{item.gstRate}%</td>}
                <td className="p-2 text-right font-mono font-bold">{formatInr(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Amount in Words + Tax Totals */}
      <div className="grid grid-cols-12 gap-4 items-start">
        <div className="col-span-7 min-w-0 space-y-2">
          <div className="border border-slate-300 p-2.5 text-[10px]">
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Amount in Words</span>
            <p className="font-semibold text-slate-900">{numberToWordsINR(data.grandTotal)}</p>
          </div>
          <RemittanceBlock branding={branding} kind={data.kind} />
        </div>
        <div className="col-span-5 min-w-0 pdf-avoid-break border border-slate-400 p-3 space-y-1 text-[10.5px]">
          <div className="flex justify-between">
            <span>Taxable Subtotal</span>
            <span className="font-mono">{formatInr(data.taxableAmount)}</span>
          </div>
          {data.discountTotal !== undefined && data.discountTotal > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span className="font-mono">-{formatInr(data.discountTotal)}</span>
            </div>
          )}
          <TaxBreakdownRows data={data} />
          <div className="flex justify-between border-t border-slate-400 pt-1.5 text-sm font-black">
            <span>Total Payable</span>
            <span className="font-mono">{formatInr(data.grandTotal)}</span>
          </div>
          <PaymentSummaryRows
            data={data}
            paidClassName="flex justify-between text-[10px] font-semibold text-emerald-700 pt-0.5"
            balancePositiveClassName="flex justify-between text-[10.5px] font-bold text-amber-700"
            balanceClearedClassName="flex justify-between text-[10.5px] font-bold text-emerald-700"
          />
        </div>
      </div>

      <SheetFooterSlot branding={branding} notes={data.notes} kind={data.kind} />
    </div>
  );
}

export function InvoiceTemplateRenderer({
  templateName,
  data,
  branding,
  compact = false,
  posWidth = "80mm",
}: InvoiceTemplateRendererProps) {
  const isPos = templateName === "pos-thermal-receipt";
  const content = (() => {
    switch (templateName) {
      case "modern-minimal":
        return <ModernMinimalTemplate data={data} branding={branding} />;
      case "gst-tax-invoice":
        return <GstTaxInvoiceTemplate data={data} branding={branding} />;
      case "pos-thermal-receipt":
        return <PosThermalReceiptTemplate data={data} branding={branding} posWidth={posWidth} />;
      case "service-modern":
        return <ServiceModernTemplate data={data} branding={branding} />;
      case "service-technical":
        return <ServiceTechnicalTemplate data={data} branding={branding} />;
      case "service-classic":
        return <ServiceClassicTemplate data={data} branding={branding} />;
      case "professional-corporate":
      default:
        return <ProfessionalCorporateTemplate data={data} branding={branding} />;
    }
  })();

  if (!compact) {
    return (
      <div className={cn("w-full mx-auto", isPos ? "flex flex-col items-center" : "max-w-[794px]")}>
        <CoverageDeclarationBanner data={data} />
        {content}
      </div>
    );
  }

  if (isPos) {
    return (
      <div className="relative h-64 w-full overflow-hidden bg-slate-100/70 flex items-start justify-center p-2">
        <div className="origin-top scale-[0.44] pointer-events-none select-none shadow-sm">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-64 w-full overflow-hidden bg-slate-100/70 flex items-start justify-center p-2">
      <div className="a4-compact w-[794px] origin-top scale-[0.30] pointer-events-none select-none shadow-sm">
        {content}
      </div>
    </div>
  );
}
