import { ApiError } from "@mono/auth";
import { PermissionsProvider } from "@mono/auth/react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const getProjectAction = vi.fn();
vi.mock("@/features/projects/actions/projects.actions", () => ({ getProjectAction }));
const getHomeAction = vi.fn();
const markProjectSeenAction = vi.fn();
const listActivitiesAction = vi.fn();
vi.mock("@/features/home/actions/home.actions", () => ({ getHomeAction }));
vi.mock("@/features/activity/actions/activity.actions", () => ({
  markProjectSeenAction,
  listActivitiesAction,
  getInsightsAction: vi.fn().mockResolvedValue({
    progress: 45,
    progress_delta: null,
    weekly_progress: [],
    week: { tasks_done: 0, files_added: 0, milestones_moved: 0 },
    forecast: null,
  }),
  getLatestUpdateAction: vi.fn().mockResolvedValue(null),
}));
vi.mock("@/features/notifications/hooks/use-notifications", () => ({
  NOTIFICATIONS_KEY: ["notifications"],
}));
vi.mock("@/features/uat/actions/uat.actions", () => ({
  getUatAction: vi.fn().mockResolvedValue({
    session: null,
    earlier_rounds: [],
    effective_staging_url: null,
    effective_build_version: null,
  }),
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const getProjectBillingAction = vi.fn();
vi.mock("@/features/billing/actions/billing.actions", () => ({ getProjectBillingAction }));
const noBilling = {
  contract_value: null,
  ppn_enabled: false,
  payment_scheme: null,
  billing: { name: null, address: null, npwp: null, email: null },
  retainer: { amount: null, day: null },
  terms: [],
  invoices: [],
  totals: { contract: 0, billed: 0, received: 0, outstanding: 0 },
  sum_matches: true,
};

let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { ProjectDetailPage } = await import("../project-detail-page");
const { ProjectDetailSkeleton } = await import("../project-detail-skeleton");
const { MilestoneItem } = await import("../milestone-item");

const task = (over: Record<string, unknown> = {}) => ({
  id: "t1",
  milestone_id: "m1",
  title: "Rancang halaman",
  status: "todo",
  assignee_name: "Budi",
  due_date: "2026-02-01",
  position: 1,
  is_internal: false,
  ...over,
});
const milestone = (over: Record<string, unknown> = {}) => ({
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
const project = {
  id: "p1",
  code: "PRJ-1",
  kind: "client" as const,
  name: "Portal Klien dengan Nama yang Sangat Panjang Sekali",
  description: "Portal untuk klien",
  status: "in_progress",
  health: "at_risk",
  start_date: "2026-01-01",
  target_date: "2026-03-01",
  progress: 45,
  is_overdue: true,
  milestone_count: 3,
  milestone_done_count: 1,
  awaiting_approval_count: 0,
  updated_at: "2026-01-02T00:00:00Z",
  completed_at: null,
  milestones: [
    // Out of order on purpose: the UI sorts by `position`.
    milestone({
      id: "m3",
      title: "Peluncuran",
      position: 3,
      status: "pending",
      progress: 0,
    }),
    milestone({ id: "m1", title: "Desain", position: 1 }),
    milestone({
      id: "m2",
      title: "Pengembangan",
      position: 2,
      status: "changes_requested",
      progress: 40,
      decision_note: "Perbaiki alur login",
      decided_by_name: "Sari",
      decided_at: "2026-02-10T00:00:00Z",
      tasks: [task({ id: "t2", title: "Bangun login", is_internal: true })],
    }),
  ],
};

function renderPage(permissions: string[] = ["project:view", "project:manage"]) {
  return renderWithProviders(
    <PermissionsProvider permissions={permissions}>
      <ProjectDetailPage id="p1" />
    </PermissionsProvider>
  );
}

describe("ProjectDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    getProjectAction.mockResolvedValue(project);
    getHomeAction.mockResolvedValue({ projects: [{ id: "p1", unseen_count: 6 }] });
    markProjectSeenAction.mockResolvedValue(undefined);
    listActivitiesAction.mockResolvedValue({ items: [], total: 0, last_seen_at: null });
    getProjectBillingAction.mockResolvedValue(noBilling);
  });

  it("shows the Pembayaran tab to the billing team even before a scheme exists", async () => {
    window.history.replaceState(null, "", "/?tab=pembayaran");
    renderPage(["project:view", "project.billing:manage"]);
    const tab = await screen.findByRole("tab", { name: "Pembayaran" });
    expect(tab).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("Belum ada skema pembayaran")).toBeInTheDocument();
  });

  it("hides Pembayaran from a client until the project has billing", async () => {
    window.history.replaceState(null, "", "/?tab=pembayaran");
    renderPage(["project:view"]);
    await screen.findByRole("tab", { name: "Ringkasan" });
    await waitFor(() => expect(getProjectBillingAction).toHaveBeenCalledWith("p1"));
    expect(screen.queryByRole("tab", { name: "Pembayaran" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Ringkasan" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows Pembayaran to a client once the project has a contract", async () => {
    getProjectBillingAction.mockResolvedValue({ ...noBilling, contract_value: 50_000_000 });
    renderPage(["project:view"]);
    expect(await screen.findByRole("tab", { name: "Pembayaran" })).toBeInTheDocument();
  });

  it("internal project has no Pembayaran tab and ?tab=pembayaran falls back to Ringkasan", async () => {
    window.history.replaceState(null, "", "/?tab=pembayaran");
    getProjectAction.mockResolvedValue({ ...project, kind: "internal" });
    renderPage(["project:view", "project:manage", "project.billing:manage"]);
    expect(await screen.findByRole("tab", { name: "Ringkasan" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.queryByRole("tab", { name: "Pembayaran" })).not.toBeInTheDocument();
    expect(getProjectBillingAction).not.toHaveBeenCalled();
  });

  it("internal header shows the Internal badge, Penanggung jawab and no PM contact", async () => {
    getProjectAction.mockResolvedValue({
      ...project,
      kind: "internal",
      pm_name: "Rina Novita",
      pm_email: null,
      pm_phone: null,
    });
    renderPage();
    expect(await screen.findByText("Penanggung jawab")).toBeInTheDocument();
    expect(screen.getByText("Internal")).toBeInTheDocument();
    expect(screen.queryByText("Project Manager Anda")).toBeNull();
    expect(screen.queryByTestId("contact-pm")).toBeNull();
  });

  it("shows the skeleton while loading", () => {
    getProjectAction.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId("project-detail-skeleton")).toBeInTheDocument();
  });

  it("renders the skeleton component", () => {
    renderWithProviders(<ProjectDetailSkeleton />);
    expect(screen.getByTestId("project-detail-skeleton")).toBeInTheDocument();
  });

  it("header shows name, labels, progress and Terlambat", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { name: project.name })).toBeInTheDocument();
    expect(screen.getByText("Berisiko")).toBeInTheDocument();
    expect(screen.getByText("Berjalan")).toBeInTheDocument();
    expect(screen.getByText("Terlambat")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")[0]).toHaveAttribute("aria-valuenow", "45");
  });

  it("shows Ubah only with project:manage and opens the prefilled form", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Ubah" }));
    expect(await screen.findByDisplayValue(project.name)).toBeInTheDocument();
  });

  it("links to the Discovery only for intake managers, and only when the project has one", async () => {
    getProjectAction.mockResolvedValue({ ...project, intake_id: "i9" });
    const { unmount } = renderPage(["project:view", "project.intake:manage"]);
    expect(await screen.findByRole("link", { name: /Lihat Discovery/ })).toHaveAttribute(
      "href",
      "/calon-project/i9"
    );
    unmount();

    // Tim (no intake permission) cannot open /calon-project, so no link.
    const tim = renderPage(["project:view", "project:manage"]);
    await screen.findByTestId("project-edit");
    expect(screen.queryByRole("link", { name: /Lihat Discovery/ })).toBeNull();
    tim.unmount();

    // A project that did not come from an intake has none.
    getProjectAction.mockResolvedValue({ ...project, intake_id: null });
    renderPage(["project:view", "project.intake:manage"]);
    await screen.findByText(project.code);
    expect(screen.queryByRole("link", { name: /Lihat Discovery/ })).toBeNull();
  });

  it("shows Buka staging (external, noreferrer) only when a staging URL is set", async () => {
    getProjectAction.mockResolvedValue({ ...project, staging_url: "https://staging.contoh.id" });
    const { unmount } = renderPage(["project:view"]);
    const link = await screen.findByRole("link", { name: /Buka staging/ });
    expect(link).toHaveAttribute("href", "https://staging.contoh.id");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer noopener");
    unmount();
    getProjectAction.mockResolvedValue({ ...project, staging_url: null });
    renderPage(["project:view"]);
    await screen.findByText(project.code);
    expect(screen.queryByRole("link", { name: /Buka staging/ })).toBeNull();
  });

  it("does not render a non-http staging URL as a link", async () => {
    getProjectAction.mockResolvedValue({ ...project, staging_url: "javascript:alert(1)" });
    renderPage(["project:view"]);
    await screen.findByText(project.code);
    expect(screen.queryByRole("link", { name: /Buka staging/ })).toBeNull();
  });

  it("badges a task created from a UAT finding", async () => {
    window.history.replaceState(null, "", "/?tab=milestone");
    getProjectAction.mockResolvedValue({
      ...project,
      milestones: project.milestones.map((m) =>
        m.id === "m2"
          ? { ...m, tasks: [task({ id: "t9", title: "Temuan UAT: Login", source: "uat" })] }
          : m
      ),
    });
    renderPage();
    expect(await screen.findByText("Temuan UAT")).toBeInTheDocument();
  });

  it("hides Ubah without project:manage", async () => {
    renderPage(["project:view"]);
    await screen.findByRole("heading", { name: project.name });
    expect(screen.queryByRole("button", { name: "Ubah" })).not.toBeInTheDocument();
  });

  it("switching tabs writes ?tab=milestone", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("tab", { name: "Milestone" }));
    expect(window.location.search).toContain("tab=milestone");
    expect(screen.getByRole("tab", { name: "Milestone" })).toHaveAttribute("aria-selected", "true");
  });

  it("falls back to Ringkasan for an unknown tab", async () => {
    window.history.replaceState(null, "", "/?tab=xyz");
    renderPage();
    const tab = await screen.findByRole("tab", { name: "Ringkasan" });
    expect(tab).toHaveAttribute("aria-selected", "true");
  });

  it("shows the PM with a contact button, and no PM row without one", async () => {
    getProjectAction.mockResolvedValue({
      ...project,
      pm_name: "Rina Novita",
      pm_email: "rina@contoh.id",
      pm_phone: "6281200000000",
    });
    const first = renderPage();
    expect(await screen.findByText("Project Manager Anda")).toBeInTheDocument();
    expect(screen.getByText("Rina Novita")).toBeInTheDocument();
    expect(screen.getByText("PRJ-1")).toBeInTheDocument();
    await userEvent.click(screen.getByTestId("contact-pm"));
    expect(await screen.findByRole("link", { name: /Chat lewat WhatsApp/ })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/6281200000000?text=")
    );
    expect(screen.getByRole("link", { name: /rina@contoh\.id/ })).toHaveAttribute(
      "href",
      expect.stringContaining("mailto:rina@contoh.id?subject=")
    );
    expect(screen.getByText("Biasanya membalas dalam 1 hari kerja")).toBeInTheDocument();
    first.unmount();
    getProjectAction.mockResolvedValue({ ...project, pm_name: "Rina Novita" });
    const second = renderPage();
    await screen.findByText("Project Manager Anda");
    // A PM without contact details gets no button.
    expect(screen.queryByTestId("contact-pm")).not.toBeInTheDocument();
    second.unmount();
    getProjectAction.mockResolvedValue({ ...project, pm_name: null });
    renderPage();
    expect(await screen.findByText("PRJ-1")).toBeInTheDocument();
    expect(screen.queryByText("Project Manager Anda")).not.toBeInTheDocument();
  });

  it("opens the PM contact as a bottom sheet on a phone", async () => {
    mobile = true;
    getProjectAction.mockResolvedValue({ ...project, pm_name: "Rina", pm_phone: "628111" });
    renderPage();
    await userEvent.click(await screen.findByTestId("contact-pm"));
    expect(await screen.findByText("Hubungi Project Manager")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Chat lewat WhatsApp/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Kirim email/ })).not.toBeInTheDocument();
  });

  it("badges the Aktivitas tab with the unseen count and shows the feed", async () => {
    const user = userEvent.setup();
    renderPage();
    const tab = await screen.findByRole("tab", { name: /Aktivitas/ });
    await waitFor(() => expect(tab).toHaveTextContent("6"));
    await user.click(tab);
    expect(await screen.findByText("Belum ada aktivitas")).toBeInTheDocument();
    expect(window.location.search).toContain("tab=aktivitas");
  });

  it("milestones render in position order with progress and the decision note", async () => {
    window.history.replaceState(null, "", "/?tab=milestone");
    renderPage();
    await screen.findByRole("heading", { name: project.name });
    const items = screen.getAllByTestId("milestone-item");
    expect(items.map((el) => el.getAttribute("data-milestone-id"))).toEqual(["m1", "m2", "m3"]);
    expect(items[1]).toHaveTextContent("40%");
    expect(items[0]).toHaveTextContent("Disetujui");
    expect(items[2]).toHaveTextContent("Belum mulai");
    // First non-approved (m2) is open by default.
    expect(screen.getByText("Perbaiki alur login")).toBeVisible();
    expect(screen.getByText("Internal")).toBeInTheDocument();
    expect(screen.queryByText("Rancang halaman")).not.toBeInTheDocument();
  });

  it("mobile title has no fixed-width classes", async () => {
    mobile = true;
    renderPage();
    const title = await screen.findByRole("heading", { name: project.name });
    expect(title.className).not.toMatch(/(^|\s)w-\d|\bw-\[|min-w-\[|max-w-\[/);
  });

  it("shows the not-found state on 404", async () => {
    getProjectAction.mockRejectedValue(new ApiError("not found", 404, 404));
    renderPage();
    expect(await screen.findByText("Project tidak ditemukan")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Kembali/ })).toHaveAttribute("href", "/projects");
  });

  it("shows a generic error on other failures", async () => {
    getProjectAction.mockRejectedValue(new ApiError("boom", 500, 500));
    renderPage();
    await waitFor(() => expect(screen.getByText("Gagal memuat project")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
  });
});

describe("mark seen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
    getProjectAction.mockResolvedValue(project);
    getHomeAction.mockResolvedValue({ projects: [] });
    markProjectSeenAction.mockResolvedValue(undefined);
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => vi.useRealTimers());

  it("marks the project seen 3 s after it loads", async () => {
    renderPage();
    await screen.findByRole("heading", { name: project.name });
    await act(() => vi.advanceTimersByTimeAsync(2900));
    expect(markProjectSeenAction).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(markProjectSeenAction).toHaveBeenCalledWith("p1");
  });

  it("does not mark it when left before 3 s", async () => {
    const view = renderPage();
    await screen.findByRole("heading", { name: project.name });
    await act(() => vi.advanceTimersByTimeAsync(2000));
    view.unmount();
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(markProjectSeenAction).not.toHaveBeenCalled();
  });
});

describe("MilestoneItem", () => {
  it("renders extra actions", () => {
    renderWithProviders(
      <MilestoneItem milestone={milestone() as never} actions={<span>aksi-x</span>} />
    );
    expect(screen.getByText("aksi-x")).toBeInTheDocument();
  });
});
