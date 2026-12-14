import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Milestone, Project, Task } from "@/features/projects/schema";
import { renderWithProviders } from "@/test-utils/render";

const getInsightsAction = vi.fn();
const getLatestUpdateAction = vi.fn();
const listNotesAction = vi.fn().mockResolvedValue({ items: [] });
vi.mock("@/features/activity/actions/activity.actions", () => ({
  getInsightsAction,
  getLatestUpdateAction,
  listNotesAction,
}));
vi.mock("@/features/home/actions/home.actions", () => ({ getHomeAction: vi.fn() }));
vi.mock("@/features/notifications/hooks/use-notifications", () => ({
  NOTIFICATIONS_KEY: ["notifications"],
}));

const { OverviewTab } = await import("../overview-tab");

const insights = (forecast: unknown, over: Record<string, unknown> = {}) => ({
  progress: 68,
  progress_delta: 12,
  weekly_progress: [],
  week: { tasks_done: 4, files_added: 1, milestones_moved: 1 },
  forecast,
  ...over,
});

const render = (ui: React.ReactElement) =>
  renderWithProviders(
    <PermissionsProvider permissions={["project:view"]}>{ui}</PermissionsProvider>
  );

const task = (over: Partial<Task> = {}): Task => ({
  id: "t1",
  milestone_id: "m1",
  title: "Task",
  status: "todo",
  assignee_name: null,
  due_date: null,
  position: 1,
  is_internal: false,
  ...over,
});

const milestone = (over: Partial<Milestone> = {}): Milestone => ({
  id: "m1",
  title: "Desain",
  description: "",
  position: 1,
  due_date: "2026-02-01",
  status: "approved",
  progress: 100,
  decided_by_name: null,
  decided_at: null,
  decision_note: null,
  tasks: [],
  ...over,
});

const base: Project = {
  id: "p1",
  code: "PRJ-1",
  kind: "client" as const,
  name: "Portal",
  description: "Portal untuk klien",
  status: "in_progress",
  health: "on_track",
  pm_name: null,
  start_date: "2026-01-01",
  target_date: "2999-01-01",
  progress: 68,
  is_overdue: false,
  milestone_count: 4,
  milestone_done_count: 2,
  awaiting_approval_count: 1,
  updated_at: "2026-01-02T00:00:00Z",
  completed_at: null,
  milestones: [
    milestone({ id: "m4", title: "Peluncuran", position: 4, status: "pending", progress: 0 }),
    milestone({ id: "m1", title: "Discovery", position: 1, tasks: [task({ status: "done" })] }),
    milestone({ id: "m2", title: "Desain", position: 2 }),
    milestone({
      id: "m3",
      title: "Pengembangan",
      position: 3,
      status: "changes_requested",
      progress: 40,
      tasks: [task({ id: "t2", status: "done" }), task({ id: "t3" })],
    }),
  ],
};

