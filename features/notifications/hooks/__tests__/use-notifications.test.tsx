import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TestWrapper } from "@/test-utils/test-wrapper";

const actions = { listNotificationsAction: vi.fn() };
vi.mock("../../actions/notifications.actions", () => actions);

const { NOTIFICATIONS_KEY, useNotifications } = await import("../use-notifications");

describe("useNotifications", () => {
  it("fetches notifications", async () => {
    actions.listNotificationsAction.mockResolvedValue({ items: [], unseen_count: 0 });
    const { result } = renderHook(() => useNotifications(), { wrapper: TestWrapper });
    await waitFor(() => expect(result.current.data?.unseen_count).toBe(0));
    expect(NOTIFICATIONS_KEY).toEqual(["notifications"]);
  });
});
