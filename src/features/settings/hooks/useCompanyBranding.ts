import { useState, useEffect, useCallback } from "react";
import type { CompanyBranding } from "@/types/branding.types";
import { brandingService } from "../services/branding.service";
import { toast } from "sonner";

export function useCompanyBranding() {
  const [branding, setBranding] = useState<CompanyBranding>(() => brandingService.getBranding());

  useEffect(() => {
    const handleUpdate = (updated?: CompanyBranding) => {
      setBranding(updated || brandingService.getBranding());
    };

    const handleCustomEvent = (e: Event) => {
      const custom = e as CustomEvent<CompanyBranding>;
      if (custom.detail) {
        setBranding(custom.detail);
      } else {
        handleUpdate();
      }
    };

    const handleStorage = () => handleUpdate();

    const unsubscribe = brandingService.subscribe(handleUpdate);
    window.addEventListener("company-branding-changed", handleCustomEvent);
    window.addEventListener("storage", handleStorage);

    void brandingService.fetchBranding();

    return () => {
      unsubscribe();
      window.removeEventListener("company-branding-changed", handleCustomEvent);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const [isSaving, setIsSaving] = useState(false);

  const persistBranding = useCallback(async (updates: Partial<CompanyBranding>) => {
    setIsSaving(true);
    try {
      return await brandingService.persistBranding(updates);
    } finally {
      setIsSaving(false);
    }
  }, []);

  const updateBranding = useCallback(
    (updates: Partial<CompanyBranding>) => {
      const current = brandingService.getBranding();
      void persistBranding(updates).catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Failed to save branding setting";
        toast.error(msg);
      });
      return { ...current, ...updates };
    },
    [persistBranding]
  );

  const resetBranding = useCallback(async () => {
    setIsSaving(true);
    try {
      const res = await brandingService.persistResetToDefaults();
      toast.success("Branding assets reset to default theme");
      return res;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reset branding settings";
      toast.error(msg);
      return brandingService.getBranding();
    } finally {
      setIsSaving(false);
    }
  }, []);

  const processImageUpload = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      // Validate file size (< 2.5MB)
      if (file.size > 2.5 * 1024 * 1024) {
        toast.error("File is too large. Maximum allowed image size is 2.5MB.");
        reject(new Error("File too large"));
        return;
      }

      // Validate file type
      const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp"];
      if (!validTypes.includes(file.type)) {
        toast.error("Invalid format. Please upload a transparent PNG, SVG, WebP, or JPEG.");
        reject(new Error("Invalid format"));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") {
          reject(new Error("Failed to read image data"));
          return;
        }
        const rawDataUrl = reader.result;
        if (file.type === "image/svg+xml") {
          const commaIdx = rawDataUrl.indexOf(",");
          const b64 = commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : "";
          try {
            const decoded = atob(b64.replace(/\s+/g, ""));
            if (/<script|\bon[a-z]+\s*=|javascript:|<iframe|<object|<embed/i.test(decoded)) {
              toast.error("SVG contains disallowed executable markup and was rejected.");
              reject(new Error("Unsafe SVG upload rejected"));
              return;
            }
          } catch {
            toast.error("Invalid SVG image encoding.");
            reject(new Error("Invalid SVG image"));
            return;
          }
          resolve(rawDataUrl);
          return;
        }

        // Downscale oversized raster branding images so embedded HTML stays compact for PDF & share snapshots
        if (rawDataUrl.length <= 450_000 || typeof Image === "undefined") {
          resolve(rawDataUrl);
          return;
        }

        const img = new Image();
        img.onload = () => {
          const maxDim = 900;
          const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const targetMime = file.type === "image/png" ? "image/png" : "image/jpeg";
          const compressed = canvas.toDataURL(targetMime, 0.85);
          resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      };
      reader.onerror = () => {
        toast.error("Failed to read the uploaded image file.");
        reject(reader.error);
      };
      reader.readAsDataURL(file);
    });
  }, []);

  return {
    branding,
    isSaving,
    updateBranding,
    persistBranding,
    resetBranding,
    processImageUpload,
  };
}