describe("OverviewTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getInsightsAction.mockResolvedValue(insights({ kind: "on_target", date: "2026-12-05" }));
    getLatestUpdateAction.mockResolvedValue(null);
  });

  it("orders update card, insights, timeline and panels", async () => {
    getLatestUpdateAction.mockResolvedValue({
      week_start: "2026-11-16",
      summary: {
        tasks_done: 0,
        files_added: 0,
        milestones: [],
        progress: 68,
        progress_delta: null,
        forecast: null,
        empty: true,
      },
      notes: [],
    });
    render(<OverviewTab project={base} />);
    const update = await screen.findByText("Kabar terbaru");
    const progress = await screen.findByText("Progres");
    const timeline = screen.getByText("Timeline pengiriman");
    const jadwal = screen.getByText("Jadwal");
    const order = [update, progress, timeline, jadwal];
    for (let i = 0; i < order.length - 1; i++) {
      expect(
        order[i].compareDocumentPosition(order[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    }
  });

  it("internal overview shows Selesai instead of approvals and no client access", async () => {
    renderWithProviders(
      <PermissionsProvider permissions={["project:view", "project:manage"]}>
        <OverviewTab project={{ ...base, kind: "internal" }} />
      </PermissionsProvider>
    );
    expect(await screen.findByText("Jadwal")).toBeInTheDocument();
    expect(screen.queryByText("Persetujuan")).toBeNull();
    expect(screen.queryByText("Menunggu persetujuan")).toBeNull();
    expect(screen.getByTestId("milestone-summary")).toHaveTextContent("Selesai");
    expect(screen.queryByText("Akses klien")).toBeNull();
    await waitFor(() => expect(screen.getAllByText(/milestone selesai/)).toHaveLength(2));
    expect(screen.queryByText(/milestone disetujui/)).toBeNull();
  });

  it("shows progress with delta and the 7-day counts", async () => {
    render(<OverviewTab project={base} />);
    expect(await screen.findByText(/\+12% dalam 7 hari/)).toBeInTheDocument();
    expect(screen.getByTestId("insight-progress")).toHaveTextContent(
      "2 dari 4 milestone disetujui"
    );
    const week = screen.getByTestId("insight-week");
    expect(week).toHaveTextContent("4task selesai");
    expect(week).toHaveTextContent("1file baru");
    expect(week).toHaveTextContent("1kabar milestone");
  });

  it("forecast: on target", async () => {
    render(<OverviewTab project={base} />);
    const card = await screen.findByTestId("insight-forecast");
    expect(card).toHaveTextContent("5 Des 2026");
    expect(card).toHaveTextContent("Sesuai target");
    expect(card).toHaveTextContent("target 1 Jan 2999".replace("1 Jan 2999", "1 Jan"));
  });

  it("forecast: late, severe gets a warning label", async () => {
    getInsightsAction.mockResolvedValue(
      insights({ kind: "late", date: "2027-01-05", days_late: 9, severe: true })
    );
    render(<OverviewTab project={base} />);
    const card = await screen.findByTestId("insight-forecast");
    expect(card).toHaveTextContent("5 Jan 2027");
    expect(screen.getByText("Sekitar 9 hari setelah target").className).toMatch(/warning|amber/);
  });

  it("forecast: late, not severe", async () => {
    getInsightsAction.mockResolvedValue(
      insights({ kind: "late", date: "2027-01-05", days_late: 2, severe: false })
    );
    render(<OverviewTab project={base} />);
    expect(await screen.findByTestId("insight-forecast")).toHaveTextContent("Sekitar 2 hari");
  });

  it("forecast: insufficient data", async () => {
    getInsightsAction.mockResolvedValue(
      insights({ kind: "insufficient" }, { progress_delta: null })
    );
    render(<OverviewTab project={base} />);
    expect(
      await screen.findByText("Perkiraan muncul setelah progres tercatat selama 7 hari")
    ).toBeInTheDocument();
    expect(screen.queryByText(/minggu ini$/)).not.toBeInTheDocument();
  });

  it("forecast: null hides the card", async () => {
    getInsightsAction.mockResolvedValue(insights(null));
    render(<OverviewTab project={base} />);
    await screen.findByTestId("insight-progress");
    expect(screen.queryByTestId("insight-forecast")).not.toBeInTheDocument();
  });

  it("shows skeleton cards while insights load", () => {
    getInsightsAction.mockReturnValue(new Promise(() => {}));
    render(<OverviewTab project={base} />);
    expect(screen.getByTestId("insights-skeleton")).toBeInTheDocument();
  });

  it("shows time left in the Jadwal panel", () => {
    render(<OverviewTab project={base} />);
    expect(screen.getByTestId("schedule")).toHaveTextContent("hari lagi");
  });

  it("draws the timeline in position order with done / current / upcoming steps", () => {
    render(<OverviewTab project={base} />);
    const steps = screen.getAllByTestId("timeline-step");
    expect(steps.map((s) => s.textContent?.split(/\d/)[0])).toEqual([
      "Discovery",
      "Desain",
      "Pengembangan",
      "Peluncuran",
    ]);
    expect(steps.map((s) => s.getAttribute("data-state"))).toEqual([
      "done",
      "done",
      "current",
      "upcoming",
    ]);
    expect(steps[2]).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("progressbar", { name: "Progres pengiriman" })).toHaveAttribute(
      "aria-valuenow",
      "68"
    );
    expect(screen.getByText("2 dari 4 milestone disetujui")).toBeInTheDocument();
  });

  it("summarises approvals and the schedule, and shows the description", () => {
    render(<OverviewTab project={base} />);
    const approvals = screen.getByTestId("approval-summary");
    expect(within(approvals).getByText("Menunggu persetujuan").nextSibling).toHaveTextContent("1");
    expect(within(approvals).getByText("Perlu revisi").nextSibling).toHaveClass("text-destructive");
    const schedule = screen.getByTestId("schedule");
    expect(schedule).toHaveTextContent("1 Jan 2026");
    expect(schedule).not.toHaveTextContent("Selesai pada");
    expect(screen.getByText("Portal untuk klien")).toBeInTheDocument();
  });

  it("handles a finished project without milestones, tasks or description", () => {
    render(
      <OverviewTab
        project={{
          ...base,
          status: "completed",
          description: "",
          completed_at: "2026-02-03T04:00:00Z",
          milestones: [],
          milestone_count: 0,
          milestone_done_count: 0,
        }}
      />
    );
    expect(screen.getByTestId("schedule")).toHaveTextContent("Selesai");
    expect(screen.getByText("Belum ada milestone")).toBeInTheDocument();
    expect(screen.getByTestId("schedule")).toHaveTextContent("Selesai pada");
    expect(screen.queryByText("Deskripsi")).not.toBeInTheDocument();
  });

  it("marks an overdue target in red", () => {
    render(<OverviewTab project={{ ...base, target_date: "2000-01-01" }} />);
    expect(screen.getByText(/^Terlambat \d+ hari$/)).toHaveClass("text-destructive");
  });
});
