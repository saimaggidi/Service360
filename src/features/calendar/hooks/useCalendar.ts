import { useState, useEffect } from "react";
import { calendarService, type CalendarServiceItem } from "../services/calendar.service";

export function useCalendar() {
  const [data, setData] = useState<CalendarServiceItem[]>(() => calendarService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return calendarService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: calendarService.create.bind(calendarService),
    update: calendarService.update.bind(calendarService),
    delete: calendarService.delete.bind(calendarService),
  };
}
