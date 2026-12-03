import type { ReactNode } from "react";

// Public pages (no session): the proxy never refreshes tokens for them.
export const dynamic = "force-dynamic";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
