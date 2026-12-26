import type { Metadata } from "next";

import { BillingProfilePage } from "@/features/billing/components/billing-profile-form";
import { MidtransSettings } from "@/features/billing/components/midtrans-settings";

export const metadata: Metadata = { title: "Profil penagihan" };

export default function Page() {
  return (
    <div className="space-y-6">
      <BillingProfilePage />
      <MidtransSettings />
    </div>
  );
}
