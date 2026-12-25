import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";
import type { PayView } from "../schema";

const getPayAction = vi.fn();
const checkoutPayAction = vi.fn();
const payWithSnap = vi.fn();
vi.mock("../actions/pay.actions", () => ({ getPayAction, checkoutPayAction }));
vi.mock("@/lib/payments/snap", () => ({ payWithSnap }));

const { PayPage, POLL_FOR_MS, POLL_EVERY_MS } = await import("../components/pay-page");

const VIEW: PayView = {
  state: "payable",
  org_name: "Monexa Studio",
  logo_url: "https://auth.test/branding/orgs/monexa/logo",
  invoice_number: "INV/2026/12/001",
  project_name: "Website Toko",
  issue_date: "2026-12-01",
  due_date: "2026-12-15",
  total: 11_099_999,
  settled: 0,
  pph23: { enabled: true, amount: 200_000, base: 10_000_000 },
  amount_due: 10_899_999,
  bank: { name: "BCA", account: "1234567890", holder: "PT Monexa" },
  sandbox: false,
  popup: { client_key: "Mid-client-1", sandbox: false },
  waiting: false,
};

const ok = (data: unknown) => ({ ok: true, data });
const fail = (status: number, message: string) => ({
  ok: false,
  error: { message, status, code: status },
});
const viewing = (over: Partial<PayView> = {}) =>
  getPayAction.mockResolvedValue(ok({ ...VIEW, ...over }));
const show = () => renderWithProviders(<PayPage token="tok-1" />);
const payButton = () => screen.queryByRole("button", { name: "Bayar" });

