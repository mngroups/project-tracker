import type { Metadata } from "next";

import { SlipsTable } from "@/features/billing/components/slips-table";

export const metadata: Metadata = { title: "Bukti potong" };

export default function Page() {
  return <SlipsTable />;
}
