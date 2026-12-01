import type { Metadata } from "next";
import { cookies } from "next/headers";

import { HomePage } from "@/features/home/components/home-page";
import { COOKIES } from "@/lib/app-config";

export const metadata: Metadata = { title: "Beranda" };

export default async function Page() {
  const userName = (await cookies()).get(COOKIES.username)?.value || "Pengguna";
  return <HomePage userName={userName} />;
}
