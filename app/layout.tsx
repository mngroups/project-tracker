import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { APP_NAME, THEME_COLOR } from "@/lib/app-config";
import { getPageTheme } from "@/lib/org-theme";

import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  // Installed on iOS: full-screen launch with the app's own name under the icon.
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: THEME_COLOR,
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // On <html>, so there is no flash of the default look and dialogs (portals) are covered.
  const { dark, tokens } = await getPageTheme();
  return (
    <html
      lang="id"
      className={dark ? "dark" : undefined}
      style={tokens as CSSProperties}
      suppressHydrationWarning
    >
      <body>
        <Providers>{children}</Providers>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
