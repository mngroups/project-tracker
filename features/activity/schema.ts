import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

/** Keep in step with the API's `ACTIVITY_TYPES`: one unknown type fails the whole list. */
export const ACTIVITY_TYPES = [
  "task_completed",
  "task_reopened",
  "milestone_started",
  "milestone_submitted",
  "milestone_approved",
  "milestone_changes_requested",
  // Internal projects: the team finishes or reopens a milestone without approval.
  "milestone_completed",
  "milestone_reopened",
  "file_uploaded",
  "note_posted",
  "project_status_changed",
  "project_health_changed",
  "target_date_changed",
  "project_created_from_intake",
  "uat_scheduled",
  "uat_scenario_failed",
  "uat_completed",
  "invoice_issued",
  "invoice_voided",
  "invoice_payment_recorded",
] as const;
export const activityTypeSchema = z.enum(ACTIVITY_TYPES);
export type ActivityType = z.infer<typeof activityTypeSchema>;

export const ACTIVITY_PAGE_SIZE = 20;

const payloadSchema = z.record(z.string(), z.unknown());

export const activityItemSchema = z.object({
  id: z.string(),
  type: activityTypeSchema,
  actor_id: z.string(),
  actor_name: z.string(),
  actor_role: z.string(),
  created_at: z.string(),
  is_new: z.boolean(),
  milestone_id: z.string().nullable(),
  payload: payloadSchema,
  count: z.number(),
  children: z.array(z.object({ id: z.string(), payload: payloadSchema, created_at: z.string() })),
});
export type ActivityItem = z.infer<typeof activityItemSchema>;

export const activityListSchema = z.object({
  items: z.array(activityItemSchema),
  total: z.number(),
  last_seen_at: z.string().nullable(),
});
export type ActivityList = z.infer<typeof activityListSchema>;

// Dates travel as `YYYY-MM-DD`.
export const forecastSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("insufficient") }),
  z.object({ kind: z.literal("on_target"), date: z.string() }),
  z.object({
    kind: z.literal("late"),
    date: z.string(),
    days_late: z.number(),
    severe: z.boolean(),
  }),
]);
export type Forecast = z.infer<typeof forecastSchema>;

export const insightsSchema = z.object({
  progress: z.number(),
  progress_delta: z.number().nullable(),
  weekly_progress: z.array(z.number()),
  week: z.object({
    tasks_done: z.number(),
    files_added: z.number(),
    milestones_moved: z.number(),
  }),
  forecast: forecastSchema.nullable(),
});
export type Insights = z.infer<typeof insightsSchema>;

export const noteItemSchema = z.object({
  id: z.string(),
  author_name: z.string(),
  author_role: z.string(),
  body: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  can_edit: z.boolean(),
});
export type NoteItem = z.infer<typeof noteItemSchema>;

export const noteListSchema = z.object({ items: z.array(noteItemSchema) });
export type NoteList = z.infer<typeof noteListSchema>;

export const weeklyUpdateSchema = z.object({
  week_start: z.string(),
  summary: z.object({
    tasks_done: z.number(),
    files_added: z.number(),
    milestones: z.array(z.object({ title: z.string(), type: activityTypeSchema })),
    progress: z.number(),
    progress_delta: z.number().nullable(),
    forecast: forecastSchema.nullable(),
    empty: z.boolean(),
  }),
  notes: z.array(noteItemSchema),
});
export type WeeklyUpdateItem = z.infer<typeof weeklyUpdateSchema>;

export const activityListResponseSchema = apiEnvelope(activityListSchema);
export const insightsResponseSchema = apiEnvelope(insightsSchema);
export const latestUpdateResponseSchema = apiEnvelope(weeklyUpdateSchema.nullable());
export const noteListResponseSchema = apiEnvelope(noteListSchema);
export const noteResponseSchema = apiEnvelope(noteItemSchema);
export const nullResponseSchema = apiEnvelope(z.null());

export const noteFormSchema = z.object({
  body: z.string().trim().min(1, "Catatan wajib diisi").max(1000, "Maksimal 1000 karakter"),
});
export type NoteFormValues = z.infer<typeof noteFormSchema>;
