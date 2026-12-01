import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = {
  listActivitiesAction: vi.fn(),
  markProjectSeenAction: vi.fn(),
  markAllSeenAction: vi.fn(),
  getInsightsAction: vi.fn(),
  getLatestUpdateAction: vi.fn(),
  listNotesAction: vi.fn(),
  createNoteAction: vi.fn(),
  updateNoteAction: vi.fn(),
  deleteNoteAction: vi.fn(),
};
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("../../actions/activity.actions", () => actions);
vi.mock("@/lib/toast", () => ({ toast }));

const hooks = await import("../use-activity");
const { HOME_KEY } = await import("@/features/home/hooks/use-home");
const { NOTIFICATIONS_KEY } = await import("@/features/notifications/hooks/use-notifications");

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const spy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { spy, wrapper };
};
const keys = (spy: { mock: { calls: unknown[][] } }) =>
  spy.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);

describe("activity hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pages activities 20 at a time and stops at total", async () => {
    const item = (id: string) => ({ id });
    actions.listActivitiesAction
      .mockResolvedValueOnce({
        items: Array.from({ length: 20 }, (_, i) => item(String(i))),
        total: 25,
      })
      .mockResolvedValueOnce({
        items: Array.from({ length: 5 }, (_, i) => item(`b${i}`)),
        total: 25,
      });
    const { wrapper } = setup();
    const { result } = renderHook(() => hooks.useActivities("p1"), { wrapper });
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(1));
    expect(actions.listActivitiesAction).toHaveBeenCalledWith("p1", 1);
    expect(result.current.hasNextPage).toBe(true);
    await act(() => result.current.fetchNextPage());
    expect(actions.listActivitiesAction).toHaveBeenLastCalledWith("p1", 2);
    await waitFor(() => expect(result.current.hasNextPage).toBe(false));
  });

  it("fetches insights, latest update and notes", async () => {
    actions.getInsightsAction.mockResolvedValue({ progress: 1 });
    actions.getLatestUpdateAction.mockResolvedValue(null);
    actions.listNotesAction.mockResolvedValue({ items: [] });
    const { wrapper } = setup();
    const i = renderHook(() => hooks.useInsights("p"), { wrapper });
    const u = renderHook(() => hooks.useLatestUpdate("p"), { wrapper });
    const n = renderHook(() => hooks.useNotes("p"), { wrapper });
    await waitFor(() => expect(i.result.current.data).toEqual({ progress: 1 }));
    await waitFor(() => expect(u.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(n.result.current.data).toEqual({ items: [] }));
  });

  it("useMarkSeen invalidates home and notifications", async () => {
    actions.markProjectSeenAction.mockResolvedValue(undefined);
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useMarkSeen("p1"), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(keys(spy)).toEqual(expect.arrayContaining([HOME_KEY, NOTIFICATIONS_KEY]));
  });

  it("useMarkAllSeen invalidates activity, home and notifications", async () => {
    actions.markAllSeenAction.mockResolvedValue(undefined);
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useMarkAllSeen(), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(keys(spy)).toEqual(
      expect.arrayContaining([hooks.ACTIVITY_KEY, HOME_KEY, NOTIFICATIONS_KEY])
    );
  });

  it("note mutations invalidate notes, update, activity and home", async () => {
    actions.createNoteAction.mockResolvedValue({});
    actions.updateNoteAction.mockResolvedValue({});
    actions.deleteNoteAction.mockResolvedValue(undefined);
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => hooks.useNoteMutations("p1"), { wrapper });
    await act(() => result.current.create.mutateAsync({ body: "a" }));
    await act(() => result.current.update.mutateAsync({ noteId: "n", body: "b" }));
    await act(() => result.current.remove.mutateAsync("n"));
    expect(actions.updateNoteAction).toHaveBeenCalledWith("p1", "n", { body: "b" });
    expect(actions.deleteNoteAction).toHaveBeenCalledWith("p1", "n");
    const ks = JSON.stringify(keys(spy));
    for (const k of [
      hooks.NOTES_KEY("p1"),
      hooks.LATEST_UPDATE_KEY("p1"),
      hooks.ACTIVITY_KEY,
      HOME_KEY,
    ])
      expect(ks).toContain(JSON.stringify(k));
  });

  it("toasts note errors", async () => {
    actions.createNoteAction.mockRejectedValue(new Error("boom"));
    actions.updateNoteAction.mockRejectedValue(new Error("boom"));
    actions.deleteNoteAction.mockRejectedValue(new Error("boom"));
    const { wrapper } = setup();
    const { result } = renderHook(() => hooks.useNoteMutations("p1"), { wrapper });
    await act(async () => {
      await result.current.create.mutateAsync({ body: "a" }).catch(() => {});
      await result.current.update.mutateAsync({ noteId: "n", body: "a" }).catch(() => {});
      await result.current.remove.mutateAsync("n").catch(() => {});
    });
    expect(toast.error).toHaveBeenCalledTimes(3);
  });
});
