import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const listActivitiesAction = vi.fn();
vi.mock("@/features/activity/actions/activity.actions", () => ({ listActivitiesAction }));
vi.mock("@/features/notifications/hooks/use-notifications", () => ({
  NOTIFICATIONS_KEY: ["notifications"],
}));
vi.mock("@/features/home/actions/home.actions", () => ({ getHomeAction: vi.fn() }));

const { ActivityTab } = await import("../activity-tab");

const item = (id: string, isNew: boolean, over: Record<string, unknown> = {}) => ({
  id,
  type: "milestone_approved",
  actor_id: "u1",
  actor_name: "Rina Novita",
  actor_role: "Project Manager",
  created_at: "2026-11-19T02:00:00Z",
  is_new: isNew,
  milestone_id: null,
  payload: { title: `Item ${id}` },
  count: 1,
  children: [],
  ...over,
});

describe("ActivityTab", () => {
  beforeEach(() => vi.clearAllMocks());

  it("places the divider after the last new item", async () => {
    listActivitiesAction.mockResolvedValue({
      items: [
        item("a", true),
        item("b", true),
        item("c", false),
        item("d", false),
        item("e", false),
      ],
      total: 5,
      last_seen_at: null,
    });
    renderWithProviders(<ActivityTab projectId="p1" />);
    const divider = await screen.findByText("Sejak kunjungan terakhir Anda");
    const text = document.body.textContent ?? "";
    expect(text.indexOf("Item b")).toBeLessThan(text.indexOf("Sejak kunjungan terakhir Anda"));
    expect(text.indexOf("Sejak kunjungan terakhir Anda")).toBeLessThan(text.indexOf("Item c"));
    expect(divider).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "baru" })).toHaveLength(2);
  });

  it("has no divider when nothing is new, and no load more on the last page", async () => {
    listActivitiesAction.mockResolvedValue({
      items: [item("a", false)],
      total: 1,
      last_seen_at: null,
    });
    renderWithProviders(<ActivityTab projectId="p1" />);
    await screen.findByText(/Item a/);
    expect(screen.queryByText("Sejak kunjungan terakhir Anda")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Muat lebih banyak" })).not.toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    listActivitiesAction.mockResolvedValue({ items: [], total: 0, last_seen_at: null });
    renderWithProviders(<ActivityTab projectId="p1" />);
    expect(await screen.findByText("Belum ada aktivitas")).toBeInTheDocument();
  });

  it("shows skeleton rows while loading", () => {
    listActivitiesAction.mockReturnValue(new Promise(() => {}));
    renderWithProviders(<ActivityTab projectId="p1" />);
    expect(screen.getByTestId("activity-skeleton")).toBeInTheDocument();
  });

  it("loads the next page", async () => {
    const user = userEvent.setup();
    listActivitiesAction
      .mockResolvedValueOnce({ items: [item("a", false)], total: 40, last_seen_at: null })
      .mockResolvedValueOnce({ items: [item("z", false)], total: 40, last_seen_at: null });
    renderWithProviders(<ActivityTab projectId="p1" />);
    await user.click(await screen.findByRole("button", { name: "Muat lebih banyak" }));
    await waitFor(() => expect(screen.getByText(/Item z/)).toBeInTheDocument());
    expect(listActivitiesAction).toHaveBeenLastCalledWith("p1", 2);
  });
});