beforeEach(() => {
  getPayAction.mockReset();
  checkoutPayAction.mockReset();
  checkoutPayAction.mockResolvedValue(
    ok({
      token: "snap-1",
      redirect_url: "https://pay.test/r",
      client_key: "Mid-client-1",
      sandbox: false,
    })
  );
  payWithSnap.mockReset();
  payWithSnap.mockImplementation(async (_p, _u, { onDone }) => onDone());
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("PayPage", () => {
  it("renders total, PPh line, amount due and Bayar", async () => {
    viewing({ settled: 1_000 });
    show();
    expect(await screen.findByText("INV/2026/12/001")).toBeInTheDocument();
    expect(screen.getByText("Website Toko")).toBeInTheDocument();
    expect(screen.getByText("Rp 11.099.999")).toBeInTheDocument();
    expect(screen.getByText("-Rp 1.000")).toBeInTheDocument();
    expect(screen.getByText("PPh 23 (2% × Rp 10.000.000)")).toBeInTheDocument();
    expect(screen.getByText("-Rp 200.000")).toBeInTheDocument();
    expect(screen.getByText("Rp 10.899.999")).toBeInTheDocument();
    expect(screen.getByText("15 Des 2026")).toBeInTheDocument();
    expect(payButton()).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Unduh invoice/ })).toHaveAttribute(
      "href",
      "/bayar/tok-1/pdf"
    );
    expect(screen.queryByText("MODE UJI — tidak ada uang sungguhan")).not.toBeInTheDocument();
    expect(screen.queryByText("Menunggu konfirmasi pembayaran")).not.toBeInTheDocument();
  });

  it("shows the org name when the logo cannot load", async () => {
    viewing();
    show();
    fireEvent.error(await screen.findByRole("img", { name: "Monexa Studio" }));
    expect(screen.queryByRole("img", { name: "Monexa Studio" })).not.toBeInTheDocument();
    expect(screen.getByText("Monexa Studio")).toBeInTheDocument();
  });

  it("Bayar calls checkout then payWithSnap", async () => {
    viewing();
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Bayar" }));
    expect(checkoutPayAction).toHaveBeenCalledWith("tok-1");
    expect(payWithSnap).toHaveBeenCalledWith(
      { token: "snap-1", clientKey: "Mid-client-1", sandbox: false },
      "https://pay.test/r",
      { onDone: expect.any(Function) }
    );
  });

  it("after close shows Menunggu konfirmasi pembayaran and re-reads until paid", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    viewing();
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Bayar" }));
    expect(await screen.findByText("Menunggu konfirmasi pembayaran")).toBeInTheDocument();
    viewing({ state: "paid", amount_due: 0 });
    await act(() => vi.advanceTimersByTimeAsync(POLL_EVERY_MS));
    expect(await screen.findByText("Lunas")).toBeInTheDocument();
    const reads = getPayAction.mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(POLL_EVERY_MS * 3));
    expect(getPayAction).toHaveBeenCalledTimes(reads);
  });

  it("stops re-reading after a minute and keeps the waiting note", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    viewing();
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Bayar" }));
    await screen.findByText("Menunggu konfirmasi pembayaran");
    await act(() => vi.advanceTimersByTimeAsync(POLL_FOR_MS + POLL_EVERY_MS));
    const reads = getPayAction.mock.calls.length;
    expect(reads).toBeGreaterThan(2);
    expect(reads).toBeLessThanOrEqual(POLL_FOR_MS / POLL_EVERY_MS + 2);
    await act(() => vi.advanceTimersByTimeAsync(POLL_EVERY_MS * 5));
    expect(getPayAction).toHaveBeenCalledTimes(reads);
    expect(screen.getByText("Menunggu konfirmasi pembayaran")).toBeInTheDocument();
  });

  const setVisibility = (state: "hidden" | "visible") => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    });
  };

  // Paying in a banking app hides the tab: hidden time must not use up the polling.
  it("re-reads at once on return and resumes polling", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    viewing();
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Bayar" }));
    await screen.findByText("Menunggu konfirmasi pembayaran");
    setVisibility("hidden");
    const before = getPayAction.mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(POLL_FOR_MS * 2));
    expect(getPayAction).toHaveBeenCalledTimes(before);
    setVisibility("visible");
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(getPayAction).toHaveBeenCalledTimes(before + 1);
    viewing({ state: "paid", amount_due: 0 });
    await act(() => vi.advanceTimersByTimeAsync(POLL_EVERY_MS));
    expect(await screen.findByText("Lunas")).toBeInTheDocument();
  });

  it("re-reads once on window focus while waiting", async () => {
    viewing({ waiting: true });
    show();
    await screen.findByText("Menunggu konfirmasi pembayaran");
    viewing({ state: "paid", amount_due: 0 });
    fireEvent.focus(window);
    expect(await screen.findByText("Lunas")).toBeInTheDocument();
    expect(getPayAction).toHaveBeenCalledTimes(2);
  });

  it("does not re-read on return when nothing is waiting", async () => {
    viewing();
    show();
    await screen.findByRole("button", { name: "Bayar" });
    setVisibility("visible");
    fireEvent.focus(window);
    expect(getPayAction).toHaveBeenCalledTimes(1);
  });

  it("an open transaction shows the waiting note without polling", async () => {
    viewing({ waiting: true });
    show();
    expect(await screen.findByText("Menunggu konfirmasi pembayaran")).toBeInTheDocument();
    expect(payButton()).toBeInTheDocument();
  });

  it("state paid shows Lunas without Bayar", async () => {
    viewing({ state: "paid", amount_due: 0, popup: null });
    show();
    expect(await screen.findByText("Lunas")).toBeInTheDocument();
    expect(payButton()).not.toBeInTheDocument();
  });

  it("state void shows Dibatalkan", async () => {
    viewing({ state: "void", popup: null });
    show();
    expect(await screen.findByText("Dibatalkan")).toBeInTheDocument();
    expect(payButton()).not.toBeInTheDocument();
    expect(screen.queryByText("1234567890")).not.toBeInTheDocument();
  });

  it("unavailable shows bank details and no Bayar", async () => {
    viewing({ state: "unavailable", popup: null });
    show();
    expect(await screen.findByText("1234567890")).toBeInTheDocument();
    expect(screen.getByText("BCA")).toBeInTheDocument();
    expect(screen.getByText("PT Monexa")).toBeInTheDocument();
    expect(screen.getByText(/hubungi Monexa Studio/)).toBeInTheDocument();
    expect(payButton()).not.toBeInTheDocument();
  });

  // At 390px the bank box is narrow: a long holder name must wrap, not spill out.
  it("lets a long account holder wrap", async () => {
    const holder = "PT Sinar Harapan Makmur Sejahtera Abadi Nusantara Tbk";
    viewing({ state: "unavailable", popup: null, bank: { name: "BCA", account: "1", holder } });
    show();
    const value = await screen.findByText(holder);
    expect(value).toHaveClass("min-w-0", "break-words");
    expect(value).not.toHaveClass("shrink-0");
    expect(screen.getByText("Atas nama")).toHaveClass("shrink-0");
  });

  it("sandbox shows MODE UJI — tidak ada uang sungguhan", async () => {
    viewing({ sandbox: true });
    show();
    expect(await screen.findByText("MODE UJI — tidak ada uang sungguhan")).toBeInTheDocument();
  });

  it("checkout error shows its Indonesian message", async () => {
    viewing();
    checkoutPayAction.mockResolvedValue(fail(409, "Tidak ada tagihan yang perlu dibayar"));
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Bayar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tidak ada tagihan yang perlu dibayar"
    );
    expect(payWithSnap).not.toHaveBeenCalled();
    expect(getPayAction).toHaveBeenCalledTimes(2);
  });

  it("a dead link has no retry", async () => {
    getPayAction.mockResolvedValue(fail(404, "Link tidak ditemukan"));
    show();
    expect(await screen.findByText("Link tidak ditemukan")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Coba lagi" })).not.toBeInTheDocument();
  });

  it("a rate limit offers a retry", async () => {
    getPayAction.mockResolvedValueOnce(fail(429, "Too many"));
    show();
    const retry = await screen.findByRole("button", { name: "Coba lagi" });
    expect(screen.getByText("Terlalu banyak percobaan, coba lagi sebentar lagi.")).toBeVisible();
    viewing();
    await userEvent.click(retry);
    expect(await screen.findByRole("button", { name: "Bayar" })).toBeInTheDocument();
  });
});
