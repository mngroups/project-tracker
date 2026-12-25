"use client";

import { unwrapServerAction } from "@mono/auth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { payWithSnap } from "@/lib/payments/snap";

import { checkoutPayAction, getPayAction } from "../actions/pay.actions";

export const PAY_KEY = ["pay"] as const;
export const POLL_EVERY_MS = 3_000;
export const POLL_FOR_MS = 60_000;

/**
 * The pay link's view and its Bayar button. The status comes from the gateway's webhook, so after
 * the popup closes the view is re-read until it turns paid, for at most `POLL_FOR_MS`.
 */
export function usePay(token: string) {
  const [pollUntil, setPollUntil] = useState<number | null>(null);

  const view = useQuery({
    queryKey: [...PAY_KEY, token],
    queryFn: async () => unwrapServerAction(await getPayAction(token)),
    // The BE rate limit is low: never retry or refocus-refetch.
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      pollUntil !== null && Date.now() < pollUntil && query.state.data?.state === "payable"
        ? POLL_EVERY_MS
        : false,
  });

  const checkout = useMutation({
    mutationFn: async () => {
      const snap = unwrapServerAction(await checkoutPayAction(token));
      await payWithSnap(
        { token: snap.token, clientKey: snap.client_key, sandbox: snap.sandbox },
        snap.redirect_url,
        {
          onDone: () => {
            setPollUntil(Date.now() + POLL_FOR_MS);
            void view.refetch();
          },
        }
      );
    },
    // A refusal usually means the invoice changed since the page was read.
    onError: () => void view.refetch(),
  });

  return { view, checkout, popupClosed: pollUntil !== null };
}
