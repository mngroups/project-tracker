import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { pickDate } from "@/test-utils/date-picker";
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

const { UatFormModal } = await import("../uat-form-modal");

const task = (id: string, title: string, position: number, is_internal = false) => ({
  id,
  milestone_id: "m1",
  title,
  status: "todo",
  assignee_name: null,
  due_date: null,
  position,
  is_internal,
});
const project = {
  id: "p1",
  staging_url: "https://staging.contoh.id",
  staging_version: "v0.4.0",
  milestones: [
    {
      id: "m1",
      title: "Sprint 2",
      tasks: [
        task("t2", "Halaman profil", 2),
        task("t1", "Login", 1),
        task("t3", "Catatan dev", 3, true),
      ],
    },
  ],
} as never;

const emptyView = {
  session: null,
  earlier_rounds: [],
  effective_staging_url: null,
  effective_build_version: null,
};
const openSession = {
  id: "s1",
  milestone_id: "m1",
  round: 1,
  status: "scheduled",
  starts_at: "2026-12-05T07:00:00.000Z",
  ends_at: "2026-12-05T08:00:00.000Z",
  duration_minutes: 90,
  meeting_url: "https://meet.example/abc",
  staging_url: null,
  build_version: null,
  review_until: null,
  notes: "Catatan lama",
  scenarios: [
    {
      id: "c1",
      task_id: "t1",
      title: "Login",
      steps: "",
      position: 1,
      result: "passed",
      client_note: null,
      tested_by_name: null,
      tested_at: null,
      followup_task_id: null,
    },
  ],
};

function renderModal(target = "m1") {
  window.history.replaceState(null, "", `/?modal=uat-form&target=${target}`);
  return renderWithProviders(
    <PermissionsProvider permissions={["project:manage"]}>
      <UatFormModal project={project} />
    </PermissionsProvider>
  );
}

describe("UatFormModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uatActions.getUatAction.mockResolvedValue(emptyView);
    uatActions.createUatAction.mockResolvedValue({});
    uatActions.updateUatAction.mockResolvedValue({});
  });

  it("prefills staging from the project and scenarios from the non-internal tasks", async () => {
    renderModal();
    const modal = await screen.findByTestId("uat-form-modal");
    expect(await within(modal).findByLabelText("Skenario 1")).toHaveValue("Login");
    expect(within(modal).getByLabelText("Skenario 2")).toHaveValue("Halaman profil");
    expect(within(modal).queryByLabelText("Skenario 3")).not.toBeInTheDocument();
    expect(within(modal).getByLabelText("URL staging")).toHaveValue("https://staging.contoh.id");
    expect(within(modal).getByLabelText("Versi")).toHaveValue("v0.4.0");
    expect(screen.getByRole("button", { name: "Jadwalkan UAT" })).toBeDisabled();
  });

  it("schedules a session with local time sent as an ISO instant", async () => {
    const user = userEvent.setup();
    renderModal();
    const modal = await screen.findByTestId("uat-form-modal");
    await within(modal).findByLabelText("Skenario 1");
    await pickDate(user, "uat-date", 15);
    await user.type(within(modal).getByLabelText("Link meeting"), "https://meet.example/abc");
    await user.click(within(modal).getByRole("button", { name: "Tambah skenario" }));
    await user.type(within(modal).getByLabelText("Skenario 3"), "Ekspor laporan");
    await user.click(within(modal).getByRole("button", { name: "Hapus skenario 2" }));
    const confirm = screen.getByRole("button", { name: "Jadwalkan UAT" });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await waitFor(() => expect(uatActions.createUatAction).toHaveBeenCalled());
    const [projectId, milestoneId, input] = uatActions.createUatAction.mock.calls[0];
    expect([projectId, milestoneId]).toEqual(["p1", "m1"]);
    expect(input.starts_at).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
    expect(new Date(input.starts_at).getHours()).toBe(10);
    expect(input).toMatchObject({
      duration_minutes: 60,
      meeting_url: "https://meet.example/abc",
      staging_url: "https://staging.contoh.id",
      build_version: "v0.4.0",
      scenarios: [{ task_id: "t1", title: "Login" }, { title: "Ekspor laporan" }],
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("edits the open session and keeps scenario ids", async () => {
    uatActions.getUatAction.mockResolvedValue({
      ...emptyView,
      session: openSession,
      effective_staging_url: "https://staging.contoh.id",
      effective_build_version: "v0.4.0",
    });
    const user = userEvent.setup();
    renderModal();
    const modal = await screen.findByTestId("uat-form-modal");
    expect(await within(modal).findByLabelText("Skenario 1")).toHaveValue("Login");
    expect(screen.getByText("Ubah sesi UAT")).toBeInTheDocument();
    expect(within(modal).getByLabelText("Catatan")).toHaveValue("Catatan lama");
    expect(within(modal).getByLabelText("Link meeting")).toHaveValue("https://meet.example/abc");
    await user.type(within(modal).getByLabelText("Catatan"), " baru");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(uatActions.updateUatAction).toHaveBeenCalled());
    const [, sessionId, input] = uatActions.updateUatAction.mock.calls[0];
    expect(sessionId).toBe("s1");
    expect(input.duration_minutes).toBe(90);
    expect(input.scenarios).toEqual([{ id: "c1", task_id: "t1", title: "Login" }]);
    expect(input.notes).toBe("Catatan lama baru");
  });

  it("stays closed without the modal param", () => {
    window.history.replaceState(null, "", "/");
    renderWithProviders(
      <PermissionsProvider permissions={["project:manage"]}>
        <UatFormModal project={project} />
      </PermissionsProvider>
    );
    expect(screen.queryByTestId("uat-form-modal")).not.toBeInTheDocument();
  });
});
