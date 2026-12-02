import type { Metadata } from "next";

import { IntakeFormPage } from "@/features/intake/components/intake-form-page";

export const metadata: Metadata = {
  title: "Ajukan kebutuhan project",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <IntakeFormPage token={token} />;
}
