import type { Metadata } from "next";

import { LeadsPage } from "@/features/leads/components/leads-page";

export const metadata: Metadata = { title: "Calon client" };

export default function Page() {
  return <LeadsPage />;
}
