"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False in the server render and while hydrating it, true afterwards. For views fed by a
 * query that another, earlier-hydrated component (e.g. the shell's notification bell) may
 * already have filled: render the server's loading state until hydration is done, or the
 * client's first render would not match the HTML.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
