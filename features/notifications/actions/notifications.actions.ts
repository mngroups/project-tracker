"use server";

import { ApiError } from "@mono/auth";
import { apiClient } from "@/lib/session";

import { type NotificationList, notificationListResponseSchema } from "../schema";

export async function listNotificationsAction(): Promise<NotificationList> {
  const res = await apiClient(
    "/v1/notifications",
    { method: "GET", params: { limit: 20 } },
    notificationListResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}
