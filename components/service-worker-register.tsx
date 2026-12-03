"use client";

import { useEffect } from "react";

/**
 * Registers `public/sw.js` (installable PWA + offline page) in production builds only: in
 * `next dev` the chunk URLs are not content-hashed, so caching them would serve stale code.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Best effort: the app works the same without it.
    });
  }, []);
  return null;
}
