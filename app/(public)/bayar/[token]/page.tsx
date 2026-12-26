import type { Metadata } from "next";

import { PayPage } from "@/features/pay/components/pay-page";

export const metadata: Metadata = {
  title: "Pembayaran invoice",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PayPage token={token} />;
}
