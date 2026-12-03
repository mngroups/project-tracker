import type { Metadata } from "next";

import { IntakesPage } from "@/features/intakes/components/intakes-page";

export const metadata: Metadata = { title: "Calon project" };

export default function Page() {
  return <IntakesPage />;
}
