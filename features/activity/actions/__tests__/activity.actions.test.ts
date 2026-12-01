import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const a = await import("../activity.actions");

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const fail = { success: false, message: "Gagal", code: 403 };
const note = {
  id: "n1",
  author_name: "A",
  author_role: "pm",
  body: "x",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  can_edit: true,
};
const forecast = { kind: "late", date: "2026-02-01", days_late: 3, severe: false };
const insights = {
  progress: 40,
  progress_delta: null,
  weekly_progress: [1, 2],
  week: { tasks_done: 1, files_added: 0, milestones_moved: 0 },
  forecast,
};
const update = {
  week_start: "2026-01-05",
  summary: {
    tasks_done: 1,
    files_added: 0,
    milestones: [{ title: "M", type: "milestone_approved" }],
    progress: 10,
    progress_delta: 2,
    forecast: { kind: "insufficient" },
    empty: false,
  },
  notes: [note],
};
const activity = {
  items: [
    {
      id: "a1",
      type: "task_completed",
      actor_id: "u1",
      actor_name: "A",
      actor_role: "pm",
      created_at: "2026-01-01T00:00:00Z",
      is_new: true,
      milestone_id: null,
      payload: {},
      count: 1,
      children: [{ id: "c", payload: {}, created_at: "2026-01-01T00:00:00Z" }],
    },
  ],
  total: 1,
  last_seen_at: null,
};

const call = (i = 0) => ({ path: apiClient.mock.calls[i][0], opts: apiClient.mock.calls[i][1] });

describe("activity actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists activities, 20 per page", async () => {
    apiClient.mockResolvedValue(ok(activity));
    expect(await a.listActivitiesAction("p1", 2)).toEqual(activity);
    expect(call().path).toBe("/v1/projects/p1/activities");
    expect(call().opts).toMatchObject({ method: "GET", params: { page: 2, page_size: 20 } });
  });

  it("marks a project and all as seen", async () => {
    apiClient.mockResolvedValue(ok(null));
    await a.markProjectSeenAction("p1");
    await a.markAllSeenAction();
    expect(call(0)).toMatchObject({
      path: "/v1/projects/p1/seen",
      opts: { method: "POST", body: "{}" },
    });
    expect(call(1)).toMatchObject({
      path: "/v1/activities/seen",
      opts: { method: "POST", body: "{}" },
    });
  });

  it("gets insights and the latest update (nullable)", async () => {
    apiClient.mockResolvedValueOnce(ok(insights)).mockResolvedValueOnce(ok(update));
    expect(await a.getInsightsAction("p1")).toEqual(insights);
    expect(await a.getLatestUpdateAction("p1")).toEqual(update);
    expect(call(1).path).toBe("/v1/projects/p1/updates/latest");
    apiClient.mockResolvedValueOnce(ok(null));
    expect(await a.getLatestUpdateAction("p1")).toBeNull();
  });

  it("lists, creates, updates and deletes notes", async () => {
    apiClient
      .mockResolvedValueOnce(ok({ items: [note] }))
      .mockResolvedValueOnce(ok(note))
      .mockResolvedValueOnce(ok(note))
      .mockResolvedValueOnce(ok(null));
    expect(await a.listNotesAction("p1")).toEqual({ items: [note] });
    expect(await a.createNoteAction("p1", { body: "hi" })).toEqual(note);
    expect(await a.updateNoteAction("p1", "n1", { body: "yo" })).toEqual(note);
    await a.deleteNoteAction("p1", "n1");
    expect(call(0).path).toBe("/v1/projects/p1/notes");
    expect(call(1)).toMatchObject({ opts: { method: "POST", body: '{"body":"hi"}' } });
    expect(call(2)).toMatchObject({
      path: "/v1/projects/p1/notes/n1",
      opts: { method: "PATCH", body: '{"body":"yo"}' },
    });
    expect(call(3)).toMatchObject({
      path: "/v1/projects/p1/notes/n1",
      opts: { method: "DELETE" },
    });
  });

  it("throws ApiError on success: false", async () => {
    apiClient.mockResolvedValue(fail);
    const calls = [
      () => a.listActivitiesAction("p", 1),
      () => a.markProjectSeenAction("p"),
      () => a.markAllSeenAction(),
      () => a.getInsightsAction("p"),
      () => a.getLatestUpdateAction("p"),
      () => a.listNotesAction("p"),
      () => a.createNoteAction("p", { body: "x" }),
      () => a.updateNoteAction("p", "n", { body: "x" }),
      () => a.deleteNoteAction("p", "n"),
    ];
    for (const c of calls) await expect(c()).rejects.toBeInstanceOf(ApiError);
  });
});
