import type { Metadata } from "next";

import { LetterheadSettingsPage } from "@/features/billing/components/letterhead-settings";

export const metadata: Metadata = { title: "Template dokumen" };

export default function Page() {
  return <LetterheadSettingsPage />;
}
