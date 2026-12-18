import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { staffPortalService } from "@/staff-portal/services/staff-portal.service";
import {
  DEFAULT_INVOICE_TEMPLATE_VERSION,
  InvoiceTemplateRenderer,
  buildStandaloneA4Html,
  detectPosReceiptFromDom,
  getTemplatesForKind,
  mapServiceRequestToTemplateData,
  parseGstRate,
  resolveInvoiceTemplateName,
  resolveTemplateForKind,
  type InvoiceTemplateName,
  type ServiceReplacedSpare,
} from "@/features/invoice-templates";
import type { CompanyBranding } from "@/types/branding.types";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { UnifiedInvoice } from "@/types/invoice.types";

interface FieldAgentInvoiceSheetProps {
  open: boolean;
  serviceRequestId: string | null;
  onClose: () => void;
}

interface RawUsedPart {
  customerSpareId?: string;
  id?: string;
  partName?: string;
  name?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount?: number;
}

export function FieldAgentInvoiceSheet({
  open,
  serviceRequestId,
  onClose,
}: FieldAgentInvoiceSheetProps) {
  const printRef = useRef<HTMLDivElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const [scaledHeight, setScaledHeight] = useState<number | null>(null);
  const serviceThemes = useMemo(() => getTemplatesForKind("service_maintenance"), []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceRequest, setServiceRequest] = useState<CustomerServiceRequest | null>(null);
  const [invoice, setInvoice] = useState<UnifiedInvoice | null>(null);
  const [usedParts, setUsedParts] = useState<ServiceReplacedSpare[]>([]);
  const [branding, setBranding] = useState<CompanyBranding | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<InvoiceTemplateName>("service-classic");

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [sharingWa, setSharingWa] = useState(false);
  const [copyingLink, setCopyingLink] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cachedShareUrl, setCachedShareUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !serviceRequestId) {
      setCachedShareUrl(null);
      setCopied(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    staffPortalService
      .getServiceInvoice(serviceRequestId)
      .then((res) => {
        if (cancelled) return;
        const b = res.branding as CompanyBranding;
        const defaultGst = parseGstRate(b?.defaultGstRate, 18);
        const mappedParts: ServiceReplacedSpare[] = (res.usedParts || []).map(
          (sp: RawUsedPart, idx: number) => {
            const qty = Math.max(1, Number(sp.quantity || 1));
            const price = Number(sp.unitPrice ?? 0);
            return {
              id: sp.customerSpareId || sp.id || `sp-${idx}`,
              name: sp.partName || sp.name || "Spare Part",
              quantity: qty,
              unitPrice: price,
              gstRate: defaultGst,
              lineTotal: sp.totalAmount !== undefined ? Number(sp.totalAmount) : price * qty,
            };
          },
        );
        setServiceRequest(res.serviceRequest);
        setInvoice(res.invoice);
        setUsedParts(mappedParts);
        setBranding(b);
        setSelectedTheme(resolveTemplateForKind(b, "service_maintenance"));
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load invoice");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, serviceRequestId]);

  const templateData = useMemo(() => {
    if (!serviceRequest || !branding) return null;
    return mapServiceRequestToTemplateData(serviceRequest, branding, invoice, usedParts);
  }, [serviceRequest, branding, invoice, usedParts]);

  useEffect(() => {
    if (!open || loading) return;
    const updateScale = () => {
      const container = previewContainerRef.current;
      const content = printRef.current;
      if (!container || !content) return;
      const a4Width = 794;
      const availWidth = container.clientWidth;
      const nextScale = availWidth < a4Width ? Math.max(0.32, availWidth / a4Width) : 1;
      setPreviewScale(nextScale);
      setScaledHeight(Math.ceil(content.scrollHeight * nextScale));
    };

    const raf = requestAnimationFrame(updateScale);
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScale) : null;
    if (observer && previewContainerRef.current) {
      observer.observe(previewContainerRef.current);
    }
    window.addEventListener("resize", updateScale);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [open, loading, templateData, selectedTheme]);

  if (!open) return null;

  const activeTheme = selectedTheme;

  const buildHtmlPayload = () => {
    const el = printRef.current;
    if (!el || !templateData || !branding) {
      throw new Error("Invoice preview is not ready yet.");
    }
    const resolvedTemplate = resolveInvoiceTemplateName(selectedTheme);
    const resolvedVersion = branding.selectedTemplateVersion || DEFAULT_INVOICE_TEMPLATE_VERSION;
    const domPos = detectPosReceiptFromDom(el);
    const isPos = resolvedTemplate === "pos-thermal-receipt" || domPos.isPos;
    const posWidth = branding.posPaperWidth || domPos.posWidth;
    const safeDocNum = (templateData.documentNumber || serviceRequestId || "invoice").replace(
      /[^a-zA-Z0-9._-]/g,
      "_",
    );
    const html = buildStandaloneA4Html(el.innerHTML, safeDocNum, isPos, posWidth);
    return { html, resolvedTemplate, resolvedVersion, safeDocNum };
  };

  const ensureShareUrl = async (): Promise<string> => {
    if (cachedShareUrl) return cachedShareUrl;
    if (!serviceRequestId || !branding || !templateData) {
      throw new Error("Invoice data is not ready yet.");
    }
    const { html, resolvedTemplate, resolvedVersion } = buildHtmlPayload();
    const created = await staffPortalService.shareServiceInvoice(serviceRequestId, {
      documentNumber: templateData.documentNumber,
      templateName: resolvedTemplate,
      templateVersion: resolvedVersion,
      brandingSnapshot: branding,
      documentData: templateData,
      html,
      expiresInDays: 7,
    });
    const url = created.publicUrl || created.publicPdfUrl;
    setCachedShareUrl(url);
    return url;
  };

  const handleDownloadPdf = async () => {
    if (!serviceRequestId || downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const { html, resolvedTemplate, resolvedVersion, safeDocNum } = buildHtmlPayload();
      const filename = `Service-Invoice-${safeDocNum}.pdf`;
      const blob = await staffPortalService.downloadServiceInvoicePdf(serviceRequestId, {
        templateName: resolvedTemplate,
        templateVersion: resolvedVersion,
        filename,
        html,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Service invoice PDF downloaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download PDF");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleShareWhatsApp = async () => {
    if (!serviceRequest || !templateData || !branding || sharingWa) return;
    setSharingWa(true);
    try {
      const url = await ensureShareUrl();
      const rawPhone = serviceRequest.customerPhone || "";
      const cleanPhone = rawPhone.replace(/\D/g, "");
      const total = Number(templateData.grandTotal || serviceRequest.totalCharges || 0);
      const paid = Number(serviceRequest.customerPaidAmount || 0);
      const due = Number(serviceRequest.customerBalanceDue || 0);
      const lines = [
        `Hello ${serviceRequest.customerName || "Customer"},`,
        `Here is your Service Invoice (${templateData.documentNumber}) from ${branding.companyName || "our service team"}:`,
        `• Total: ₹${total.toLocaleString("en-IN")}`,
        `• Paid: ₹${paid.toLocaleString("en-IN")}`,
      ];
      if (due > 0) {
        lines.push(`• Balance Due: ₹${due.toLocaleString("en-IN")}`);
      }
      lines.push(`View / Download PDF: ${url}`);
      const msg = lines.join("\n");
      const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      const waUrl = waPhone
        ? `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(msg)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      toast.success("Public PDF link ready for WhatsApp");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create WhatsApp share link");
    } finally {
      setSharingWa(false);
    }
  };

  const handleCopyLink = async () => {
    if (copyingLink) return;
    setCopyingLink(true);
    try {
      const url = await ensureShareUrl();
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Public PDF link copied to clipboard");
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to copy link");
    } finally {
      setCopyingLink(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/70 backdrop-blur-xs">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 bg-white border-b border-slate-200 px-4 py-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">
              {templateData?.documentNumber || "Service Invoice"}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {serviceRequest?.customerName || "Loading invoice..."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-9 w-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
          aria-label="Close invoice preview"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Template Selector */}
      {serviceThemes.length > 1 && !loading && !error && (
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">Style:</span>
          {serviceThemes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedTheme(t.id);
                setCachedShareUrl(null);
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 border transition-colors ${
                selectedTheme === t.id
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      {/* Invoice Preview Body */}
      <div className="flex-1 overflow-y-auto bg-slate-200/80 p-3 sm:p-5">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-600 gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-xs font-medium">Loading service invoice...</p>
          </div>
        )}

        {error && !loading && (
          <div className="bg-white rounded-2xl border border-rose-200 p-5 text-center space-y-3 max-w-md mx-auto mt-8">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        )}

        {!loading && !error && templateData && branding && (
          <div ref={previewContainerRef} className="max-w-3xl mx-auto w-full">
            <div
              className="mx-auto bg-white rounded-xl shadow-md overflow-hidden"
              style={
                previewScale < 1 && scaledHeight
                  ? { height: `${scaledHeight}px`, width: `${Math.floor(794 * previewScale)}px` }
                  : undefined
              }
            >
              <div
                ref={printRef}
                style={
                  previewScale < 1
                    ? {
                        width: "794px",
                        transform: `scale(${previewScale})`,
                        transformOrigin: "top left",
                      }
                    : undefined
                }
              >
                <InvoiceTemplateRenderer
                  templateName={activeTheme}
                  branding={branding}
                  data={templateData}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky Actions */}
      {!loading && !error && templateData && (
        <div className="bg-white border-t border-slate-200 px-3 py-3 shrink-0">
          <div className="max-w-3xl mx-auto grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="h-11 rounded-xl text-xs font-semibold"
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : (
                <Download className="h-4 w-4 mr-1.5" />
              )}
              Download PDF
            </Button>

            <Button
              type="button"
              onClick={handleShareWhatsApp}
              disabled={sharingWa}
              className="h-11 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {sharingWa ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : (
                <MessageCircle className="h-4 w-4 mr-1.5" />
              )}
              WhatsApp
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleCopyLink}
              disabled={copyingLink}
              className="h-11 rounded-xl text-xs font-semibold"
            >
              {copyingLink ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : copied ? (
                <Check className="h-4 w-4 text-emerald-600 mr-1.5" />
              ) : (
                <Copy className="h-4 w-4 mr-1.5" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
