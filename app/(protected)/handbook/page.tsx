import type { Metadata } from "next";

import { HandbookPage } from "@/features/handbook/components/handbook-page";

export const metadata: Metadata = { title: "Handbook" };

export default function Page() {
  return (
    <HandbookPage
      subtitle="Panduan memakai Project Tracker"
      searchHint="Cari panduan, mis. setujui milestone"
    />
  );
}
