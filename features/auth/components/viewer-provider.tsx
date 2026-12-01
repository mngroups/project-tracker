"use client";

import { createContext, type ReactNode, useContext } from "react";

const ViewerContext = createContext<string | null>(null);

/** The signed-in user's id (from `/v1/auth/check`), fed by the protected layout. */
export function ViewerProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  return <ViewerContext.Provider value={userId}>{children}</ViewerContext.Provider>;
}

/** `null` when the check was unreachable (the layout fails open). */
export function useViewerId(): string | null {
  return useContext(ViewerContext);
}
