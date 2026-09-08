import { useState, useEffect } from "react";
import { authService, type AuthServiceItem } from "../services/auth.service";

export function useAuth() {
  const [data, setData] = useState<AuthServiceItem[]>(() => authService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return authService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: authService.create.bind(authService),
    update: authService.update.bind(authService),
    delete: authService.delete.bind(authService),
  };
}
