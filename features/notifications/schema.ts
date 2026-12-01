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

export const notificationListSchema = z.object({
  items: z.array(notificationItemSchema),
  unseen_count: z.number(),
});
export type NotificationList = z.infer<typeof notificationListSchema>;

export const notificationListResponseSchema = apiEnvelope(notificationListSchema);
