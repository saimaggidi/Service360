import { apiClient } from "@/services/api/api-client";
import type { ApiSuccessResponse } from "@/types/api.types";
import type {
  CalendarEvent,
  CalendarEventsQuery,
  CalendarEventSourceType,
  CreateCalendarEventInput,
  UpdateCalendarEventInput,
} from "@/types/calendar.types";

const CALENDAR_EVENTS_BASE = "/api/calendar/events";

export const calendarService = {
  async listEvents(query?: CalendarEventsQuery): Promise<CalendarEvent[]> {
    const params: Record<string, string> = {};
    if (query?.fromDate) params.fromDate = query.fromDate;
    if (query?.toDate) params.toDate = query.toDate;

    const response = await apiClient.get<ApiSuccessResponse<CalendarEvent[]>>(
      CALENDAR_EVENTS_BASE,
      Object.keys(params).length > 0 ? params : undefined,
    );
    return response.data ?? [];
  },

  async createEvent(input: CreateCalendarEventInput): Promise<CalendarEvent> {
    const response = await apiClient.post<ApiSuccessResponse<CalendarEvent>>(
      CALENDAR_EVENTS_BASE,
      input,
    );
    return response.data;
  },

  async updateEvent(
    sourceType: CalendarEventSourceType,
    sourceId: string,
    input: UpdateCalendarEventInput,
  ): Promise<CalendarEvent> {
    const response = await apiClient.patch<ApiSuccessResponse<CalendarEvent>>(
      `${CALENDAR_EVENTS_BASE}/${encodeURIComponent(sourceType)}/${encodeURIComponent(sourceId)}`,
      input,
    );
    return response.data;
  },

  async deleteEvent(
    sourceType: CalendarEventSourceType,
    sourceId: string,
  ): Promise<void> {
    await apiClient.delete<ApiSuccessResponse<void>>(
      `${CALENDAR_EVENTS_BASE}/${encodeURIComponent(sourceType)}/${encodeURIComponent(sourceId)}`,
    );
  },
};
