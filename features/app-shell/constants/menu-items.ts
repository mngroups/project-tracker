import type { AppShellItem } from "@mono/ui";
import { BookOpen, FolderKanban, Home, Inbox } from "lucide-react";

/**
 * Sidebar entries, top to bottom. The order is also the post-login landing
 * order: "/" sends the user to the first entry they may open (see
 * `resolveLandingRoute`). The same entries appear in the mobile bottom nav.
 * Gate an entry by adding its route to `lib/permissions/routes.ts::ROUTE_PERMISSIONS`.
 */
export const MENU_ITEMS: AppShellItem[] = [
  { label: "Beranda", href: "/beranda", icon: Home },
  { label: "Calon project", href: "/calon-project", icon: Inbox },
  { label: "Project", href: "/projects", icon: FolderKanban },
];

/**
 * The in-app user handbook. Open to every signed-in user, so it stays out of
 * `MENU_ITEMS`: it is never a landing route and never hides the "no access"
 * page. The shell appends it after the gated entries (mobile: Pengaturan screen).
 */
export const HANDBOOK_ITEM: AppShellItem = {
  label: "Handbook",
  href: "/handbook",
  icon: BookOpen,
};
