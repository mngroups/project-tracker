import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = {
  getProjectBillingAction: vi.fn(),
  putProjectBillingAction: vi.fn(),
  applyPresetAction: vi.fn(),
  createTermAction: vi.fn(),
  updateTermAction: vi.fn(),
  deleteTermAction: vi.fn(),
  draftInvoiceAction: vi.fn(),
  getInvoiceAction: vi.fn(),
  updateInvoiceAction: vi.fn(),
  issueInvoiceAction: vi.fn(),
  voidInvoiceAction: vi.fn(),
  addPaymentAction: vi.fn(),
  removePaymentAction: vi.fn(),
  getBillingProfileAction: vi.fn(),
  putBillingProfileAction: vi.fn(),
  listLetterheadsAction: vi.fn(),
  putLetterheadAction: vi.fn(),
  setLetterheadLayoutAction: vi.fn(),
  deleteLetterheadAction: vi.fn(),
  presignLetterheadAction: vi.fn(),
};
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("../../actions/billing.actions", () => actions);
vi.mock("@/lib/toast", () => ({ toast }));

const hooks = await import("../use-billing");

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const spy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { spy, wrapper };
};
const keys = (spy: { mock: { calls: unknown[][] } }) =>
  spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);

describe("billing hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads a project's billing under its key", async () => {
    actions.getProjectBillingAction.mockResolvedValue({ contract_value: 1 });
    const { wrapper } = setup();
    const { result } = renderHook(() => hooks.useProjectBilling("p1"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ contract_value: 1 }));
    expect(actions.getProjectBillingAction).toHaveBeenCalledWith("p1");
    expect(hooks.BILLING_KEY("p1")).toEqual(["billing", "p1"]);
  });

  it("does not fetch an invoice until one is chosen", () => {
    const { wrapper } = setup();
    renderHook(() => hooks.useInvoice(null), { wrapper });
    expect(actions.getInvoiceAction).not.toHaveBeenCalled();
  });

  it("refreshes the billing after a preset and confirms it", async () => {
    actions.applyPresetAction.mockResolvedValue({ ok: true, data: {} });
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useBillingMutations("p1"), { wrapper });
    await act(() => result.current.applyPreset.mutateAsync({ scheme: "lump_sum", at: "end" }));
    expect(actions.applyPresetAction).toHaveBeenCalledWith("p1", { scheme: "lump_sum", at: "end" });
    expect(keys(spy)).toContainEqual(["billing", "p1"]);
    expect(toast.success).toHaveBeenCalledWith("Skema pembayaran disimpan");
  });

  it("toasts the API message when a mutation is refused", async () => {
    actions.deleteTermAction.mockResolvedValue({
      ok: false,
      error: { message: "Termin sudah ditagih", status: 422 },
    });
    const { wrapper } = setup();
    const { result } = renderHook(() => hooks.useBillingMutations("p1"), { wrapper });
    await act(() => result.current.deleteTerm.mutateAsync("t1").catch(() => undefined));
    expect(toast.error).toHaveBeenCalledWith("Termin sudah ditagih");
  });

  it("refreshes the invoice, the project's billing and activity after issuing", async () => {
    actions.issueInvoiceAction.mockResolvedValue({ ok: true, data: {} });
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useInvoiceMutations("p1", "i1"), { wrapper });
    await act(() => result.current.issue.mutateAsync("2026-12-07"));
    expect(actions.issueInvoiceAction).toHaveBeenCalledWith("i1", "2026-12-07");
    expect(keys(spy)).toEqual(
      expect.arrayContaining([["invoice", "i1"], ["billing", "p1"], ["activity"]])
    );
    expect(toast.success).toHaveBeenCalledWith("Invoice diterbitkan");
  });

  it("records a payment with its body", async () => {
    actions.addPaymentAction.mockResolvedValue({ ok: true, data: {} });
    const { wrapper } = setup();
    const { result } = renderHook(() => hooks.useInvoiceMutations("p1", "i1"), { wrapper });
    const body = { paid_on: "2026-12-07", amount_received: 100, pph23_withheld: 2 };
    await act(() => result.current.addPayment.mutateAsync(body as never));
    expect(actions.addPaymentAction).toHaveBeenCalledWith("i1", body);
    expect(toast.success).toHaveBeenCalledWith("Pembayaran dicatat");
  });

  it("saves contract settings before applying the scheme", async () => {
    const order: string[] = [];
    actions.putProjectBillingAction.mockImplementation(async () => ({
      ok: true,
      data: order.push("put"),
    }));
    actions.applyPresetAction.mockImplementation(async () => ({
      ok: true,
      data: order.push("preset"),
    }));
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useBillingSetup(), { wrapper });
    const settings = { contract_value: 1 } as never;
    const preset = { scheme: "lump_sum", at: "end" } as const;
    await act(() => result.current.mutateAsync({ projectId: "p1", settings, preset }));
    expect(order).toEqual(["put", "preset"]);
    expect(actions.putProjectBillingAction).toHaveBeenCalledWith("p1", settings);
    expect(actions.applyPresetAction).toHaveBeenCalledWith("p1", preset);
    expect(keys(spy)).toContainEqual(["billing", "p1"]);
    expect(toast.success).toHaveBeenCalledWith("Skema pembayaran disimpan");
  });

  it("saves the billing profile and refreshes it", async () => {
    actions.putBillingProfileAction.mockResolvedValue({ ok: true, data: {} });
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useSaveBillingProfile(), { wrapper });
    await act(() => result.current.mutateAsync({ issuer_name: "PT A" } as never));
    expect(keys(spy)).toContainEqual(["billing-profile"]);
    expect(toast.success).toHaveBeenCalledWith("Profil penagihan disimpan");
  });

  it("refreshes letterheads after a layout change", async () => {
    actions.setLetterheadLayoutAction.mockResolvedValue({ ok: true, data: {} });
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useLetterheadMutations(), { wrapper });
    await act(() => result.current.setLayout.mutateAsync({ id: "l1", layout: {} as never }));
    expect(actions.setLetterheadLayoutAction).toHaveBeenCalledWith("l1", {});
    expect(keys(spy)).toContainEqual(["letterheads"]);
  });
});
