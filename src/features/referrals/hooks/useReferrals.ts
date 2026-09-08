import { useState, useEffect } from "react";
import { referralsService, type ReferralsServiceItem } from "../services/referrals.service";

export function useReferrals() {
  const [data, setData] = useState<ReferralsServiceItem[]>(() => referralsService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return referralsService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: referralsService.create.bind(referralsService),
    update: referralsService.update.bind(referralsService),
    delete: referralsService.delete.bind(referralsService),
  };
}
