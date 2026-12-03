"use server";

import { ApiError } from "@mono/auth";
import { z } from "zod";
import { apiClient, getAccessToken } from "@/lib/session";

import {
  type IcsFile,
  type UatInput,
  type UatSession,
  type UatView,
  uatSessionResponseSchema,
  uatViewResponseSchema,
} from "../schema";

const base = (projectId: string) => `/v1/projects/${projectId}`;

/** Empty strings clear an optional field; the API normalises and validates the URLs. */
const body = (input: UatInput) =>
  JSON.stringify({
    ...input,
    meeting_url: input.meeting_url.trim() || null,
    staging_url: input.staging_url.trim() || null,
    build_version: input.build_version.trim() || null,
    review_until: input.review_until || null,
  });

async function session(path: string, method: string, payload?: string): Promise<UatSession> {
  const res = await apiClient(path, { method, body: payload }, uatSessionResponseSchema);
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function getUatAction(projectId: string, milestoneId: string): Promise<UatView> {
  const res = await apiClient(
    `${base(projectId)}/milestones/${milestoneId}/uat`,
    { method: "GET" },
    uatViewResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function createUatAction(
  projectId: string,
  milestoneId: string,
  input: UatInput
): Promise<UatSession> {
  return session(`${base(projectId)}/milestones/${milestoneId}/uat`, "POST", body(input));
}

export async function updateUatAction(
  projectId: string,
  sessionId: string,
  input: UatInput
): Promise<UatSession> {
  return session(`${base(projectId)}/uat/${sessionId}`, "PATCH", body(input));
}

export async function setScenarioResultAction(
  projectId: string,
  sessionId: string,
  scenarioId: string,
  input: { result: "passed" | "failed"; note?: string }
): Promise<UatSession> {
  return session(
    `${base(projectId)}/uat/${sessionId}/scenarios/${scenarioId}/result`,
    "POST",
    JSON.stringify({ result: input.result, note: input.note?.trim() || undefined })
  );
}

/** The `.ics` text for the browser to save; the endpoint answers `text/calendar`, not JSON. */
export async function getUatCalendarAction(projectId: string, sessionId: string): Promise<IcsFile> {
  // A cheap call through apiClient first: it refreshes an expired access token, which the raw
  // fetch below cannot do.
  await apiClient("/v1/auth/check", { method: "GET" }, z.unknown());
  const token = await getAccessToken();
  const res = await fetch(
    `${process.env.API_BASE_URL}${base(projectId)}/uat/${sessionId}/calendar.ics`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    }
  );
  if (res.status === 401) throw new ApiError("Sesi berakhir, muat ulang halaman", 401, 401);
  if (!res.ok) throw new ApiError("Tidak bisa membuat file kalender", res.status, res.status);
  const disposition = res.headers.get("content-disposition") ?? "";
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? "uat.ics";
  return { filename, content: await res.text() };
}
