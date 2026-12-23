import type { Metadata } from "next";

import { CalendarSettingsPage } from "@/features/calendar/components/calendar-settings-page";

export const metadata: Metadata = { title: "Kalender discovery" };

export default function Page() {
  return <CalendarSettingsPage />;
}
