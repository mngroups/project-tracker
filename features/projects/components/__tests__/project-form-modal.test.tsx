import { readFormDraft } from "@mono/hooks/form-draft";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { pickDate } from "@/test-utils/date-picker";
import { renderWithProviders } from "@/test-utils/render";
import type { Project } from "../../schema";

const createProjectAction = vi.fn();
const updateProjectAction = vi.fn();
const listProjectTemplatesAction = vi.fn();
vi.mock("../../actions/projects.actions", () => ({
  createProjectAction,
  updateProjectAction,
  listProjectTemplatesAction,
}));

const TEMPLATES = [
  {
    id: "website",
    name: "Website",
    description: "Website profil",
    milestones: [
      { title: "Perencanaan", description: "", task_count: 3 },
      { title: "Desain", description: "", task_count: 2 },
    ],
  },
];
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

beforeAll(() => {
  // Radix Select calls these; jsdom lacks them.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { ProjectFormModal } = await import("../project-form-modal");

const project = {
  id: "p1",
  code: "PRJ-1",
  name: "Alpha",
  description: "Deskripsi",
  status: "on_hold",
  health: "at_risk",
  pm_name: null,
  start_date: "2026-01-01",
  target_date: null,
  progress: 0,
  is_overdue: false,
  milestone_count: 0,
  milestone_done_count: 0,
  awaiting_approval_count: 0,
  updated_at: "2026-01-02T00:00:00Z",
  completed_at: null,
  milestones: [],
} satisfies Project;

describe("ProjectFormModal (create)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/?modal=project-form");
    listProjectTemplatesAction.mockResolvedValue(TEMPLATES);
  });

  it("submits trimmed values, closes, toasts and clears the draft", async () => {
    createProjectAction.mockResolvedValue({ id: "1" });
    renderWithProviders(<ProjectFormModal mode="create" />);

    const save = await screen.findByRole("button", { name: "Simpan" });
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Kode"), "  PRJ-9 ");
    await userEvent.type(screen.getByLabelText("Nama"), " Beta  ");
    await userEvent.type(screen.getByLabelText("Project Manager"), " Rina ");
    await waitFor(() => expect(save).toBeEnabled());
    await waitFor(() => expect(readFormDraft("project-form:create")).not.toBeNull());

    fireEvent.click(save);
    await waitFor(() =>
      expect(createProjectAction).toHaveBeenCalledWith({
        code: "PRJ-9",
        name: "Beta",
        description: "",
        status: "planning",
        health: "on_track",
        start_date: "",
        target_date: "",
        pm_name: "Rina",
        pm_email: "",
        pm_phone: "",
        staging_url: "",
        staging_version: "",
        template_id: "none",
      })
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Project berhasil dibuat"));
    await waitFor(() => expect(window.location.search).not.toContain("modal=project-form"));
    expect(readFormDraft("project-form:create")).toBeNull();
  });

  it("creates from a template and previews its milestones", async () => {
    createProjectAction.mockResolvedValue({ id: "1" });
    renderWithProviders(<ProjectFormModal mode="create" />);
    expect(
      await screen.findByText("Pilih template agar milestone dan task terisi otomatis.")
    ).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("project-template"));
    await userEvent.click(await screen.findByRole("option", { name: "Website" }));
    const preview = await screen.findByTestId("template-preview");
    expect(preview).toHaveTextContent("2 milestone · 5 task akan dibuat");
    expect(preview).toHaveTextContent("1. Perencanaan");
    expect(preview).toHaveTextContent("2. Desain");

    await userEvent.type(screen.getByLabelText("Kode"), "WEB-1");
    await userEvent.type(screen.getByLabelText("Nama"), "Web");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(createProjectAction).toHaveBeenCalledWith(
        expect.objectContaining({ code: "WEB-1", template_id: "website" })
      )
    );
  });

  it("shows a 409 message as a toast as-is and stays open", async () => {
    createProjectAction.mockRejectedValue(new Error("Kode project sudah dipakai"));
    renderWithProviders(<ProjectFormModal mode="create" />);
    await userEvent.type(await screen.findByLabelText("Kode"), "DUP");
    await userEvent.type(screen.getByLabelText("Nama"), "Dup");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Kode project sudah dipakai"));
    expect(window.location.search).toContain("modal=project-form");
  });

  it("validates the PM email and WhatsApp number", async () => {
    renderWithProviders(<ProjectFormModal mode="create" />);
    await userEvent.type(await screen.findByLabelText("Email PM"), "bukan-email");
    await userEvent.type(screen.getByLabelText("WhatsApp PM"), "abc");
    expect(await screen.findByText("Email tidak valid")).toBeVisible();
    expect(screen.getByText("Nomor WhatsApp tidak valid")).toBeVisible();
  });

  it("blocks a target date before the start date", async () => {
    renderWithProviders(<ProjectFormModal mode="create" />);
    await userEvent.type(await screen.findByLabelText("Kode"), "A");
    await userEvent.type(screen.getByLabelText("Nama"), "B");
    const user = userEvent.setup();
    await pickDate(user, "project-start-date", 15);
    await pickDate(user, "project-target-date", 10);
    expect(await screen.findByText("Tanggal target harus setelah tanggal mulai")).toBeVisible();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("closes on Batal and clears the draft", async () => {
    renderWithProviders(<ProjectFormModal mode="create" />);
    await userEvent.type(await screen.findByLabelText("Kode"), "A");
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    await waitFor(() => expect(window.location.search).not.toContain("modal=project-form"));
    expect(readFormDraft("project-form:create")).toBeNull();
  });

  it.each(["Batal", "Tutup"])("%s goes back in history only once", async (name) => {
    window.history.pushState({ __monexaModal: true }, "", "/?modal=project-form");
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    renderWithProviders(<ProjectFormModal mode="create" />);
    fireEvent.click(await screen.findByRole("button", { name }));
    expect(back).toHaveBeenCalledTimes(1);
    back.mockRestore();
  });
});

