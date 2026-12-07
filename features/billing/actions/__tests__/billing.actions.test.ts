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

  it("throws the API message on failure", async () => {
    apiClient.mockResolvedValue({
      success: false,
      message: "Termin ini sudah memiliki invoice",
      code: 409,
    });
    await expect(a.draftInvoiceAction("p1", "t1")).rejects.toThrow(
      "Termin ini sudah memiliki invoice"
    );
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
