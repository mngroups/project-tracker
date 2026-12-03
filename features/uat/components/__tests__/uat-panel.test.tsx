import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const uatActions = {
  getUatAction: vi.fn(),
  createUatAction: vi.fn(),
  updateUatAction: vi.fn(),
  setScenarioResultAction: vi.fn(),
  getUatCalendarAction: vi.fn(),
};
vi.mock("../../actions/uat.actions", () => uatActions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { UatPanel, hasUatStage } = await import("../uat-panel");

const scenario = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  task_id: null,
  title: `Skenario ${id}`,
  steps: "",
  position: 1,
  result: "untested",
  client_note: null,
  tested_by_name: null,
  tested_at: null,
  followup_task_id: null,
  ...over,
});
const view = (over: Record<string, unknown> = {}, scenarios = [scenario("a"), scenario("b")]) => ({
  session: {
    id: "s1",
    milestone_id: "m1",
    round: 2,
    status: "scheduled",
    starts_at: "2026-12-05T07:00:00.000Z",
    ends_at: "2026-12-05T08:00:00.000Z",
    duration_minutes: 60,
    meeting_url: "https://meet.example/abc",
    staging_url: null,
    build_version: null,
    review_until: null,
    notes: "",
    scenarios,
    ...over,
  },
  earlier_rounds: [
    {
      id: "s0",
      round: 1,
      status: "failed",
      starts_at: "2026-11-20T07:00:00Z",
      scenario_count: 3,
      passed_count: 2,
      failed_count: 1,
    },
  ],
  effective_staging_url: "https://staging.example",
  effective_build_version: "v0.4.0",
});

const CLIENT = ["project:view", "project.milestone:approve"];
function renderPanel(permissions = CLIENT) {
  return renderWithProviders(
    <PermissionsProvider permissions={permissions}>
      <UatPanel projectId="p1" milestoneId="m1" milestoneTitle="Sprint 2" />
    </PermissionsProvider>
  );
}

