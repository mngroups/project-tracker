import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

/** Mirrors `project-tracker-api/src/features/calendar/schema.ts`. */

export const SLOT_MINUTES = [30, 45, 60, 90] as const;

/** ISO weekday numbers (Monday = 1) with their chip labels. */
export const WEEKDAYS = [
  { value: 1, label: "Sen" },
  { value: 2, label: "Sel" },
  { value: 3, label: "Rab" },
  { value: 4, label: "Kam" },
  { value: 5, label: "Jum" },
  { value: 6, label: "Sab" },
  { value: 7, label: "Min" },
] as const;

export const calendarSettingsSchema = z.object({
  work_days: z.array(z.number().int()),
  work_start: z.string(),
  work_end: z.string(),
  slot_minutes: z.number().int(),
  min_notice_hours: z.number().int(),
  horizon_days: z.number().int(),
});

export const calendarStatusSchema = z.object({
  configured: z.boolean(),
  connected: z.boolean(),
  google_email: z.string().nullable(),
  last_error: z.string().nullable(),
  settings: calendarSettingsSchema,
});

export type CalendarSettings = z.infer<typeof calendarSettingsSchema>;
export type CalendarStatus = z.infer<typeof calendarStatusSchema>;

export const calendarStatusResponseSchema = apiEnvelope(calendarStatusSchema);
export const connectResponseSchema = apiEnvelope(z.object({ url: z.string() }));
export const settingsResponseSchema = apiEnvelope(calendarSettingsSchema);
export const emptyResponseSchema = apiEnvelope(z.null());
