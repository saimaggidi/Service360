import { Badge } from "@/components/ui/badge";
import { CheckCircle2, QrCode, ShieldCheck, AlertCircle } from "lucide-react";

interface ServiceVerificationBadgesProps {
  productVerified?: boolean;
  barcodeVerified?: boolean;
  barcodeVerificationMethod?: "barcode_scan" | "manual_entry" | null;
  verifiedSerialCode?: string | null;
  serialNumber?: string | null;
  status?: string;
}

export function ServiceVerificationBadges({
  productVerified,
  barcodeVerified,
  barcodeVerificationMethod,
  verifiedSerialCode,
  serialNumber,
  status,
}: ServiceVerificationBadgesProps) {
  const hasBarcodeAttempt = Boolean(verifiedSerialCode && verifiedSerialCode.trim());
  const isManualChecked = Boolean(productVerified) || status === "In Progress" || status === "Completed";

  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 p-3 text-xs space-y-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
        On-Site Product Verification
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {barcodeVerified ? (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 gap-1 text-[11px]">
            <QrCode className="h-3 w-3" />
            {barcodeVerificationMethod === "barcode_scan"
              ? "Barcode Scan Verified"
              : "Manual ID Verified"}
            {verifiedSerialCode ? ` · ${verifiedSerialCode}` : ""}
          </Badge>
        ) : hasBarcodeAttempt ? (
          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 gap-1 text-[11px]">
            <AlertCircle className="h-3 w-3" />
            Code Entered ({verifiedSerialCode})
            {serialNumber ? ` · Expected ${serialNumber}` : ""}
          </Badge>
        ) : (
          <Badge variant="outline" className="text-muted-foreground gap-1 text-[11px]">
            <QrCode className="h-3 w-3" />
            Barcode / ID Not Scanned
          </Badge>
        )}

        {isManualChecked ? (
          <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30 gap-1 text-[11px]">
            <CheckCircle2 className="h-3 w-3" />
            Manual Check Verified
          </Badge>
        ) : (
          <Badge variant="outline" className="text-muted-foreground gap-1 text-[11px]">
            Manual Check Pending
          </Badge>
        )}
      </div>
    </div>
  );
}
