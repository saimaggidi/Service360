import { useState, useEffect } from "react";
import { summaryService, type SummaryServiceItem } from "../services/summary.service";

export function useSummary() {
  const [data, setData] = useState<SummaryServiceItem[]>(() => summaryService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return summaryService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: summaryService.create.bind(summaryService),
    update: summaryService.update.bind(summaryService),
    delete: summaryService.delete.bind(summaryService),
  };
}
