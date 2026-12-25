import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const proxyPdf = vi.fn(async () => new Response("%PDF"));
vi.mock("@/lib/pdf-proxy", () => ({ proxyPdf }));

const invoice = await import("../(protected)/invoices/[id]/pdf/route");
const preview = await import("../(protected)/pengaturan/template-dokumen/preview/route");

beforeEach(() => proxyPdf.mockClear());

/** jsdom's Request drops the forbidden Origin header, so the guard gets a NextRequest-shaped stub. */
const post = (origin: string, body: string) =>
  ({
    headers: new Map([
      ["origin", origin],
      ["host", "app.test"],
    ]),
    nextUrl: new URL("http://app.test/pengaturan/template-dokumen/preview"),
    text: async () => body,
  }) as unknown as NextRequest;

const pay = await import("../(public)/bayar/[token]/pdf/route");

describe("pay link PDF route", () => {
  afterEach(() => vi.unstubAllGlobals());
  const get = (headers?: Record<string, string>) =>
    pay.GET(new Request("http://app.test/bayar/x/pdf", { headers }), {
      params: Promise.resolve({ token: "a/b" }),
    });

  it("streams the PDF without a session, forwarding the visitor's IP", async () => {
    vi.stubEnv("API_BASE_URL", "https://api.test");
    const fetchMock = vi.fn(
      async () =>
        new Response("%PDF", {
          headers: {
            "content-type": "application/pdf",
            "content-disposition": 'inline; filename="i.pdf"',
          },
        })
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await get({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" });
    expect(fetchMock).toHaveBeenCalledWith("https://api.test/v1/pay/a%2Fb/pdf", {
      headers: { "X-Forwarded-For": "203.0.113.9" },
      cache: "no-store",
    });
    expect(res.headers.get("content-disposition")).toBe('inline; filename="i.pdf"');
    expect(await res.text()).toBe("%PDF");
    vi.unstubAllEnvs();
  });

  it.each([
    [JSON.stringify({ message: "Link tidak ditemukan" }), "Link tidak ditemukan"],
    ["<html>", "Gagal memuat PDF"],
  ])("keeps the status of a refusal", async (body, message) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(body, { status: 404 }))
    );
    const res = await get();
    expect(res.status).toBe(404);
    expect(await res.text()).toBe(message);
  });
});

describe("invoice PDF route", () => {
  it("proxies the invoice's PDF path, escaping the id", async () => {
    await invoice.GET(new Request("http://app.test/invoices/x/pdf"), {
      params: Promise.resolve({ id: "a/b" }),
    });
    expect(proxyPdf).toHaveBeenCalledWith("/v1/invoices/a%2Fb/pdf");
  });
});

describe("letterhead preview route", () => {
  it("forwards a same-origin POST body", async () => {
    const req = post("http://app.test", '{"layout":{}}');
    await preview.POST(req);
    expect(proxyPdf).toHaveBeenCalledWith("/v1/letterheads/preview", {
      method: "POST",
      body: '{"layout":{}}',
    });
  });

  it("refuses a cross-site POST", async () => {
    const req = post("http://evil.test", "{}");
    const res = await preview.POST(req);
    expect(res.status).toBe(403);
    expect(proxyPdf).not.toHaveBeenCalled();
  });
});