describe("ProjectFormModal (edit)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/?modal=project-form&target=p1");
  });

  it("has no template choice", async () => {
    renderWithProviders(<ProjectFormModal mode="edit" project={project} />);
    await screen.findByRole("button", { name: "Simpan" });
    expect(screen.queryByTestId("project-template")).toBeNull();
    expect(listProjectTemplatesAction).not.toHaveBeenCalled();
  });

  it("prefills from the project and updates it", async () => {
    updateProjectAction.mockResolvedValue(project);
    renderWithProviders(<ProjectFormModal mode="edit" project={project} />);
    expect(await screen.findByText("Ubah Project")).toBeInTheDocument();
    expect(screen.getByLabelText("Kode")).toHaveValue("PRJ-1");
    expect(screen.getByTestId("project-start-date")).toHaveTextContent("01 Jan 2026");
    expect(screen.getByTestId("project-target-date")).toHaveTextContent("Pilih tanggal");

    await userEvent.type(screen.getByLabelText("Nama"), " 2");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(updateProjectAction).toHaveBeenCalledWith("p1", {
        code: "PRJ-1",
        name: "Alpha 2",
        description: "Deskripsi",
        status: "on_hold",
        health: "at_risk",
        start_date: "2026-01-01",
        target_date: "",
        pm_name: "",
        pm_email: "",
        pm_phone: "",
        staging_url: "",
        staging_version: "",
      })
    );
  });

  it("keeps in-progress edits when the project is refetched", async () => {
    const view = renderWithProviders(<ProjectFormModal mode="edit" project={project} />);
    const name = await screen.findByLabelText("Nama");
    await userEvent.type(name, " baru");
    view.rerender(<ProjectFormModal mode="edit" project={{ ...project, name: "Server" }} />);
    expect(screen.getByLabelText("Nama")).toHaveValue("Alpha baru");
  });
});
