/**
 * Midtrans Snap.js: the payment popup that opens over the page instead of leaving it.
 * Ported from commerce-admin `lib/payments/snap.ts`; the hosted page stays the fallback.
 */

export type SnapPopup = {
  token: string;
  clientKey: string;
  /** Load the sandbox Snap.js, not the production one. */
  sandbox: boolean;
};

type SnapResult = Record<string, unknown>;
type SnapCallbacks = {
  onSuccess?: (result: SnapResult) => void;
  onPending?: (result: SnapResult) => void;
  onError?: (result: SnapResult) => void;
  onClose?: () => void;
};
type Snap = { pay: (token: string, callbacks: SnapCallbacks) => void };

declare global {
  interface Window {
    snap?: Snap;
  }
}

const SCRIPT_ID = "midtrans-snap";
const LOAD_TIMEOUT_MS = 10_000;

/** Where Snap.js lives for a sandbox or a production key. */
export function snapScriptUrl(sandbox: boolean): string {
  return sandbox
    ? "https://app.sandbox.midtrans.com/snap/snap.js"
    : "https://app.midtrans.com/snap/snap.js";
}

/** Loads Snap.js once and answers it; rejects when the script cannot load, or takes too long. */
export function loadSnap(clientKey: string, sandbox: boolean): Promise<Snap> {
  if (window.snap) return Promise.resolve(window.snap);
  return new Promise((resolve, reject) => {
    document.getElementById(SCRIPT_ID)?.remove();
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = snapScriptUrl(sandbox);
    script.async = true;
    script.dataset.clientKey = clientKey;
    const fail = (message: string) => {
      clearTimeout(timer);
      script.remove();
      reject(new Error(message));
    };
    const timer = setTimeout(() => fail("Snap.js timed out"), LOAD_TIMEOUT_MS);
    script.onload = () => {
      clearTimeout(timer);
      if (window.snap) resolve(window.snap);
      else reject(new Error("Snap.js loaded without snap"));
    };
    script.onerror = () => fail("Snap.js failed to load");
    document.head.appendChild(script);
  });
}

/**
 * Goes to the gateway's own page in this tab: a new tab opened after an await is blocked
 * silently by Safari and iOS. Only an https link is followed.
 */
function openHostedPage(url: string): boolean {
  if (!/^https:\/\//.test(url)) return false;
  window.location.assign(url);
  return true;
}

/**
 * Pays in the Snap popup, or on the hosted page when Snap.js cannot load or the popup errors.
 * `onDone` runs once the popup closes, or when there is nowhere to go; the status still comes
 * from the gateway's webhook, so the caller refetches.
 */
export async function payWithSnap(
  popup: SnapPopup,
  fallbackUrl: string,
  opts: { onDone: () => void }
): Promise<void> {
  const done = () => opts.onDone();
  const fallBack = () => {
    if (!openHostedPage(fallbackUrl)) done();
  };
  try {
    const snap = await loadSnap(popup.clientKey, popup.sandbox);
    snap.pay(popup.token, {
      onSuccess: done,
      onPending: done,
      onClose: done,
      onError: fallBack,
    });
  } catch {
    // Snap.js blocked or down: the hosted page still takes the payment.
    fallBack();
  }
}
