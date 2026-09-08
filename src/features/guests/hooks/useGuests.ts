import { useState, useEffect } from "react";
import { guestService, type GuestServiceItem } from "../services/guest.service";

export function useGuests() {
  const [data, setData] = useState<GuestServiceItem[]>(() => guestService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return guestService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: guestService.create.bind(guestService),
    update: guestService.update.bind(guestService),
    delete: guestService.delete.bind(guestService),
  };
}
