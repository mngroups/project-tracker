import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

export const notificationItemSchema = z.object({
  id: z.string(),
  type: z.string(),
  actor_name: z.string(),
  actor_role: z.string(),
  created_at: z.string(),
  project_id: z.string(),
  project_name: z.string(),
  milestone_id: z.string().nullable(),
  payload: z.record(z.string(), z.unknown()),
  href: z.string(),
});
export type NotificationItem = z.infer<typeof notificationItemSchema>;

export const notificationActionSchema = z.object({
  project_id: z.string(),
  project_name: z.string(),
  milestone_id: z.string(),
  milestone_title: z.string(),
  due_date: z.string().nullable(),
  href: z.string(),
});
export type NotificationAction = z.infer<typeof notificationActionSchema>;

export const uatUpcomingSchema = z.object({
  session_id: z.string(),
  project_id: z.string(),
  project_name: z.string(),
  milestone_id: z.string(),
  milestone_title: z.string(),
  round: z.number(),
  starts_at: z.string(),
  meeting_url: z.string().nullable(),
  staging_url: z.string().nullable(),
  starts_in_minutes: z.number(),
  soon: z.boolean(),
  label: z.string(),
  href: z.string(),
});
export type UatUpcoming = z.infer<typeof uatUpcomingSchema>;

export const pendingIntakeSchema = z.object({
  id: z.string(),
  company_name: z.string(),
  project_title: z.string(),
  submitted_at: z.string(),
  href: z.string(),
});
export type PendingIntake = z.infer<typeof pendingIntakeSchema>;

export const notificationListSchema = z.object({
  /** New requirement forms waiting for review (intake managers only); empty on older builds. */
  intakes_pending: z.array(pendingIntakeSchema).default([]),
  /** UAT sessions starting within 24 hours; empty on older builds. */
  uat_upcoming: z.array(uatUpcomingSchema).default([]),
  /** Decisions waiting for the viewer; `.default` keeps older API builds parsing. */
  awaiting: z.array(notificationActionSchema).default([]),
  items: z.array(notificationItemSchema),
  unseen_count: z.number(),
});
export type NotificationList = z.infer<typeof notificationListSchema>;

export const notificationListResponseSchema = apiEnvelope(notificationListSchema);
