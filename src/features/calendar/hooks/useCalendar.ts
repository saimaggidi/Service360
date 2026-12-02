import { useCallback, useEffect, useState } from "react";
import { calendarService } from "@/features/calendar/services/calendar.service";
import type {
  CalendarEvent,
  CalendarEventsQuery,
  CalendarEventSourceType,
  CreateCalendarEventInput,
  UpdateCalendarEventInput,
} from "@/types/calendar.types";

export function useCalendar(query?: CalendarEventsQuery) {
  const fromDate = query?.fromDate;
  const toDate = query?.toDate;

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await calendarService.listEvents({ fromDate, toDate });
      setEvents(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load calendar events";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const createEvent = useCallback(
    async (input: CreateCalendarEventInput): Promise<CalendarEvent> => {
      const created = await calendarService.createEvent(input);
      await refetch();
      return created;
    },
    [refetch],
  );

  const updateEvent = useCallback(
    async (
      sourceType: CalendarEventSourceType,
      sourceId: string,
      input: UpdateCalendarEventInput,
    ): Promise<CalendarEvent> => {
      const updated = await calendarService.updateEvent(
        sourceType,
        sourceId,
        input,
      );
      await refetch();
      return updated;
    },
    [refetch],
  );

  const deleteEvent = useCallback(
    async (
      sourceType: CalendarEventSourceType,
      sourceId: string,
    ): Promise<void> => {
      await calendarService.deleteEvent(sourceType, sourceId);
      await refetch();
    },
    [refetch],
  );

  return {
    events,
    loading,
    error,
    refetch,
    createEvent,
    updateEvent,
    deleteEvent,
  };
}
