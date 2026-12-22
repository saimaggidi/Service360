import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer, QrCode, Barcode as BarcodeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { encodeCode128B, isCode128Encodable } from "@/lib/barcode-label";

interface ProductQrBarcodeCardProps {
  serialNumber?: string | null;
  productName: string;
  brand?: string | null;
  modelName?: string | null;
}

export function ProductQrBarcodeCard({
  serialNumber,
  productName,
  brand,
  modelName,
}: ProductQrBarcodeCardProps) {
  const cleanSerial = (serialNumber ?? "").trim();
  const hasSerial = Boolean(cleanSerial && cleanSerial !== "—");
  const canEncodeBarcode = hasSerial && isCode128Encodable(cleanSerial);
  const [mode, setMode] = useState<"qr" | "barcode">("qr");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    if (!hasSerial) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(cleanSerial, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [cleanSerial, hasSerial]);

  const barcodeEncoded = useMemo(
    () => (canEncodeBarcode ? encodeCode128B(cleanSerial) : null),
    [cleanSerial, canEncodeBarcode],
  );

  const buildLabelCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!hasSerial) return null;
    const canvas = document.createElement("canvas");
    const width = 520;
    const height = mode === "qr" ? 420 : 280;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, width - 16, height - 16);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    const titleText = productName.length > 34 ? `${productName.slice(0, 32)}…` : productName;
    ctx.fillText(titleText, width / 2, 44);

    const subText = [brand, modelName].filter(Boolean).join(" · ");
    if (subText) {
      ctx.fillStyle = "#64748b";
      ctx.font = "14px sans-serif";
      ctx.fillText(subText.slice(0, 44), width / 2, 68);
    }

    if (mode === "qr") {
      if (!qrDataUrl) return null;
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("QR load error"));
        img.src = qrDataUrl;
      });
      ctx.drawImage(img, (width - 220) / 2, 92, 220, 220);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 18px monospace";
      ctx.fillText(cleanSerial, width / 2, 348);
    } else if (barcodeEncoded) {
      const moduleW = Math.max(2, Math.floor(420 / barcodeEncoded.totalModules));
      const totalBarW = barcodeEncoded.totalModules * moduleW;
      let x = (width - totalBarW) / 2;
      const barTop = 98;
      const barH = 100;
      ctx.fillStyle = "#000000";
      for (const seg of barcodeEncoded.segments) {
        const w = seg.width * moduleW;
        if (seg.isBar) {
          ctx.fillRect(x, barTop, w, barH);
        }
        x += w;
      }
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 18px monospace";
      ctx.fillText(cleanSerial, width / 2, 232);
    }

    return canvas;
  };

  const handleDownload = async () => {
    const canvas = await buildLabelCanvas();
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${cleanSerial.replace(/[^a-zA-Z0-9_-]/g, "_")}-${mode}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handlePrint = async () => {
    const canvas = await buildLabelCanvas();
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const win = window.open("", "_blank", "width=560,height=520");
    if (!win) return;
    const doc = win.document;
    doc.title = `Print ${mode === "qr" ? "QR Code" : "Barcode"} - ${cleanSerial}`;
    doc.body.style.margin = "0";
    doc.body.style.display = "flex";
    doc.body.style.alignItems = "center";
    doc.body.style.justifyContent = "center";
    doc.body.style.minHeight = "100vh";
    doc.body.style.fontFamily = "sans-serif";
    const img = doc.createElement("img");
    img.src = dataUrl;
    img.alt = cleanSerial;
    img.style.maxWidth = "100%";
    img.style.height = "auto";
    img.onload = () => {
      win.focus();
      win.print();
    };
    doc.body.appendChild(img);
  };

  return (
    <div className="w-full border-t border-border/70 pt-4 flex flex-col items-center space-y-2.5">
      <div className="flex items-center justify-between w-full">
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Product {mode === "qr" ? "QR Code" : "Barcode"}
        </span>
        <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5">
          <button
            type="button"
            onClick={() => setMode("qr")}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold transition ${
              mode === "qr"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <QrCode className="h-3 w-3" />
            QR
          </button>
          <button
            type="button"
            onClick={() => setMode("barcode")}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold transition ${
              mode === "barcode"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <BarcodeIcon className="h-3 w-3" />
            Barcode
          </button>
        </div>
      </div>

      {!hasSerial ? (
        <div className="w-full rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center text-[11px] text-muted-foreground">
          Add or generate a Serial Number to generate a scannable QR / Barcode.
        </div>
      ) : (
        <>
          <div className="bg-white p-3 rounded-lg border border-border/70 shadow-xs w-full flex flex-col items-center justify-center min-h-[144px]">
            {mode === "qr" ? (
              qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${cleanSerial}`}
                  className="h-32 w-32 object-contain"
                />
              ) : (
                <div className="h-32 w-32 flex items-center justify-center text-[11px] text-slate-400">
                  Generating QR...
                </div>
              )
            ) : barcodeEncoded ? (
              <svg
                viewBox={`0 0 ${barcodeEncoded.totalModules} 48`}
                className="w-full max-w-[220px] h-20 text-black"
                preserveAspectRatio="none"
              >
                {(() => {
                  let x = 0;
                  return barcodeEncoded.segments.map((seg, idx) => {
                    const rect = seg.isBar ? (
                      <rect key={idx} x={x} y={0} width={seg.width} height={48} fill="currentColor" />
                    ) : null;
                    x += seg.width;
                    return rect;
                  });
                })()}
              </svg>
            ) : (
              <div className="px-2 text-center text-[11px] text-amber-700">
                1D Code 128B Barcode supports ASCII characters only. Use QR Code for Unicode serials.
              </div>
            )}
          </div>

          <span className="text-[11px] text-foreground font-mono font-semibold break-all text-center">
            {cleanSerial}
          </span>

          <div className="grid grid-cols-2 gap-2 w-full pt-0.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              disabled={mode === "barcode" && !canEncodeBarcode}
              onClick={() => void handleDownload()}
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              disabled={mode === "barcode" && !canEncodeBarcode}
              onClick={() => void handlePrint()}
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
