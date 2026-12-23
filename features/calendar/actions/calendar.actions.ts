"use server";

import { ApiError, wrapServerAction } from "@mono/auth";
import type { z } from "zod";
import { apiClient } from "@/lib/session";

import {
  type CalendarSettings,
  type CalendarStatus,
  calendarStatusResponseSchema,
  connectResponseSchema,
  emptyResponseSchema,
  settingsResponseSchema,
} from "../schema";

type Envelope<T> = z.ZodType<
  { success: true; data: T } | { success: false; message: string; code: number }
>;

async function call<T>(path: string, method: string, schema: unknown, body?: unknown): Promise<T> {
  const res = await apiClient(
    path,
    { method, ...(body !== undefined && { body: JSON.stringify(body) }) },
    schema as Envelope<T>
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data as T;
}

/** Mutations return a result so the API's Indonesian message survives production (hooks unwrap). */
const mutate = <T>(path: string, method: string, schema: unknown, body?: unknown) =>
  wrapServerAction(() => call<T>(path, method, schema, body));

export async function getCalendarAction() {
  return call<CalendarStatus>("/v1/calendar", "GET", calendarStatusResponseSchema);
}
export async function connectCalendarAction() {
  return mutate<{ url: string }>("/v1/calendar/connect", "POST", connectResponseSchema);
}
export async function disconnectCalendarAction() {
  return mutate<null>("/v1/calendar", "DELETE", emptyResponseSchema);
}
export async function saveCalendarSettingsAction(body: CalendarSettings) {
  return mutate<CalendarSettings>("/v1/calendar/settings", "PUT", settingsResponseSchema, body);
}
