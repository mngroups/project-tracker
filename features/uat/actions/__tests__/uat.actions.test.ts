import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
const getAccessToken = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient, getAccessToken }));

const actions = await import("../uat.actions");

const input = {
  starts_at: "2026-12-05T07:00:00.000Z",
  duration_minutes: 60,
  meeting_url: " https://meet.example/x ",
  staging_url: "",
  build_version: " v1 ",
  review_until: "",
  notes: "n",
  scenarios: [{ title: "Login" }],
};

describe("uat actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a session, clearing empty optional fields to null", async () => {
    apiClient.mockResolvedValue({ success: true, data: { id: "s1" } });
    await actions.createUatAction("p1", "m1", input);
    const [path, init] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/projects/p1/milestones/m1/uat");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toMatchObject({
      meeting_url: "https://meet.example/x",
      staging_url: null,
      build_version: "v1",
      review_until: null,
      scenarios: [{ title: "Login" }],
    });
  });

  it("patches, reads and records results on their routes", async () => {
    apiClient.mockResolvedValue({ success: true, data: {} });
    await actions.updateUatAction("p1", "s1", input);
    expect(apiClient.mock.calls[0][0]).toBe("/v1/projects/p1/uat/s1");
    expect(apiClient.mock.calls[0][1].method).toBe("PATCH");
    await actions.getUatAction("p1", "m1");
    expect(apiClient.mock.calls[1][0]).toBe("/v1/projects/p1/milestones/m1/uat");
    await actions.setScenarioResultAction("p1", "s1", "c1", { result: "failed", note: " rusak " });
    expect(apiClient.mock.calls[2][0]).toBe("/v1/projects/p1/uat/s1/scenarios/c1/result");
    expect(JSON.parse(apiClient.mock.calls[2][1].body)).toEqual({
      result: "failed",
      note: "rusak",
    });
  });

  it("throws the API's message on failure", async () => {
    apiClient.mockResolvedValue({ success: false, message: "Sesi sudah ditutup", code: 409 });
    await expect(actions.getUatAction("p1", "m1")).rejects.toThrow("Sesi sudah ditutup");
  });

  it("returns the calendar text with the file name from the header", async () => {
    getAccessToken.mockResolvedValue("tok");
    apiClient.mockResolvedValue({ success: true, data: {} });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("BEGIN:VCALENDAR", {
        headers: { "content-disposition": 'attachment; filename="uat-DEMO-01-ronde-1.ics"' },
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    const file = await actions.getUatCalendarAction("p1", "s1");
    expect(file).toEqual({ filename: "uat-DEMO-01-ronde-1.ics", content: "BEGIN:VCALENDAR" });
    expect(apiClient.mock.calls[0][0]).toBe("/v1/auth/check");
    expect(fetchMock.mock.calls[0][0]).toContain("/v1/projects/p1/uat/s1/calendar.ics");
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Authorization: "Bearer tok" });
  });

  it("says the session ended on a 401", async () => {
    apiClient.mockResolvedValue({ success: true, data: {} });
    getAccessToken.mockResolvedValue("tok");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 401 })));
    await expect(actions.getUatCalendarAction("p1", "s1")).rejects.toThrow(
      "Sesi berakhir, muat ulang halaman"
    );
  });

  it("falls back to a default name, and throws when the download fails", async () => {
    apiClient.mockResolvedValue({ success: true, data: {} });
    getAccessToken.mockResolvedValue(undefined);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x")));
    expect((await actions.getUatCalendarAction("p1", "s1")).filename).toBe("uat.ics");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("no", { status: 404 })));
    await expect(actions.getUatCalendarAction("p1", "s1")).rejects.toThrow();
  });
});
