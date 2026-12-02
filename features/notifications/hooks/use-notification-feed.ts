"use client";

import { useCan } from "@mono/auth/react";

import { useHome } from "@/features/home/hooks/use-home";

import { projectsMissingNote } from "../helpers/missing-notes";
import { useNotifications } from "./use-notifications";

/** Everything the bell and the Notifikasi page show, plus the badge count. */
export function useNotificationFeed() {
  const { data, isLoading } = useNotifications();
  const isManager = useCan("project:manage");
  const { data: home } = useHome({ enabled: isManager });
  const items = data?.items ?? [];
  const awaiting = data?.awaiting ?? [];
  const nudges = isManager ? projectsMissingNote(home?.projects ?? []) : [];
  const count = awaiting.length + (data?.unseen_count ?? 0) + nudges.length;
  return { items, awaiting, nudges, count, isLoading };
}
