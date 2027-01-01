import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_INVENTORY_SETTINGS,
  inventorySettingsService,
  type InventorySettingsDto,
} from "../services/inventory-settings.service";

const SETTINGS_CHANGED_EVENT = "vyavastha:inventory-settings-changed";

export function notifyInventorySettingsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED_EVENT));
  }
}

export function useInventorySettings() {
  const [settings, setSettings] = useState<InventorySettingsDto>(DEFAULT_INVENTORY_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const next = await inventorySettingsService.getSettings();
      setSettings(next);
    } catch {
      setSettings((prev) => prev ?? DEFAULT_INVENTORY_SETTINGS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const handler = () => {
      void refresh();
    };
    window.addEventListener(SETTINGS_CHANGED_EVENT, handler);
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, handler);
  }, [refresh]);

  return {
    settings,
    trackingMode: settings.trackingMode,
    isBatchMode: settings.trackingMode === "batch",
    loading,
    refresh,
  };
}
