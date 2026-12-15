import { PermissionsProvider } from "@mono/auth/react";
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { ThemeSync } from "@/components/theme-sync";
import { AppShell } from "@/features/app-shell/components/app-shell";
import { RestrictedPage } from "@/features/app-shell/components/restricted-page";
import ProtectedPage from "@/features/auth/components/protected-page";
import { ViewerProvider } from "@/features/auth/components/viewer-provider";
import { COOKIES, THEME_COLOR } from "@/lib/app-config";
import { getDisplayName } from "@/lib/display-name";
import { getPageTheme } from "@/lib/org-theme";
import { roleLabelOf } from "@/lib/permissions/role-label";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";
import {
  canAccessRoute,
  getActiveOrg,
  getPermissions,
  getViewerId,
  resolveLandingRoute,
} from "@/lib/permissions/server";

// Everything behind the session is internal.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The mobile browser bar follows the organization's colour; merged into the root viewport. */
export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await getPageTheme()).heroColor ?? THEME_COLOR };
}

/**
 * Mounts the shell and the route gate once for every protected page; pages
 * stay thin. Permissions are resolved here and passed down as a prop (not a
 * client query) so SSR and hydration agree.
 */
export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get(COOKIES.sidebarState)?.value !== "false";
  const userName = (await getDisplayName()) ?? "Pengguna";
  // Set by proxy.ts: layouts can't read the pathname otherwise.
  const pathname = (await headers()).get("x-pathname") ?? "";
  const allowed = !pathname || (await canAccessRoute(pathname));
  const permissions = await getPermissions();
  const hasAnyMenu = (await resolveLandingRoute()) !== null;
  const userId = await getViewerId();
  const { org, orgCount } = await getActiveOrg();
  const { dark, tokens } = await getPageTheme();

  return (
    <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
      <ThemeSync dark={dark} tokens={tokens} />
      <ViewerProvider userId={userId}>
        <AppShell
          defaultOpen={defaultOpen}
          userName={userName}
          org={org}
          orgCount={orgCount}
          roleLabel={permissions ? roleLabelOf(permissions) : undefined}
        >
          <ProtectedPage>
            {allowed ? children : <RestrictedPage variant={hasAnyMenu ? "route" : "account"} />}
          </ProtectedPage>
        </AppShell>
      </ViewerProvider>
    </PermissionsProvider>
  );
}
