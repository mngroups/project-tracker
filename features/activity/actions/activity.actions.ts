"use server";

import { ApiError } from "@mono/auth";
import { apiClient } from "@/lib/session";

import {
  ACTIVITY_PAGE_SIZE,
  type ActivityList,
  activityListResponseSchema,
  type Insights,
  insightsResponseSchema,
  latestUpdateResponseSchema,
  type NoteFormValues,
  type NoteItem,
  type NoteList,
  noteListResponseSchema,
  noteResponseSchema,
  nullResponseSchema,
  type WeeklyUpdateItem,
} from "../schema";

export async function listActivitiesAction(projectId: string, page: number): Promise<ActivityList> {
  const res = await apiClient(
    `/v1/projects/${projectId}/activities`,
    { method: "GET", params: { page, page_size: ACTIVITY_PAGE_SIZE } },
    activityListResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function markProjectSeenAction(projectId: string): Promise<void> {
  const res = await apiClient(
    `/v1/projects/${projectId}/seen`,
    { method: "POST", body: JSON.stringify({}) },
    nullResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
}

export async function markAllSeenAction(): Promise<void> {
  const res = await apiClient(
    "/v1/activities/seen",
    { method: "POST", body: JSON.stringify({}) },
    nullResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
}

export async function getInsightsAction(projectId: string): Promise<Insights> {
  const res = await apiClient(
    `/v1/projects/${projectId}/insights`,
    { method: "GET" },
    insightsResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function getLatestUpdateAction(projectId: string): Promise<WeeklyUpdateItem | null> {
  const res = await apiClient(
    `/v1/projects/${projectId}/updates/latest`,
    { method: "GET" },
    latestUpdateResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function listNotesAction(projectId: string): Promise<NoteList> {
  const res = await apiClient(
    `/v1/projects/${projectId}/notes`,
    { method: "GET" },
    noteListResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function createNoteAction(projectId: string, body: NoteFormValues): Promise<NoteItem> {
  const res = await apiClient(
    `/v1/projects/${projectId}/notes`,
    { method: "POST", body: JSON.stringify({ body: body.body }) },
    noteResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function updateNoteAction(
  projectId: string,
  noteId: string,
  body: NoteFormValues
): Promise<NoteItem> {
  const res = await apiClient(
    `/v1/projects/${projectId}/notes/${noteId}`,
    { method: "PATCH", body: JSON.stringify({ body: body.body }) },
    noteResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function deleteNoteAction(projectId: string, noteId: string): Promise<void> {
  const res = await apiClient(
    `/v1/projects/${projectId}/notes/${noteId}`,
    { method: "DELETE" },
    nullResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
}
