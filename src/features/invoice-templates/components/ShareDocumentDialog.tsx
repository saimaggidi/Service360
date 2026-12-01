import React, { useCallback, useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MessageSquare,
  ShieldOff,
} from "lucide-react";
import { toast } from "sonner";
import { formatDisplayDate } from "@/lib/date-utils";
import { hasPermission } from "@/lib/permissions";
import type { CompanyBranding } from "@/types/branding.types";
import type { PdfDocumentType } from "../invoice-pdf.utils";
import type { InvoiceTemplateData } from "../invoice-template.types";
import {
  invoiceShareService,
  type CreateShareLinkResult,
  type ShareTokenItem,
} from "../invoice-share.service";

export interface ShareDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentType: PdfDocumentType;
  documentId: string;
  documentNumber: string;
  recipientName?: string;
  recipientPhone?: string;
  branding: CompanyBranding;
  documentData: InvoiceTemplateData;
  templateName?: string;
}

export function ShareDocumentDialog({
  open,
  onOpenChange,
  documentType,
  documentId,
  documentNumber,
  recipientName,
  recipientPhone,
  branding,
  documentData,
  templateName,
}: ShareDocumentDialogProps) {
  const [generating, setGenerating] = useState(false);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [latestLink, setLatestLink] = useState<CreateShareLinkResult | null>(null);
  const [links, setLinks] = useState<ShareTokenItem[]>([]);
  const canShareDocuments = hasPermission("generate_invoices");

  const loadLinks = useCallback(async () => {
    if (!documentId) return;
    setLoadingLinks(true);
    setLinksError(null);
    try {
      const rows = await invoiceShareService.listShareLinks(documentType, documentId);
      setLinks(rows);
    } catch (err: unknown) {
      setLinks([]);
      setLinksError(err instanceof Error ? err.message : "Failed to load shared links");
    } finally {
      setLoadingLinks(false);
    }
  }, [documentType, documentId]);

  useEffect(() => {
    if (!open) {
      setLatestLink(null);
      setLinksError(null);
      return;
    }
    void loadLinks();
  }, [open, loadLinks]);

  const handleGenerate = async () => {
    if (generating) return;
    if (!canShareDocuments) {
      toast.error("You do not have permission to create public document share links.");
      return;
    }
    setGenerating(true);
    try {
      const created = await invoiceShareService.createShareLink({
        documentType,
        documentId,
        documentNumber,
        branding,
        documentData,
        templateName,
        expiresInDays: 7,
      });
      setLatestLink(created);
      await loadLinks();
      toast.success("Secure public PDF link generated (valid for 7 days).");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate share link";
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Public PDF link copied to clipboard!");
    } catch {
      toast.info(url);
    }
  };

  const handleWhatsApp = (url: string) => {
    const cleanPhone = recipientPhone ? recipientPhone.replace(/\D/g, "") : "";
    const msg = `Hello ${recipientName || "Customer"}, please view your ${documentData.documentTitle} (${documentNumber}) from ${branding.companyName}: ${url}`;
    const waUrl = cleanPhone
      ? `https://api.whatsapp.com/send?phone=${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}&text=${encodeURIComponent(msg)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleRevoke = async (tokenId: string) => {
    if (revokingId || !canShareDocuments) return;
    setRevokingId(tokenId);
    try {
      await invoiceShareService.revokeShareLink(tokenId);
      if (latestLink?.tokenId === tokenId) setLatestLink(null);
      await loadLinks();
      toast.success("Public link revoked.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke link");
    } finally {
      setRevokingId(null);
    }
  };

  const activeLinks = links.filter((l) => l.isActive);
  const nowSec = Math.floor(Date.now() / 1000);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-bold text-base flex items-center gap-2">
            <Link2 className="h-4 w-4 text-primary" />
            Share {documentData.documentTitle} · {documentNumber}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Generate a tokenized public PDF link (expires in 7 days). The PDF is generated on first open and cached automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {!canShareDocuments && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
              Read-only view: Invoice generation permission is required to create or revoke public links.
            </div>
          )}

          {!latestLink ? (
            <Button
              onClick={() => void handleGenerate()}
              disabled={generating || !canShareDocuments}
              className="w-full gap-2 font-semibold text-xs h-10 cursor-pointer"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              {generating ? "Generating Secure Link..." : "Generate Secure Public PDF Link"}
            </Button>
          ) : (
            <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">Public PDF URL Ready</span>
                <Badge variant="outline" className="text-[10px]">
                  Snapshot v{latestLink.snapshotVersion}
                </Badge>
              </div>
              <div className="flex gap-2">
                <Input readOnly value={latestLink.publicUrl} className="h-8 text-xs font-mono" />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCopy(latestLink.publicUrl)}
                  className="h-8 px-2.5 shrink-0 cursor-pointer"
                  title="Copy Link"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(latestLink.publicUrl, "_blank", "noopener,noreferrer")}
                  className="h-8 text-xs gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open Public PDF
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleWhatsApp(latestLink.publicUrl)}
                  className="h-8 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" /> Send via WhatsApp
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-2 border-t pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-muted-foreground">
                Shared Links ({activeLinks.length} active · {links.length} total)
              </span>
              {loadingLinks && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
            </div>
            {linksError ? (
              <div className="flex items-center justify-between gap-2 rounded border border-destructive/30 bg-destructive/5 px-2.5 py-2 text-[11px] text-destructive">
                <span>{linksError}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void loadLinks()}
                  className="h-6 px-2 text-[10px] cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            ) : links.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">No public links generated for this document yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {links.map((item) => {
                  const isRevoked = item.revokedAt !== null;
                  const isExpired = !isRevoked && item.expiresAt <= nowSec;
                  return (
                    <div
                      key={item.tokenId}
                      className="flex items-center justify-between rounded border px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="font-mono font-semibold text-foreground">
                          {item.tokenId.slice(0, 8)}…
                        </span>
                        <Badge
                          variant={item.isActive ? "default" : "secondary"}
                          className="h-4 px-1.5 text-[9px] font-semibold"
                        >
                          {isRevoked ? "Revoked" : isExpired ? "Expired" : "Active"}
                        </Badge>
                        <span className="text-muted-foreground">
                          Expires {formatDisplayDate(item.expiresAt * 1000)}
                        </span>
                      </div>
                      {item.isActive && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={revokingId === item.tokenId || !canShareDocuments}
                          onClick={() => void handleRevoke(item.tokenId)}
                          className="h-7 px-2 text-[11px] text-destructive hover:text-destructive cursor-pointer gap-1"
                        >
                          {revokingId === item.tokenId ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <ShieldOff className="h-3 w-3" />
                          )}
                          {revokingId === item.tokenId ? "Revoking..." : "Revoke"}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
