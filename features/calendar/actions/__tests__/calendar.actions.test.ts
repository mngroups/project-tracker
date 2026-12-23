import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const a = await import("../calendar.actions");

const lastCall = () => {
  const [path, init] = apiClient.mock.calls.at(-1) ?? [];
  return { path, method: init?.method, body: init?.body ? JSON.parse(init.body) : undefined };
};

describe("calendar actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.mockResolvedValue({ success: true, data: {} });
  });

  it.each([
    [() => a.getCalendarAction(), "/v1/calendar", "GET"],
    [() => a.connectCalendarAction(), "/v1/calendar/connect", "POST"],
    [() => a.disconnectCalendarAction(), "/v1/calendar", "DELETE"],
  ])("calls the right endpoint (%#)", async (run, path, method) => {
    await run();
    expect(lastCall()).toMatchObject({ path, method });
  });

  it("sends the settings as JSON", async () => {
    const body = {
      work_days: [1],
      work_start: "09:00",
      work_end: "17:00",
      slot_minutes: 60,
      min_notice_hours: 24,
      horizon_days: 14,
    };
    await a.saveCalendarSettingsAction(body);
    expect(lastCall()).toMatchObject({ path: "/v1/calendar/settings", method: "PUT", body });
  });

  it("throws the API message on a failed read", async () => {
    apiClient.mockResolvedValue({ success: false, message: "Gagal", code: 500 });
    await expect(a.getCalendarAction()).rejects.toThrow("Gagal");
  });
});
