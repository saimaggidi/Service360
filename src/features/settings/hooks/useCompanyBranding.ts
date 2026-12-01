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

  const updateBranding = useCallback((updates: Partial<CompanyBranding>) => {
    const optimistic = brandingService.saveBranding(updates);
    void brandingService.persistBranding(updates).catch((err) => {
      console.warn("[useCompanyBranding] Backend branding sync failed:", err);
    });
    return optimistic;
  }, []);

  const persistBranding = useCallback(async (updates: Partial<CompanyBranding>) => {
    return brandingService.persistBranding(updates);
  }, []);

  const resetBranding = useCallback(() => {
    const res = brandingService.resetToDefaults();
    void brandingService.persistBranding(res).catch((err) => {
      console.warn("[useCompanyBranding] Backend branding reset failed:", err);
    });
    toast.success("Branding assets reset to default theme");
    return res;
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
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Failed to read image data"));
        }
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
    updateBranding,
    persistBranding,
    resetBranding,
    processImageUpload,
  };
}
