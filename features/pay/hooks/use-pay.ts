"use client";

import { unwrapServerAction } from "@mono/auth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { payWithSnap } from "@/lib/payments/snap";

import { checkoutPayAction, getPayAction } from "../actions/pay.actions";

export const PAY_KEY = ["pay"] as const;
export const POLL_EVERY_MS = 3_000;
export const POLL_FOR_MS = 60_000;
/** The read when the popup closes, then the polls. */
const READS_AFTER_CLOSE = POLL_FOR_MS / POLL_EVERY_MS + 1;

/**
 * The pay link's view and its Bayar button. The status comes from the gateway's webhook, so after
 * the popup closes the view is re-read until it turns paid, for at most `POLL_FOR_MS` of the tab
 * being visible. Returning to a waiting page (e.g. from a banking app) re-reads it at once.
 */
export function usePay(token: string) {
  const [popupClosed, setPopupClosed] = useState(false);
  // Counted in reads, not clock time: polling pauses while the tab is hidden.
  const readsLeft = useRef(0);

  const view = useQuery({
    queryKey: [...PAY_KEY, token],
    queryFn: async () => {
      if (readsLeft.current > 0) readsLeft.current -= 1;
      return unwrapServerAction(await getPayAction(token));
    },
    // The BE rate limit is low: never retry or refocus-refetch.
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      readsLeft.current > 0 && query.state.data?.state === "payable" ? POLL_EVERY_MS : false,
  });

  const checkout = useMutation({
    mutationFn: async () => {
      const snap = unwrapServerAction(await checkoutPayAction(token));
      await payWithSnap(
        { token: snap.token, clientKey: snap.client_key, sandbox: snap.sandbox },
        snap.redirect_url,
        {
          onDone: () => {
            readsLeft.current = READS_AFTER_CLOSE;
            setPopupClosed(true);
            void view.refetch();
          },
        }
      );
    },
    // A refusal usually means the invoice changed since the page was read.
    onError: () => void view.refetch(),
  });

  const waiting = view.data?.state === "payable" && (view.data.waiting || popupClosed);
  const { refetch } = view;
  useEffect(() => {
    if (!waiting) return;
    const reread = () => {
      // Both events fire on a return: the second joins the read already in flight.
      if (document.visibilityState === "visible") void refetch({ cancelRefetch: false });
    };
    document.addEventListener("visibilitychange", reread);
    window.addEventListener("focus", reread);
    return () => {
      document.removeEventListener("visibilitychange", reread);
      window.removeEventListener("focus", reread);
    };
  }, [waiting, refetch]);

  return { view, checkout, waiting };
}
