import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

/** Mirrors `project-tracker-api/src/features/calendar/schema.ts`. */

export const SLOT_MINUTES = [30, 45, 60, 90] as const;

/** ISO weekday numbers (Monday = 1) with their chip labels. */
export const WEEKDAYS = [
  { value: 1, label: "Sen", name: "Senin" },
  { value: 2, label: "Sel", name: "Selasa" },
  { value: 3, label: "Rab", name: "Rabu" },
  { value: 4, label: "Kam", name: "Kamis" },
  { value: 5, label: "Jum", name: "Jumat" },
  { value: 6, label: "Sab", name: "Sabtu" },
  { value: 7, label: "Min", name: "Minggu" },
] as const;

export const dayHoursSchema = z.object({
  day: z.number().int(),
  start: z.string(),
  end: z.string(),
});
export type DayHours = z.infer<typeof dayHoursSchema>;

export const calendarSettingsSchema = z.object({
  work_days: z.array(z.number().int()),
  work_start: z.string(),
  work_end: z.string(),
  /** Hours per weekday; absent on an older API, then derived from the work_* fields. */
  day_hours: z.array(dayHoursSchema).optional(),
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
