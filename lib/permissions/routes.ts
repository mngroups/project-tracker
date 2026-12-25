import type { RoutePermissions } from "@mono/auth";

/**
 * Route → permissions required to reach it (OR: any one grants access).
 * Routes absent from this map are open to every authenticated user.
 * Single source for the server-side route gate, menu visibility and the
 * post-login landing route. Reference leaf permissions here.
 */
export const ROUTE_PERMISSIONS: RoutePermissions = {
  "/beranda": ["project:view"],
  "/calon-client": ["project.intake:manage"],
  "/calon-project": ["project.intake:manage"],
  "/projects": ["project:view"],
  "/penagihan/bukti-potong": ["project.billing:manage"],
  "/notifikasi": ["project:view"],
  "/pengaturan": ["project.billing:manage"],
  "/pengaturan/kalender": ["project.intake:manage"],
};
