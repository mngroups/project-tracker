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
  commitFileResponseSchema,
  type IntakeDraftBody,
  intakeLinkViewResponseSchema,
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

export async function saveIntakeDraftAction(token: string, values: Partial<IntakeDraftBody>) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token),
        {
          method: "PUT",
          body: JSON.stringify({
            ...values,
            target_date: values.target_date || null,
            budget_range: values.budget_range || null,
          }),
          ...(await publicOptions()),
        },
        intakeLinkViewResponseSchema
      )
    );
    return res.data;
  });
}

export async function submitIntakeAction(
  token: string,
  values: IntakeDraftBody & { website: string }
) {
  return wrapServerAction(async () => {
    const { target_date, budget_range, ...rest } = values;
    const res = throwIfFail(
      await apiClient(
        path(token, "/submit"),
        {
          method: "POST",
          body: JSON.stringify({
            ...rest,
            ...(target_date && { target_date }),
            ...(budget_range && { budget_range }),
          }),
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
