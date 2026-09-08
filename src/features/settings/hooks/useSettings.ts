import { useState, useEffect } from "react";
import { settingsService, type SettingsServiceItem } from "../services/settings.service";

export function useSettings() {
  const [data, setData] = useState<SettingsServiceItem[]>(() => settingsService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return settingsService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: settingsService.create.bind(settingsService),
    update: settingsService.update.bind(settingsService),
    delete: settingsService.delete.bind(settingsService),
  };
}
