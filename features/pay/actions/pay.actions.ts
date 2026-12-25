"use server";

import { throwIfFail, wrapServerAction } from "@mono/auth";
import { headers } from "next/headers";
import { apiClient } from "@/lib/session";

import { checkoutResponseSchema, payViewResponseSchema } from "../schema";

const path = (token: string, suffix = "") => `/v1/pay/${encodeURIComponent(token)}${suffix}`;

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

/** Results (not throws) so the status (404/409/429) and Indonesian message reach the browser. */
export async function getPayAction(token: string) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token),
        { method: "GET", ...(await publicOptions()) },
        payViewResponseSchema
      )
    );
    return res.data;
  });
}

export async function checkoutPayAction(token: string) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        path(token, "/checkout"),
        { method: "POST", ...(await publicOptions()) },
        checkoutResponseSchema
      )
    );
    return res.data;
  });
}
