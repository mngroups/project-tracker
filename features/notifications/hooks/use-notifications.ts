"use client";

import { useQuery } from "@tanstack/react-query";

import { listNotificationsAction } from "../actions/notifications.actions";

export const NOTIFICATIONS_KEY = ["notifications"] as const;

export function useNotifications() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => listNotificationsAction(),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}
