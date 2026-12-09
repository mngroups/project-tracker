import type { Metadata } from "next";

import { UnsubscribePage } from "@/features/email/components/unsubscribe-page";

export const metadata: Metadata = {
  title: "Berhenti menerima update mingguan",
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { t } = await searchParams;
  return <UnsubscribePage token={typeof t === "string" ? t : ""} />;
}
