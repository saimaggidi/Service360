export type CalendarEventSourceType =
  "calendar_event" | "service_request" | "amc_visit" | "complaint";

export type CalendarEventTone = "indigo" | "amber" | "rose" | "emerald";

export type CalendarEventStatus =
  | "Pending"
  | "Upcoming"
  | "Scheduled"
  | "Assigned"
  | "Open"
  | "In Progress"
  | "Completed"
  | "Resolved"
  | "Cancelled";

export interface CalendarEvent {
  id: string;
  code: string;
  sourceType: CalendarEventSourceType;
  sourceId: string;
  customerId: string | null;
  dateStr: string;
  start: number;
  dur: number;
  title: string;
  tone: CalendarEventTone;
  tech: string;
  techId: string | null;
  type: string;
  categoryId: string | null;
  status: CalendarEventStatus;
  remarks: string | null;
  rescheduleReason: string | null;
  completedAt: number | null;
}

export interface CalendarEventsQuery {
  fromDate?: string;
  toDate?: string;
}

export interface CreateCalendarEventInput {
  title: string;
  category: string;
  categoryId?: string | null;
  dateStr: string;
  start: number;
  dur: number;
  tech: string;
  techId?: string | null;
  remarks?: string | null;
}

export interface UpdateCalendarEventInput {
  title?: string;
  category?: string;
  categoryId?: string | null;
  dateStr?: string;
  start?: number;
  dur?: number;
  tech?: string;
  techId?: string | null;
  status?: CalendarEventStatus;
  remarks?: string | null;
  rescheduleReason?: string | null;
}
