import "server-only";

import { cookies } from "next/headers";

import { COOKIES } from "@/lib/app-config";

const pick = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;

/**
 * The name to show for the signed-in user: the username cookie (credentials
 * login), else the access token's `name` / `preferred_username` (SSO). The
 * token is decoded WITHOUT verification: display only, never trusted.
 */
export async function getDisplayName(): Promise<string | null> {
  const store = await cookies();
  const fromCookie = store.get(COOKIES.username)?.value;
  if (fromCookie) return fromCookie;
  const token = store.get(COOKIES.accessToken)?.value;
  if (!token) return null;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString());
    return pick(payload?.name) ?? pick(payload?.preferred_username);
  } catch {
    return null;
  }
}
