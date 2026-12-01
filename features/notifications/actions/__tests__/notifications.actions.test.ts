import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const { listNotificationsAction } = await import("../notifications.actions");

const data = {
  items: [
    {
      id: "1",
      type: "milestone_approved",
      actor_name: "A",
      actor_role: "client",
      created_at: "2026-01-01T00:00:00Z",
      project_id: "p",
      project_name: "P",
      milestone_id: null,
      payload: {},
      href: "/projects/p",
    },
  ],
  unseen_count: 1,
};

describe("notifications actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists the latest 20", async () => {
    apiClient.mockResolvedValue({ success: true, message: "ok", code: 200, data });
    expect(await listNotificationsAction()).toEqual(data);
    expect(apiClient.mock.calls[0][0]).toBe("/v1/notifications");
    expect(apiClient.mock.calls[0][1]).toMatchObject({ params: { limit: 20 } });
  });

  it("throws ApiError on failure", async () => {
    apiClient.mockResolvedValue({ success: false, message: "x", code: 500 });
    await expect(listNotificationsAction()).rejects.toBeInstanceOf(ApiError);
  });
});
