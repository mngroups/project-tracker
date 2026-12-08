import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
