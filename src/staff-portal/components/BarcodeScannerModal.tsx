import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, QrCode, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect(source: ImageBitmapSource): Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
}

interface BarcodeScannerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDetected: (code: string, method: "barcode_scan" | "manual_entry") => void;
  expectedSerial?: string | null;
}

export function BarcodeScannerModal({
  open,
  onOpenChange,
  onDetected,
  expectedSerial,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [startingCamera, setStartingCamera] = useState(false);
  const [manualFallback, setManualFallback] = useState("");
  const [detectorSupported, setDetectorSupported] = useState(true);

  const onDetectedRef = useRef(onDetected);
  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onDetectedRef.current = onDetected;
    onOpenChangeRef.current = onOpenChange;
  }, [onDetected, onOpenChange]);

  useEffect(() => {
    if (!open) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraError(null);
      return;
    }

    let cancelled = false;
    const DetectorCtor = (
      window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
    ).BarcodeDetector;

    if (!DetectorCtor) {
      setDetectorSupported(false);
      setCameraError(
        "Live camera barcode scanning is not supported on this browser. Enter the serial/barcode manually below.",
      );
      return;
    }

    setDetectorSupported(true);

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera access is unavailable. Enter the serial/barcode manually below.");
        return;
      }
      setStartingCamera(true);
      setCameraError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const detector = new DetectorCtor!({
          formats: ["qr_code", "code_128", "code_39", "ean_13", "ean_8"],
        });

        const tick = async () => {
          if (cancelled) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2) {
            try {
              const results = await detector.detect(video);
              const firstCode = results.find((r) => r.rawValue && r.rawValue.trim())?.rawValue?.trim();
              if (firstCode) {
                onDetectedRef.current(firstCode, "barcode_scan");
                onOpenChangeRef.current(false);
                return;
              }
            } catch {
              // Ignore single-frame detection errors
            }
          }
          rafRef.current = requestAnimationFrame(() => {
            void tick();
          });
        };

        rafRef.current = requestAnimationFrame(() => {
          void tick();
        });
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Could not access camera (${err.message}). Enter the code manually below.`
              : "Could not access camera. Enter the code manually below.",
          );
        }
      } finally {
        if (!cancelled) setStartingCamera(false);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  const handleManualApply = () => {
    const clean = manualFallback.trim();
    if (!clean) return;
    onDetectedRef.current(clean, "manual_entry");
    setManualFallback("");
    onOpenChangeRef.current(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-4 bottom-auto sm:top-[50%] sm:bottom-auto sm:max-w-md p-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <QrCode className="h-4 w-4 text-blue-600" />
            Scan Product QR / Barcode
          </DialogTitle>
          <DialogDescription className="text-xs">
            Point the camera at the product QR code or barcode sticker
            {expectedSerial ? ` (Expected: ${expectedSerial})` : ""}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {detectorSupported && !cameraError && (
            <div className="relative overflow-hidden rounded-xl border bg-slate-950 aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {startingCamera && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white text-xs gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Starting camera...
                </div>
              )}
              <div className="pointer-events-none absolute inset-6 rounded-lg border-2 border-blue-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
            </div>
          )}

          {cameraError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex items-start gap-2">
              <Camera className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{cameraError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-slate-600">
              Or enter / paste scanned code manually
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Enter serial / barcode..."
                value={manualFallback}
                onChange={(e) => setManualFallback(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleManualApply();
                  }
                }}
                className="text-xs font-mono"
              />
              <Button type="button" size="sm" onClick={handleManualApply} disabled={!manualFallback.trim()}>
                Apply
              </Button>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              <X className="h-3.5 w-3.5 mr-1" />
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
