import { useState, useEffect } from "react";
import { staffService, type StaffServiceItem } from "../services/staff.service";

export function useStaff() {
  const [data, setData] = useState<StaffServiceItem[]>(() => staffService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return staffService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: staffService.create.bind(staffService),
    update: staffService.update.bind(staffService),
    delete: staffService.delete.bind(staffService),
  };
}
