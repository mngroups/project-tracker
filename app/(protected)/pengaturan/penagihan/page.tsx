import type { Metadata } from "next";

import { BillingProfilePage } from "@/features/billing/components/billing-profile-form";

export const metadata: Metadata = { title: "Profil penagihan" };

export default function Page() {
  return <BillingProfilePage />;
}
