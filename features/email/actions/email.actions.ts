"use server";

import { throwIfFail, wrapServerAction } from "@mono/auth";
import { headers } from "next/headers";
import { apiClient } from "@/lib/session";

import { emailPreferenceResponseSchema } from "../schema";

const PATH = "/v1/email/preferences";

/** Anonymous (the signed token is the credential); forwards the visitor's IP for rate limiting. */
async function publicOptions(token: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "";
  return {
    params: { t: token },
    skipAuthRefresh: true,
    headers: ip ? { "X-Forwarded-For": ip } : undefined,
  };
}

/** Results (not throws) so the API's Indonesian message reaches the browser in production. */
export async function getEmailPreferenceAction(token: string) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        PATH,
        { method: "GET", ...(await publicOptions(token)) },
        emailPreferenceResponseSchema
      )
    );
    return res.data;
  });
}

export async function setWeeklySummaryAction(token: string, on: boolean) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        PATH,
        {
          method: "PUT",
          body: JSON.stringify({ weekly_summary: on }),
          ...(await publicOptions(token)),
        },
        emailPreferenceResponseSchema
      )
    );
    return res.data;
  });
}
