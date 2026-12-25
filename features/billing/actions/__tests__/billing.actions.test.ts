import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const a = await import("../billing.actions");

const lastCall = () => {
  const [path, init] = apiClient.mock.calls.at(-1) ?? [];
  return { path, method: init?.method, body: init?.body ? JSON.parse(init.body) : undefined };
};

describe("billing actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.mockResolvedValue({ success: true, data: {} });
  });

  it.each([
    [() => a.getProjectBillingAction("p1"), "/v1/projects/p1/billing", "GET"],
    [
      () => a.applyPresetAction("p1", { scheme: "lump_sum", at: "end" }),
      "/v1/projects/p1/billing/preset",
      "POST",
    ],
    [() => a.deleteTermAction("p1", "t1"), "/v1/projects/p1/payment-terms/t1", "DELETE"],
    [() => a.draftInvoiceAction("p1", "t1"), "/v1/projects/p1/payment-terms/t1/invoice", "POST"],
    [() => a.voidInvoiceAction("i1"), "/v1/invoices/i1/void", "POST"],
    [() => a.removePaymentAction("i1", "x"), "/v1/invoices/i1/payments/x", "DELETE"],
    [() => a.listLetterheadsAction(), "/v1/letterheads", "GET"],
    [() => a.rotatePayLinkAction("i1"), "/v1/invoices/i1/pay-link/rotate", "POST"],
    [() => a.unmarkSlipAction("i1", "x"), "/v1/invoices/i1/payments/x/pph23-slip", "DELETE"],
    [() => a.getPaymentGatewayAction(), "/v1/payment-gateway", "GET"],
    [
      () => a.listSlipsAction({ status: "missing", page: 1 }),
      "/v1/pph23-slips?status=missing&page=1",
      "GET",
    ],
    [
      () => a.listSlipsAction({ status: "all", page: 2, from: "2026-10", to: "2026-12" }),
      "/v1/pph23-slips?status=all&page=2&from=2026-10&to=2026-12",
      "GET",
    ],
    [() => a.disconnectPaymentGatewayAction(), "/v1/payment-gateway", "DELETE"],
    [() => a.deleteLetterheadAction("l1"), "/v1/letterheads/l1", "DELETE"],
    [() => a.getBillingProfileAction(), "/v1/billing-profile", "GET"],
  ])("calls the right endpoint (%#)", async (run, path, method) => {
    await run();
    expect(lastCall()).toMatchObject({ path, method });
  });

  it("sends bodies as JSON", async () => {
    await a.issueInvoiceAction("i1", "2026-12-07");
    expect(lastCall().body).toEqual({ issue_date: "2026-12-07" });
    await a.issueInvoiceAction("i1");
    expect(lastCall().body).toEqual({});
    await a.putLetterheadAction({ s3_key: "k", width: 1, height: 2, layout: {} as never });
    expect(lastCall().body).toMatchObject({ doc_type: null, s3_key: "k" });
    await a.setLetterheadLayoutAction("l1", { a: 1 } as never);
    expect(lastCall()).toMatchObject({
      path: "/v1/letterheads/l1/layout",
      body: { layout: { a: 1 } },
    });
    for (const run of [
      () => a.putProjectBillingAction("p1", {} as never),
      () => a.createTermAction("p1", {} as never),
      () => a.updateTermAction("p1", "t1", { label: "X" }),
      () => a.getInvoiceAction("i1"),
      () => a.updateInvoiceAction("i1", { notes: "n" }),
      () => a.addPaymentAction("i1", {} as never),
      () => a.putBillingProfileAction({} as never),
    ]) {
      await run();
    }
    expect(apiClient).toHaveBeenCalledTimes(11);
  });

  it("sends a body only when there is something to send", async () => {
    await a.removePaymentAction("i1", "x");
    expect(lastCall().body).toBeUndefined();
    await a.removePaymentAction("i1", "x", "Dobel");
    expect(lastCall().body).toEqual({ reason: "Dobel" });
    await a.markSlipReceivedAction("i1", "x");
    expect(lastCall()).toMatchObject({ path: "/v1/invoices/i1/payments/x/pph23-slip" });
    expect(lastCall().body).toBeUndefined();
    await a.markSlipReceivedAction("i1", "x", "att1");
    expect(lastCall().body).toEqual({ attachment_id: "att1" });
    await a.setInvoicePph23Action("i1", true);
    expect(lastCall()).toMatchObject({
      path: "/v1/invoices/i1/pph23",
      method: "PATCH",
      body: { enabled: true },
    });
    const keys = { server_key: "s", signature_key: "g", client_key: "c" };
    await a.putPaymentGatewayAction(keys);
    expect(lastCall()).toMatchObject({ path: "/v1/payment-gateway", method: "PUT", body: keys });
  });

  it("returns a mutation's refusal as a result, so production keeps the API message", async () => {
    // Next.js hides a thrown server action error's message in production (the browser sees a
    // bare 500), so mutations return the refusal instead of throwing it.
    apiClient.mockResolvedValue({
      success: false,
      message: "Lengkapi profil penagihan terlebih dahulu",
      code: 422,
    });
    for (const run of [
      () => a.issueInvoiceAction("i1"),
      () => a.draftInvoiceAction("p1", "t1"),
      () => a.voidInvoiceAction("i1"),
      () => a.addPaymentAction("i1", {} as never),
      () => a.putBillingProfileAction({} as never),
      () => a.applyPresetAction("p1", { scheme: "lump_sum", at: "end" }),
    ]) {
      expect(await run()).toMatchObject({
        ok: false,
        error: { message: "Lengkapi profil penagihan terlebih dahulu" },
      });
    }
  });

  it("returns a mutation's data on success", async () => {
    apiClient.mockResolvedValue({ success: true, data: { id: "i1" } });
    expect(await a.issueInvoiceAction("i1")).toEqual({ ok: true, data: { id: "i1" } });
  });

  it("still throws on a failed read, for React Query's error state", async () => {
    apiClient.mockResolvedValue({ success: false, message: "Invoice tidak ditemukan", code: 404 });
    await expect(a.getInvoiceAction("i1")).rejects.toThrow("Invoice tidak ditemukan");
  });

  it("presigns a letterhead and keeps the key", async () => {
    apiClient.mockResolvedValue({
      success: true,
      data: {
        upload_uuid: "u1",
        s3_key: "letterheads/u1/k.jpg",
        presign_url: "https://s3",
        fields: {},
      },
    });
    const res = await a.presignLetterheadAction({
      filename: "k.jpg",
      content_type: "image/jpeg",
      size: 1,
    });
    expect(res).toMatchObject({ ok: true, data: { s3_key: "letterheads/u1/k.jpg" } });
  });
});
