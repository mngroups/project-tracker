import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getAccessToken = vi.fn();
vi.mock("@/lib/session", () => ({ getAccessToken }));
vi.mock("server-only", () => ({}));

const { proxyPdf } = await import("../pdf-proxy");

const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("API_BASE_URL", "https://api.test");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("proxyPdf", () => {
  it("forwards the bearer and streams the PDF back", async () => {
    getAccessToken.mockResolvedValue("tok");
    fetchMock.mockResolvedValue(
      new Response("%PDF-1.4", {
        status: 200,
        headers: {
          "content-type": "application/pdf",
          "content-disposition": 'inline; filename="INV-1.pdf"',
        },
      })
    );
    const res = await proxyPdf("/v1/invoices/i1/pdf");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.test/v1/invoices/i1/pdf",
      expect.objectContaining({ method: "GET", headers: { authorization: "Bearer tok" } })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe('inline; filename="INV-1.pdf"');
    expect(await res.text()).toBe("%PDF-1.4");
  });

  it("sends a JSON body on POST", async () => {
    getAccessToken.mockResolvedValue("tok");
    fetchMock.mockResolvedValue(
      new Response("%PDF", { headers: { "content-type": "application/pdf" } })
    );
    await proxyPdf("/v1/letterheads/preview", { method: "POST", body: '{"a":1}' });
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: '{"a":1}',
      headers: { authorization: "Bearer tok", "content-type": "application/json" },
    });
  });

  it("answers 401 without a session and passes API errors through as text", async () => {
    getAccessToken.mockResolvedValue(undefined);
    expect((await proxyPdf("/x")).status).toBe(401);
    getAccessToken.mockResolvedValue("tok");
    fetchMock.mockResolvedValue(
      Response.json({ success: false, message: "Invoice tidak ditemukan" }, { status: 404 })
    );
    const res = await proxyPdf("/x");
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("Invoice tidak ditemukan");
  });
});
