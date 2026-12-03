import type { Metadata } from "next";

import { HomePage } from "@/features/home/components/home-page";
import { getDisplayName } from "@/lib/display-name";

export const metadata: Metadata = { title: "Beranda" };

export default async function Page() {
  const userName = (await getDisplayName()) ?? "Pengguna";
  return <HomePage userName={userName} />;
}
