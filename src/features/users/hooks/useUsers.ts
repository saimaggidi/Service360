import { useState, useEffect } from "react";
import { usersService, type UsersServiceItem } from "../services/users.service";

export function useUsers() {
  const [data, setData] = useState<UsersServiceItem[]>(() => usersService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return usersService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: usersService.create.bind(usersService),
    update: usersService.update.bind(usersService),
    delete: usersService.delete.bind(usersService),
  };
}
