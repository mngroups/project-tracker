import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const { ApiError } = await import("@mono/auth");
const route = await import("../(public)/email/unsubscribe/route");

const req = (url: string) =>
  new Request(url, { method: "POST", body: "List-Unsubscribe=One-Click" });

describe("one-click unsubscribe route", () => {
  beforeEach(() => vi.clearAllMocks());

  it("forwards a mail client's POST to the API anonymously", async () => {
    apiClient.mockResolvedValue({ success: true, message: "ok", code: 200, data: {} });
    const res = await route.POST(req("http://app.test/email/unsubscribe?t=a.b"));
    expect(res.status).toBe(200);
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/email/unsubscribe");
    expect(options).toMatchObject({ method: "POST", params: { t: "a.b" }, skipAuthRefresh: true });
  });

  it("passes the API's refusal status through", async () => {
    apiClient.mockImplementation(async () => {
      throw new ApiError("Tautan tidak valid atau sudah kedaluwarsa", 422);
    });
    const res = await route.POST(req("http://app.test/email/unsubscribe?t=bad"));
    expect(res.status).toBe(422);
  });

  it("answers 502 when the API cannot be reached", async () => {
    apiClient.mockImplementation(async () => {
      throw new TypeError("fetch failed");
    });
    expect((await route.POST(req("http://app.test/email/unsubscribe?t=a.b"))).status).toBe(502);
  });

  it("refuses a request without a token without calling the API", async () => {
    const res = await route.POST(req("http://app.test/email/unsubscribe"));
    expect(res.status).toBe(422);
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("sends a browser that opens the link to the preference page", async () => {
    const res = await route.GET(new Request("http://app.test/email/unsubscribe?t=a.b"));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://app.test/email/berhenti?t=a.b");
  });
});
