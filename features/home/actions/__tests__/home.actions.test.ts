import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const { getHomeAction } = await import("../home.actions");

const home = {
  awaiting: [
    {
      project_id: "p",
      project_name: "P",
      milestone_id: "m",
      milestone_title: "M",
      due_date: null,
      submitted_at: "2026-01-01T00:00:00Z",
      submitted_by_name: "A",
    },
  ],
  projects: [
    {
      id: "p",
      code: "C",
      name: "P",
      status: "in_progress",
      health: "on_track",
      pm_name: null,
      progress: 10,
      progress_delta: null,
      unseen_count: 2,
      next_milestone: { title: "M", due_date: "2026-02-01" },
      latest_note: null,
      latest_update: null,
    },
  ],
  insights: { tasks_done_week: 1, files_added_week: 2, on_target: 1, late: 0, active: 1 },
};

describe("home actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("gets the home payload", async () => {
    apiClient.mockResolvedValue({ success: true, message: "ok", code: 200, data: home });
    expect(await getHomeAction()).toEqual(home);
    expect(apiClient.mock.calls[0][0]).toBe("/v1/home");
  });

  it("throws ApiError on failure", async () => {
    apiClient.mockResolvedValue({ success: false, message: "x", code: 500 });
    await expect(getHomeAction()).rejects.toBeInstanceOf(ApiError);
  });
});
