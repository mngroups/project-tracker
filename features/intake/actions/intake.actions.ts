"use server";

import {
  apiEnvelope,
  presignResponseSchema,
  throwIfFail,
  toUploadTarget,
  wrapServerAction,
} from "@mono/auth";
import { headers } from "next/headers";
import { apiClient } from "@/lib/session";

import {
  type Answers,
  commitFileResponseSchema,
  intakeLinkViewResponseSchema,
  slotsResponseSchema,
  submitResponseSchema,
} from "../schema";

const presignSchema = apiEnvelope(presignResponseSchema);

const path = (token: string, suffix = "") => `/v1/intake/${encodeURIComponent(token)}${suffix}`;

/**
 * The BE rate-limits per IP and every visitor reaches it through this server, so the
 * visitor's address is forwarded (the BE must run with TRUST_PROXY=true to honour it).
 */
async function publicOptions() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "";
  return {
    // Anonymous: never refresh a session or end one on a 401.
    skipAuthRefresh: true,
    headers: ip ? { "X-Forwarded-For": ip } : undefined,
  };
}

/** Results (not throws) so the status (404/410/429) and Indonesian message reach the browser in production. */
export async function getIntakeAction(token: string) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token),
        { method: "GET", ...(await publicOptions()) },
        intakeLinkViewResponseSchema
      )
    );
    return res.data;
  });
}

/** Free discovery slots of Marketing's calendar; `available: false` means fall back to preferences. */
export async function getSlotsAction(token: string) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token, "/slots"),
        { method: "GET", ...(await publicOptions()) },
        slotsResponseSchema
      )
    );
    return res.data;
  });
}

export async function saveIntakeDraftAction(token: string, answers: Answers) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token),
        { method: "PUT", body: JSON.stringify({ answers }), ...(await publicOptions()) },
        intakeLinkViewResponseSchema
      )
    );
    return res.data;
  });
}

/** The API can take ~45 s when Google is slow (its function allows 60): wait for it, never double-submit. */
const SUBMIT_TIMEOUT_MS = 45_000;

/** `formVersion` is the form the page was loaded with, so an old draft keeps its version. */
export async function submitIntakeAction(
  token: string,
  answers: Answers,
  website: string,
  formVersion?: string
) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token, "/submit"),
        {
          method: "POST",
          body: JSON.stringify({
            answers,
            website,
            ...(formVersion ? { form_version: formVersion } : {}),
          }),
          timeoutMs: SUBMIT_TIMEOUT_MS,
          ...(await publicOptions()),
        },
        submitResponseSchema
      )
    );
    return res.data;
  });
}

export async function presignIntakeFileAction(
  token: string,
  file: { filename: string; content_type: string; size: number }
) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token, "/files/presign"),
        { method: "POST", body: JSON.stringify(file), ...(await publicOptions()) },
        presignSchema
      )
    );
    return { ...toUploadTarget(res.data), s3_key: res.data.s3_key ?? "" };
  });
}

export async function commitIntakeFileAction(
  token: string,
  body: { upload_uuid: string; s3_key: string; file_name: string }
) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token, "/files"),
        { method: "POST", body: JSON.stringify(body), ...(await publicOptions()) },
        commitFileResponseSchema
      )
    );
    return res.data;
  });
}
