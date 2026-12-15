import { brandTokens } from "@mono/ui/brand";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const pathname = vi.fn();
vi.mock("next/headers", () => ({ headers: async () => ({ get: pathname }) }));
const getActiveOrg = vi.fn();
vi.mock("@/lib/permissions/server", () => ({ getActiveOrg }));
const fetchMock = vi.fn();

let getPageTheme: typeof import("../org-theme").getPageTheme;

const DEFAULT = { dark: false, heroColor: null, tokens: {} };
const respond = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe("getPageTheme", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    // The module remembers that auth was unreachable; start each test without that.
    vi.resetModules();
    ({ getPageTheme } = await import("../org-theme"));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("AUTH_PORTAL_URL", "https://auth.test/");
    pathname.mockReturnValue("/projects");
    getActiveOrg.mockResolvedValue({ org: { id: "o1", name: "PT A" }, orgCount: 1 });
  });

  it("returns the active organization's mode and colours, cached and time-limited", async () => {
    respond({ mode: "dark", heroColor: "#e11d48" });
    expect(await getPageTheme()).toEqual({
      dark: true,
      heroColor: "#e11d48",
      tokens: brandTokens("#e11d48", "dark"),
    });
    expect(fetchMock).toHaveBeenCalledWith("https://auth.test/branding/org-themes/o1", {
      next: { revalidate: 300 },
      signal: expect.any(AbortSignal),
    });
  });

  it("changes nothing for an organization that set nothing", async () => {
    respond({ mode: "light", heroColor: null });
    expect(await getPageTheme()).toEqual(DEFAULT);
  });

  it.each([
    ["an injected value", { mode: "dark", heroColor: "red;background:url(//x)" }],
    ["an unknown mode", { mode: "sepia", heroColor: null }],
    ["an unexpected shape", { data: {} }],
  ])("falls back to the default on %s", async (_name, body) => {
    respond(body);
    expect(await getPageTheme()).toEqual(DEFAULT);
  });

  it("stops asking for 30 seconds after auth is unreachable, then recovers", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      fetchMock.mockRejectedValue(new DOMException("timeout", "TimeoutError"));
      expect(await getPageTheme()).toEqual(DEFAULT);
      respond({ mode: "dark", heroColor: null });
      expect(await getPageTheme()).toEqual(DEFAULT);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      vi.setSystemTime(Date.now() + 30_000);
      expect((await getPageTheme()).dark).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("falls back to the default when auth is missing, refuses or is unreachable", async () => {
    respond({ message: "x" }, 404);
    expect(await getPageTheme()).toEqual(DEFAULT);
    fetchMock.mockRejectedValue(new DOMException("timeout", "TimeoutError"));
    expect(await getPageTheme()).toEqual(DEFAULT);
    getActiveOrg.mockRejectedValue(new Error("NEXT_REDIRECT"));
    expect(await getPageTheme()).toEqual(DEFAULT);
    fetchMock.mockClear();
    getActiveOrg.mockResolvedValue({ org: null, orgCount: 0 });
    expect(await getPageTheme()).toEqual(DEFAULT);
    vi.stubEnv("AUTH_PORTAL_URL", "");
    expect(await getPageTheme()).toEqual(DEFAULT);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["/login", "/logout", "/ajukan/tok", "/email/berhenti", null])(
    "keeps %s on the default look without asking for the org",
    async (path) => {
      pathname.mockReturnValue(path);
      expect(await getPageTheme()).toEqual(DEFAULT);
      expect(getActiveOrg).not.toHaveBeenCalled();
    }
  );
});
