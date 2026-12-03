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
  const uatUpcoming = data?.uat_upcoming ?? [];
  const intakes = data?.intakes_pending ?? [];
  const nudges = isManager ? projectsMissingNote(home?.projects ?? []) : [];
  // A milestone in both lists is one thing to do: count it once.
  const awaitingIds = new Set(awaiting.map((a) => a.milestone_id));
  const uatOnly = uatUpcoming.filter((u) => !awaitingIds.has(u.milestone_id)).length;
  const count =
    awaiting.length + uatOnly + intakes.length + (data?.unseen_count ?? 0) + nudges.length;
  return { items, awaiting, uatUpcoming, intakes, nudges, count, isLoading };
}
