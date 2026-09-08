import { useState, useEffect } from "react";
import { auditService, type AuditServiceItem } from "../services/audit.service";

export function useAudit() {
  const [data, setData] = useState<AuditServiceItem[]>(() => auditService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return auditService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: auditService.create.bind(auditService),
    update: auditService.update.bind(auditService),
    delete: auditService.delete.bind(auditService),
  };
}
