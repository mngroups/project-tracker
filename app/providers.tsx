"use client";

import { ThemeProvider } from "@mono/hooks";
import { Toaster, UiConfigProvider } from "@mono/ui";
import type { ReactNode } from "react";

import { QueryProvider } from "@/lib/query/Provider";

/** Client-side providers mounted once by the root layout. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        {/* Pinned sheet header/footer with a scrolling body: long forms keep Simpan on screen. */}
        <UiConfigProvider mobileNavV2 timeZone="local">
          {children}
          <Toaster position="top-center" />
        </UiConfigProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
