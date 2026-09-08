import { useState, useEffect } from "react";
import { routePlanningService, type RoutePlanningServiceItem } from "../services/route-planning.service";

export function useRoutePlanning() {
  const [data, setData] = useState<RoutePlanningServiceItem[]>(() => routePlanningService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return routePlanningService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: routePlanningService.create.bind(routePlanningService),
    update: routePlanningService.update.bind(routePlanningService),
    delete: routePlanningService.delete.bind(routePlanningService),
  };
}
