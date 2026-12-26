import type { AppShellEntry, AppShellItem } from "@mono/ui";
import { BookOpen, FolderKanban, Home, Inbox, ReceiptText, Settings, Users } from "lucide-react";

/**
 * Sidebar entries, top to bottom. The order is also the post-login landing
 * order: "/" sends the user to the first entry they may open (see
 * `resolveLandingRoute`). The same entries appear in the mobile bottom nav.
 * Gate an entry by adding its route to `lib/permissions/routes.ts::ROUTE_PERMISSIONS`.
 */
export const MENU_ITEMS: AppShellEntry[] = [
  { label: "Beranda", href: "/beranda", icon: Home },
  { label: "Calon client", href: "/calon-client", icon: Users },
  { label: "Calon project", href: "/calon-project", icon: Inbox },
  { label: "Project", href: "/projects", icon: FolderKanban },
  { label: "Bukti potong", href: "/penagihan/bukti-potong", icon: ReceiptText },
  {
    kind: "group",
    id: "pengaturan",
    label: "Pengaturan",
    icon: Settings,
    children: [
      { label: "Profil penagihan", href: "/pengaturan/penagihan" },
      { label: "Template dokumen", href: "/pengaturan/template-dokumen" },
      { label: "Kalender discovery", href: "/pengaturan/kalender" },
    ],
  },
];

/**
 * Top-level entries left out of the mobile tab bar, which holds five and must keep
 * Notifikasi. They are listed on the mobile Pengaturan screen instead.
 */
export const NOT_A_TAB: readonly string[] = ["/penagihan/bukti-potong"];

/** Every page the menu links to, in menu order: the landing order. */
export const MENU_ROUTES: string[] = MENU_ITEMS.flatMap((item) =>
  item.kind === "group" ? item.children.map((c) => c.href) : [item.href]
);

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
