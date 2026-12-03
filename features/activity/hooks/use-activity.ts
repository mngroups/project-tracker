"use client";

import { getErrorMessage } from "@mono/utils";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { HOME_KEY } from "@/features/home/hooks/use-home";
import { NOTIFICATIONS_KEY } from "@/features/notifications/hooks/use-notifications";
import { toast } from "@/lib/toast";

import {
  createNoteAction,
  deleteNoteAction,
  getInsightsAction,
  getLatestUpdateAction,
  listActivitiesAction,
  listNotesAction,
  markAllSeenAction,
  markProjectSeenAction,
  updateNoteAction,
} from "../actions/activity.actions";
import { ACTIVITY_PAGE_SIZE, type NoteFormValues } from "../schema";

export const ACTIVITY_KEY = ["activity"] as const;
export const INSIGHTS_KEY = (projectId: string) => ["insights", projectId] as const;
export const LATEST_UPDATE_KEY = (projectId: string) => ["latest-update", projectId] as const;
export const NOTES_KEY = (projectId: string) => ["notes", projectId] as const;

export function useActivities(projectId: string) {
  return useInfiniteQuery({
    queryKey: [...ACTIVITY_KEY, projectId],
    queryFn: ({ pageParam }) => listActivitiesAction(projectId, pageParam),
    initialPageParam: 1,
    // Grouping shrinks a page's item count, so compare page numbers, not items.
    getNextPageParam: (last, _pages, lastPageParam) =>
      lastPageParam < Math.ceil(last.total / ACTIVITY_PAGE_SIZE) ? lastPageParam + 1 : undefined,
  });
}

export function useInsights(projectId: string) {
  return useQuery({
    queryKey: INSIGHTS_KEY(projectId),
    queryFn: () => getInsightsAction(projectId),
    staleTime: 30_000,
  });
}

export function useLatestUpdate(projectId: string) {
  return useQuery({
    queryKey: LATEST_UPDATE_KEY(projectId),
    queryFn: () => getLatestUpdateAction(projectId),
    staleTime: 30_000,
  });
}

export function useNotes(projectId: string) {
  return useQuery({
    queryKey: NOTES_KEY(projectId),
    queryFn: () => listNotesAction(projectId),
    staleTime: 30_000,
  });
}

export function useMarkSeen(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markProjectSeenAction(projectId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: HOME_KEY }),
        qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
      ]),
  });
}

export function useMarkAllSeen() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markAllSeenAction(),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ACTIVITY_KEY }),
        qc.invalidateQueries({ queryKey: HOME_KEY }),
        qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
      ]),
  });
}

export function useNoteMutations(projectId: string) {
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: NOTES_KEY(projectId) }),
      qc.invalidateQueries({ queryKey: LATEST_UPDATE_KEY(projectId) }),
      qc.invalidateQueries({ queryKey: ACTIVITY_KEY }),
      qc.invalidateQueries({ queryKey: HOME_KEY }),
    ]);
  const onError = (error: unknown) => toast.error(getErrorMessage(error));

  const create = useMutation({
    mutationFn: (values: NoteFormValues) => createNoteAction(projectId, values),
    onSuccess,
    onError,
  });
  const update = useMutation({
    mutationFn: ({ noteId, body }: { noteId: string } & NoteFormValues) =>
      updateNoteAction(projectId, noteId, { body }),
    onSuccess,
    onError,
  });
  const remove = useMutation({
    mutationFn: (noteId: string) => deleteNoteAction(projectId, noteId),
    onSuccess,
    onError,
  });
  return { create, update, remove };
}
