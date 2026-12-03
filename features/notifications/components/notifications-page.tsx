"use client";

import { NotificationPanel } from "./notification-bell";

/** Mobile "Notifikasi" tab: the same list as the desktop bell, as a full page. */
export function NotificationsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Notifikasi</h1>
      <NotificationPanel className="overflow-hidden rounded-2xl border bg-card" />
    </div>
  );
}
