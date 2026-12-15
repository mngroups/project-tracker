"use client";

import { UiConfigProvider } from "@mono/ui";
import type { ReactNode } from "react";

import { ThemedToaster } from "@/components/themed-toaster";
import { QueryProvider } from "@/lib/query/Provider";

/** Client-side providers mounted once by the root layout. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      {/* Pinned sheet header/footer with a scrolling body: long forms keep Simpan on screen. */}
      <UiConfigProvider mobileNavV2 timeZone="local">
        {children}
        <ThemedToaster />
      </UiConfigProvider>
    </QueryProvider>
  );
}
