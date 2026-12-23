import type { Metadata } from "next";

import { LeadDetailPage } from "@/features/leads/components/lead-detail-page";

export const metadata: Metadata = { title: "Detail Calon Client" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LeadDetailPage id={id} />;
}
