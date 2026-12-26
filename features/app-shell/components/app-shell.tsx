"use client";

import { usePermissions } from "@mono/auth/react";
import { useIsMobile } from "@mono/hooks";
import { type AppShellItem, filterAppShellMenu, AppShell as MonoAppShell } from "@mono/ui";
import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { Org } from "@/features/auth/schema";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { useNotificationFeed } from "@/features/notifications/hooks/use-notification-feed";
import { COOKIES } from "@/lib/app-config";

import { HANDBOOK_ITEM, MENU_ITEMS, NOT_A_TAB } from "../constants/menu-items";
import { AppLogo, AppMark, OrgSwitcher } from "./org-switcher";

export function AppShell({
  children,
  defaultOpen,
  userName,
  org = null,
  orgCount = 0,
  roleLabel,
}: {
  children: ReactNode;
  defaultOpen: boolean;
  userName: string;
  /** The token's active org; null shows the app name. */
  org?: Org | null;
  orgCount?: number;
  /** Shown under the name in the sidebar footer. */
  roleLabel?: string;
}) {
  const pathname = usePathname();
  const { canAccessRoute } = usePermissions();
  const { logout } = useAuth();
  const gated = filterAppShellMenu(MENU_ITEMS, canAccessRoute);
  const menu = [...gated, HANDBOOK_ITEM];
  const isMobile = useIsMobile();
  const { count } = useNotificationFeed();
  // Mobile: notifications are their own bottom-nav tab instead of the header bell.
  const bottomNav = [
    ...gated
      .filter((item): item is AppShellItem => !("children" in item))
      .filter((item) => !NOT_A_TAB.includes(item.href))
      .map(({ href, label, icon }) => ({ href, label, icon })),
    ...(canAccessRoute("/notifikasi")
      ? [{ href: "/notifikasi", label: "Notifikasi", icon: Bell, badge: count }]
      : []),
  ];

  return (
    <MonoAppShell
      menu={menu}
      bottomNav={bottomNav}
      pathname={pathname}
      linkComponent={Link}
      brand={
        <div className="flex min-w-0 flex-col items-start gap-3">
          <AppLogo />
          <OrgSwitcher org={org} orgCount={orgCount} />
        </div>
      }
      brandMark={<AppMark />}
      user={{ name: userName, description: roleLabel }}
      headerActions={isMobile ? undefined : <NotificationBell />}
      onLogout={logout}
      defaultOpen={defaultOpen}
      onOpenChange={(open) => {
        document.cookie = `${COOKIES.sidebarState}=${open}; path=/; max-age=31536000; samesite=lax`;
      }}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-4 pb-[calc(1rem+var(--safe-bottom))] md:px-8 md:py-8 xl:px-12">
        {children}
      </div>
    </MonoAppShell>
  );
}