describe("UatPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uatActions.getUatAction.mockResolvedValue(view());
    uatActions.setScenarioResultAction.mockResolvedValue({});
  });

  it("knows which milestone statuses have a UAT stage", () => {
    expect(hasUatStage("awaiting_approval")).toBe(true);
    expect(hasUatStage("in_progress")).toBe(false);
  });

  it("renders nothing without a session and a skeleton while loading", async () => {
    uatActions.getUatAction.mockResolvedValue({ ...view(), session: null });
    renderPanel();
    expect(screen.getByTestId("uat-skeleton")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId("uat-skeleton")).not.toBeInTheDocument());
    expect(screen.queryByTestId("uat-panel")).not.toBeInTheDocument();
  });

  it("shows the schedule, links, progress and earlier rounds", async () => {
    renderPanel();
    expect(await screen.findByText("UAT ronde 2")).toBeInTheDocument();
    expect(screen.getByTestId("uat-when")).toHaveTextContent("60 menit");
    expect(screen.getByText("Versi v0.4.0")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Gabung meeting/ })).toHaveAttribute(
      "href",
      "https://meet.example/abc"
    );
    const staging = screen.getByRole("link", { name: /Buka staging/ });
    expect(staging).toHaveAttribute("href", "https://staging.example");
    expect(staging).toHaveAttribute("rel", "noreferrer noopener");
    expect(screen.getByTestId("uat-progress")).toHaveTextContent("0/2 diuji");
    expect(screen.getByText(/Ronde 1 · Ada temuan · 2 lulus, 1 gagal dari 3/)).toBeInTheDocument();
  });

  it("never renders a non-http(s) meeting or staging link, and formats the self-test date", async () => {
    uatActions.getUatAction.mockResolvedValue({
      ...view({ meeting_url: "javascript:alert(1)", review_until: "2026-12-04" }),
      effective_staging_url: "javascript:alert(2)",
    });
    renderPanel();
    expect(await screen.findByText("Uji mandiri sampai 4 Des 2026")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Gabung meeting/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Buka staging/ })).not.toBeInTheDocument();
  });

  it("offers a Google Calendar link and downloads the .ics", async () => {
    uatActions.getUatCalendarAction.mockResolvedValue({
      filename: "uat.ics",
      content: "BEGIN:VCALENDAR",
    });
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByRole("button", { name: /Tambah ke kalender/ }));
    const gcal = await screen.findByRole("menuitem", { name: "Google Calendar" });
    expect(gcal).toHaveAttribute("href", expect.stringContaining("calendar.google.com"));
    await user.click(screen.getByRole("menuitem", { name: "Unduh file .ics" }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(uatActions.getUatCalendarAction).toHaveBeenCalledWith("p1", "s1");
    click.mockRestore();
  });

  it("toasts when the .ics download fails", async () => {
    uatActions.getUatCalendarAction.mockRejectedValue(new Error("gagal unduh"));
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByRole("button", { name: /Tambah ke kalender/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Unduh file .ics" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("gagal unduh"));
  });

  it("records Lulus right away", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByRole("button", { name: "Lulus: Skenario a" }));
    await waitFor(() =>
      expect(uatActions.setScenarioResultAction).toHaveBeenCalledWith("p1", "s1", "a", {
        result: "passed",
        note: undefined,
      })
    );
  });

  it("requires a note for Gagal, then sends it", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByRole("button", { name: "Gagal: Skenario a" }));
    await user.click(screen.getByRole("button", { name: "Simpan hasil" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Catatan wajib diisi");
    expect(uatActions.setScenarioResultAction).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Catatan kegagalan: Skenario a"), "Tombol error");
    await user.click(screen.getByRole("button", { name: "Simpan hasil" }));
    await waitFor(() =>
      expect(uatActions.setScenarioResultAction).toHaveBeenCalledWith("p1", "s1", "a", {
        result: "failed",
        note: "Tombol error",
      })
    );
    await waitFor(() =>
      expect(screen.queryByLabelText("Catatan kegagalan: Skenario a")).not.toBeInTheDocument()
    );
  });

  it("cancelling the failure note closes it", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByRole("button", { name: "Gagal: Skenario a" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByLabelText("Catatan kegagalan: Skenario a")).not.toBeInTheDocument();
  });

  it("shows results and notes, with progress, read-only for a viewer without approve", async () => {
    uatActions.getUatAction.mockResolvedValue(
      view({ status: "in_review" }, [
        scenario("a", { result: "passed", tested_by_name: "Budi" }),
        scenario("b", { result: "failed", client_note: "Tombol error" }),
      ])
    );
    renderPanel(["project:view"]);
    expect(await screen.findByText("Tombol error")).toBeInTheDocument();
    expect(screen.getByText("Diuji oleh Budi")).toBeInTheDocument();
    expect(screen.getByTestId("uat-progress")).toHaveTextContent("2/2 diuji");
    expect(screen.queryByRole("button", { name: /^Lulus/ })).not.toBeInTheDocument();
  });

  it("hides the buttons and links once the session is closed", async () => {
    uatActions.getUatAction.mockResolvedValue(view({ status: "passed" }));
    renderPanel();
    await screen.findByText("UAT ronde 2");
    expect(screen.queryByRole("button", { name: /^Lulus/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Gabung meeting/ })).not.toBeInTheDocument();
  });

  it("toasts the BE message and refetches when the session closed meanwhile (409)", async () => {
    uatActions.setScenarioResultAction.mockRejectedValue(new Error("Sesi UAT sudah ditutup"));
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByRole("button", { name: "Lulus: Skenario a" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Sesi UAT sudah ditutup"));
    await waitFor(() => expect(uatActions.getUatAction.mock.calls.length).toBeGreaterThan(1));
  });

  it("shows an empty note for a session with no scenarios", async () => {
    uatActions.getUatAction.mockResolvedValue(view({}, []));
    renderPanel();
    const panel = await screen.findByTestId("uat-panel");
    expect(within(panel).getByText("Belum ada skenario uji.")).toBeInTheDocument();
  });
});
