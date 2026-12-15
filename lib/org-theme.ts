import "server-only";

import { type BrandTokens, brandTokens } from "@mono/ui/brand";
import { headers } from "next/headers";
import { cache } from "react";
import { z } from "zod";

import { getAuthPortalUrl } from "./app-config";
import { getActiveOrg } from "./permissions/server";

/** What `<html>` needs: the `dark` class and the CSS variables that differ from the default. */
export type PageTheme = { dark: boolean; heroColor: string | null; tokens: Partial<BrandTokens> };

const DEFAULT_THEME: PageTheme = { dark: false, heroColor: null, tokens: {} };
const REVALIDATE_SECONDS = 300;
const TIMEOUT_MS = 2_000;
const RETRY_AFTER_MS = 30_000;

/**
 * Next caches only good answers, so without this every page view would wait for the timeout
 * while auth hangs. Shared by all users on purpose: it says auth is unreachable, nothing more.
 */
let unreachableUntil = 0;

/** Pages that belong to no organization, even when a signed-in user opens them. */
const UNTHEMED = ["/login", "/logout", "/ajukan", "/email/"];

const orgThemeSchema = z.object({
  mode: z.enum(["light", "dark"]),
  // Goes into a style attribute: nothing but a plain hex colour gets through.
  heroColor: z
    .string()
    .regex(/^#[0-9a-f]{6}$/)
    .nullable(),
});

async function fetchTheme(orgId: string): Promise<PageTheme> {
  if (Date.now() < unreachableUntil) return DEFAULT_THEME;
  const res = await fetch(
    `${getAuthPortalUrl()}/branding/org-themes/${encodeURIComponent(orgId)}`,
    { next: { revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(TIMEOUT_MS) }
  ).catch((error: unknown) => {
    unreachableUntil = Date.now() + RETRY_AFTER_MS;
    throw error;
  });
  if (!res.ok) return DEFAULT_THEME;
  const { mode, heroColor } = orgThemeSchema.parse(await res.json());
  return {
    dark: mode === "dark",
    heroColor,
    tokens: heroColor ? brandTokens(heroColor, mode) : {},
  };
}

/**
 * The active organization's look, set in auth admin. A theme is decoration, so every failure
 * gives the default. That includes a session-expiry redirect from the shared auth check: the
 * protected layout awaits the same cached check and performs it.
 */
export const getPageTheme = cache(async (): Promise<PageTheme> => {
  // Set by proxy.ts; absent on /health and /version, which must not call anything.
  const pathname = (await headers()).get("x-pathname");
  if (!pathname || UNTHEMED.some((prefix) => pathname.startsWith(prefix))) return DEFAULT_THEME;
  if (!getAuthPortalUrl()) return DEFAULT_THEME;
  try {
    const { org } = await getActiveOrg();
    return org ? await fetchTheme(org.id) : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
});
