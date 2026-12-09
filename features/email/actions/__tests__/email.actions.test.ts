import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));
const headerValues = new Map<string, string>();
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: (k: string) => headerValues.get(k) ?? null })),
}));

const { getEmailPreferenceAction, setWeeklySummaryAction } = await import("../email.actions");

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const pref = { email: "j***@klien.id", weekly_summary: false };

describe("email actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headerValues.clear();
  });

  it("reads the preference anonymously with the token in the query", async () => {
    headerValues.set("x-forwarded-for", "203.0.113.9, 10.0.0.1");
    apiClient.mockResolvedValue(ok(pref));
    expect(await getEmailPreferenceAction("a.b")).toMatchObject({ ok: true, data: pref });
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/email/preferences");
    expect(options).toMatchObject({
      method: "GET",
      params: { t: "a.b" },
      skipAuthRefresh: true,
      headers: { "X-Forwarded-For": "203.0.113.9" },
    });
  });

  it("sets weekly_summary with a PUT body", async () => {
    apiClient.mockResolvedValue(ok({ ...pref, weekly_summary: true }));
    const res = await setWeeklySummaryAction("a.b", true);
    expect(res).toMatchObject({ ok: true, data: { weekly_summary: true } });
    const [, options] = apiClient.mock.calls[0];
    expect(options).toMatchObject({
      method: "PUT",
      params: { t: "a.b" },
      body: JSON.stringify({ weekly_summary: true }),
    });
    expect(options.headers).toBeUndefined();
  });

  it("returns the API's refusal instead of throwing", async () => {
    const { ApiError } = await import("@mono/auth");
    apiClient.mockRejectedValue(new ApiError("Tautan tidak valid atau sudah kedaluwarsa", 422));
    expect(await setWeeklySummaryAction("bad", false)).toMatchObject({
      ok: false,
      error: { status: 422, message: "Tautan tidak valid atau sudah kedaluwarsa" },
    });
  });
});
