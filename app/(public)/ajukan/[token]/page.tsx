import type { Metadata } from "next";

import { IntakeFormPage } from "@/features/intake/components/intake-form-page";

/** Submitting can wait on Google Calendar (the action allows 45 s), so the function may run up to 60 s. */
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Ajukan kebutuhan project",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <IntakeFormPage token={token} />;
}
