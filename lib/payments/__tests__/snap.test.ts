import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadSnap, payWithSnap, snapScriptUrl } from "../snap";

const script = () => document.getElementById("midtrans-snap") as HTMLScriptElement | null;
const POPUP = { token: "tok", clientKey: "SB-Mid-client-1", sandbox: true };
const FALLBACK = "https://pay.test/x";

describe("Snap.js", () => {
  const assign = vi.fn();
  beforeEach(() => {
    assign.mockReset();
    vi.stubGlobal("location", { ...window.location, assign });
  });
  afterEach(() => {
    delete window.snap;
    script()?.remove();
    vi.unstubAllGlobals();
  });

  it("picks the sandbox or production script", () => {
    expect(snapScriptUrl(true)).toBe("https://app.sandbox.midtrans.com/snap/snap.js");
    expect(snapScriptUrl(false)).toBe("https://app.midtrans.com/snap/snap.js");
  });

  it("loads the script once with the client key", async () => {
    const loading = loadSnap("SB-Mid-client-1", true);
    const tag = script();
    expect(tag?.src).toBe("https://app.sandbox.midtrans.com/snap/snap.js");
    expect(tag?.dataset.clientKey).toBe("SB-Mid-client-1");
    const snap = { pay: vi.fn() };
    window.snap = snap;
    tag?.onload?.(new Event("load"));
    expect(await loading).toBe(snap);
    expect(await loadSnap("SB-Mid-client-1", true)).toBe(snap);
  });

  it("rejects when the script brings no snap", async () => {
    const loading = loadSnap("Mid-client-1", false);
    script()?.onload?.(new Event("load"));
    await expect(loading).rejects.toThrow("without snap");
  });

  it("opens the popup and reports done on close", async () => {
    const pay = vi.fn((_t: string, cb: { onClose?: () => void }) => cb.onClose?.());
    window.snap = { pay };
    const onDone = vi.fn();
    await payWithSnap(POPUP, FALLBACK, { onDone });
    expect(pay).toHaveBeenCalledWith("tok", expect.any(Object));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(assign).not.toHaveBeenCalled();
  });

  it("falls back on onError", async () => {
    window.snap = { pay: (_t, cb) => cb.onError?.({}) };
    const onDone = vi.fn();
    await payWithSnap(POPUP, FALLBACK, { onDone });
    expect(assign).toHaveBeenCalledWith(FALLBACK);
    expect(onDone).not.toHaveBeenCalled();
  });

  // Same tab: a new tab opened after an await is blocked silently by Safari and iOS.
  it("falls back when the script fails", async () => {
    const paying = payWithSnap(POPUP, FALLBACK, { onDone: vi.fn() });
    script()?.onerror?.(new Event("error"));
    await paying;
    expect(assign).toHaveBeenCalledWith(FALLBACK);
    expect(script()).toBeNull();
  });

  // A request that hangs would leave "Bayar" disabled for good.
  it("gives up on a hanging script after 10 seconds and falls back", async () => {
    vi.useFakeTimers();
    try {
      const paying = payWithSnap(POPUP, FALLBACK, { onDone: vi.fn() });
      await vi.advanceTimersByTimeAsync(9_999);
      expect(assign).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await paying;
      expect(assign).toHaveBeenCalledWith(FALLBACK);
      expect(script()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores non-https fallback", async () => {
    window.snap = { pay: (_t, cb) => cb.onError?.({}) };
    const onDone = vi.fn();
    await payWithSnap(POPUP, "data:text/html,hi", { onDone });
    await payWithSnap(POPUP, "http://pay.test/x", { onDone });
    expect(assign).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});
