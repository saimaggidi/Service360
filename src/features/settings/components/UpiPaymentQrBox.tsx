import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { QrCode, CheckCircle2, ShieldCheck, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface UpiPaymentQrBoxProps {
  upiId?: string;
  payeeName?: string;
  customQrUrl?: string;
  sourceType?: "auto_generated" | "custom_upload";
  size?: number; // QR code display size in px (e.g. 100, 120, 140)
  variant?: "standalone" | "compact" | "inline";
  className?: string;
}

export function UpiPaymentQrBox({
  upiId = "",
  payeeName = "",
  customQrUrl,
  sourceType = "auto_generated",
  size = 110,
  variant = "standalone",
  className,
}: UpiPaymentQrBoxProps) {
  const [imgError, setImgError] = useState(false);

  const trimmedUpiId = upiId.trim();
  const upiPayload = `upi://pay?pa=${encodeURIComponent(trimmedUpiId)}&pn=${encodeURIComponent(
    payeeName
  )}&cu=INR`;

  // Standard QR code generator endpoint (only when UPI ID is provided)
  const autoQrUrl = trimmedUpiId
    ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&margin=3&data=${encodeURIComponent(
        upiPayload
      )}`
    : "";

  const activeQrSrc =
    sourceType === "custom_upload" && customQrUrl ? customQrUrl : autoQrUrl;

  return (
    <div
      className={cn(
        "rounded-lg border bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 select-none",
        variant === "standalone" && "p-3.5 border-slate-200 dark:border-slate-800 shadow-xs",
        variant === "compact" && "p-2.5 border-slate-200 dark:border-slate-800 text-xs",
        variant === "inline" && "p-1.5 border-0 bg-transparent",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3.5",
          variant === "compact" ? "flex-row items-center" : "flex-col sm:flex-row items-center sm:items-start"
        )}
      >
        {/* QR Code Container */}
        <div className="relative shrink-0 flex flex-col items-center">
          <div
            style={{ width: `${size}px`, height: `${size}px` }}
            className="relative bg-white rounded-md border border-slate-200 p-1 flex items-center justify-center shadow-xs overflow-hidden"
          >
            {/* Corner guide markers */}
            <div className="absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-primary" />
            <div className="absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-primary" />
            <div className="absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-primary" />
            <div className="absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-primary" />

            {!imgError && activeQrSrc ? (
              <img
                src={activeQrSrc}
                alt={`Scan to Pay via UPI to ${upiId}`}
                style={{ width: `${size - 10}px`, height: `${size - 10}px` }}
                className="object-contain"
                loading="eager"
                onError={() => setImgError(true)}
              />
            ) : (
              // Offline SVG Fallback
              <svg
                viewBox="0 0 100 100"
                width={size - 12}
                height={size - 12}
                className="text-slate-900 fill-current"
              >
                {/* 3 Position Detection Patterns */}
                <rect x="5" y="5" width="26" height="26" fill="black" rx="2" />
                <rect x="8" y="8" width="20" height="20" fill="white" />
                <rect x="12" y="12" width="12" height="12" fill="black" />

                <rect x="69" y="5" width="26" height="26" fill="black" rx="2" />
                <rect x="72" y="8" width="20" height="20" fill="white" />
                <rect x="76" y="12" width="12" height="12" fill="black" />

                <rect x="5" y="69" width="26" height="26" fill="black" rx="2" />
                <rect x="8" y="72" width="20" height="20" fill="white" />
                <rect x="12" y="76" width="12" height="12" fill="black" />

                {/* Data Matrix Dots */}
                <rect x="36" y="10" width="6" height="6" fill="black" />
                <rect x="46" y="10" width="6" height="6" fill="black" />
                <rect x="56" y="10" width="6" height="6" fill="black" />
                <rect x="36" y="22" width="6" height="6" fill="black" />
                <rect x="48" y="22" width="6" height="6" fill="black" />
                <rect x="36" y="36" width="6" height="6" fill="black" />
                <rect x="46" y="36" width="6" height="6" fill="black" />
                <rect x="56" y="36" width="6" height="6" fill="black" />
                <rect x="66" y="36" width="6" height="6" fill="black" />
                <rect x="10" y="46" width="6" height="6" fill="black" />
                <rect x="22" y="46" width="6" height="6" fill="black" />
                <rect x="76" y="46" width="6" height="6" fill="black" />
                <rect x="86" y="46" width="6" height="6" fill="black" />
                <rect x="36" y="56" width="6" height="6" fill="black" />
                <rect x="48" y="56" width="6" height="6" fill="black" />
                <rect x="60" y="56" width="6" height="6" fill="black" />
                <rect x="36" y="76" width="6" height="6" fill="black" />
                <rect x="46" y="76" width="6" height="6" fill="black" />
                <rect x="56" y="76" width="6" height="6" fill="black" />
                <rect x="68" y="76" width="6" height="6" fill="black" />
                <rect x="80" y="76" width="6" height="6" fill="black" />
                <rect x="46" y="86" width="6" height="6" fill="black" />
                <rect x="60" y="86" width="6" height="6" fill="black" />

                {/* Center Badge */}
                <rect x="40" y="40" width="20" height="20" rx="3" fill="#2563EB" />
                <text x="50" y="54" fill="white" fontSize="9" fontWeight="900" textAnchor="middle">
                  UPI
                </text>
              </svg>
            )}
          </div>
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1 flex items-center gap-1">
            <Smartphone className="h-2.5 w-2.5 text-primary" /> Scan to Pay
          </span>
        </div>

        {/* Payment Details Column */}
        <div className="flex-1 space-y-1 text-left min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[9px] uppercase font-extrabold tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 px-1.5 py-0.5 rounded">
              UPI Instant Payment
            </span>
            <span className="text-[9px] text-slate-400 font-medium">0% Surcharge</span>
          </div>

          <div className="pt-0.5">
            <span className="text-[9px] text-slate-400 block uppercase font-medium">Payee VPA / UPI ID</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold text-slate-900 dark:text-white text-xs select-all bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                {upiId}
              </span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            </div>
          </div>

          {payeeName && (
            <div>
              <span className="text-[9px] text-slate-400 block uppercase font-medium">Registered Beneficiary</span>
              <p className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] truncate">
                {payeeName}
              </p>
            </div>
          )}

          {/* Accepted App badges */}
          <div className="pt-1 flex items-center gap-1 text-[9px] text-slate-400 font-medium">
            <span>Accepted on:</span>
            <span className="font-semibold text-slate-600 dark:text-slate-400">
              GPay • PhonePe • Paytm • BHIM
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
