import { useState, useEffect } from "react";
import { followUpService, type FollowUpServiceItem } from "../services/follow-up.service";

export function useFollowUps() {
  const [data, setData] = useState<FollowUpServiceItem[]>(() => followUpService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return followUpService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: followUpService.create.bind(followUpService),
    update: followUpService.update.bind(followUpService),
    delete: followUpService.delete.bind(followUpService),
  };
}
