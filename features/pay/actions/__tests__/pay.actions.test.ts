import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));
const headerValues = new Map<string, string>();
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: (k: string) => headerValues.get(k) ?? null })),
}));

const { ApiError } = await import("@mono/auth");
const { checkoutPayAction, getPayAction } = await import("../pay.actions");

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const snap = { token: "s", redirect_url: "https://pay.test/r", client_key: "k", sandbox: true };

describe("pay actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headerValues.clear();
  });

  it("reads the view anonymously, forwarding the visitor's IP and escaping the token", async () => {
    headerValues.set("x-forwarded-for", "203.0.113.9, 10.0.0.1");
    apiClient.mockResolvedValue(ok({}));
    await getPayAction("a/b");
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/pay/a%2Fb");
    expect(options).toMatchObject({
      method: "GET",
      skipAuthRefresh: true,
      headers: { "X-Forwarded-For": "203.0.113.9" },
    });
  });

  it("checks out with a POST", async () => {
    apiClient.mockResolvedValue(ok(snap));
    expect(await checkoutPayAction("t")).toMatchObject({ ok: true, data: snap });
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/pay/t/checkout");
    expect(options).toMatchObject({ method: "POST", skipAuthRefresh: true });
    expect(options.headers).toBeUndefined();
  });

  it("returns the API's refusal instead of throwing", async () => {
    apiClient.mockRejectedValue(new ApiError("Link tidak ditemukan", 404));
    expect(await getPayAction("x")).toMatchObject({
      ok: false,
      error: { status: 404, message: "Link tidak ditemukan" },
    });
  });
});
