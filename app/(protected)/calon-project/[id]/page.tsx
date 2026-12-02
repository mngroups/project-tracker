import type { Metadata } from "next";

import { IntakeDetailPage } from "@/features/intakes/components/intake-detail-page";

export const metadata: Metadata = { title: "Detail Calon Project" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <IntakeDetailPage id={id} />;
}
