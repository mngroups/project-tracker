import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const getLatestUpdateAction = vi.fn();
const createNoteAction = vi.fn();
const updateNoteAction = vi.fn();
const deleteNoteAction = vi.fn();
vi.mock("@/features/activity/actions/activity.actions", () => ({
  getLatestUpdateAction,
  createNoteAction,
  updateNoteAction,
  deleteNoteAction,
}));
vi.mock("@/features/home/actions/home.actions", () => ({ getHomeAction: vi.fn() }));
vi.mock("@/features/notifications/hooks/use-notifications", () => ({
  NOTIFICATIONS_KEY: ["notifications"],
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { LatestUpdateCard } = await import("../latest-update-card");
const { NoteFormModal } = await import("../note-form-modal");

const note = (over: Record<string, unknown> = {}) => ({
  id: "n1",
  author_name: "Rina Novita",
  author_role: "Project Manager",
  body: "Login SSO sudah selesai.",
  created_at: "2026-11-22T01:00:00Z",
  updated_at: "2026-11-22T01:00:00Z",
  can_edit: false,
  ...over,
});
const update = (notes: unknown[]) => ({
  week_start: "2026-11-16",
  summary: {
    tasks_done: 4,
    files_added: 1,
    milestones: [{ title: "Desain UI", type: "milestone_submitted" }],
    progress: 68,
    progress_delta: 12,
    forecast: null,
    empty: false,
  },
  notes,
});

function renderCard(perms: string[]) {
  return renderWithProviders(
    <PermissionsProvider permissions={perms}>
      <LatestUpdateCard projectId="p1" />
      <NoteFormModal projectId="p1" />
    </PermissionsProvider>
  );
}

describe("notes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
    window.sessionStorage.clear();
    getLatestUpdateAction.mockResolvedValue(update([note()]));
  });

  it("shows the note, week range and chips", async () => {
    renderCard(["project:view"]);
    expect(await screen.findByText("Login SSO sudah selesai.")).toBeInTheDocument();
    expect(screen.getByText("Update minggu ini")).toBeInTheDocument();
    expect(screen.getByText("16–22 Nov")).toBeInTheDocument();
    expect(screen.getByText("4 task selesai")).toBeInTheDocument();
    expect(screen.getByText("1 file baru")).toBeInTheDocument();
    expect(screen.getByText("1 milestone diajukan")).toBeInTheDocument();
  });

  it("falls back to the automatic summary without notes", async () => {
    getLatestUpdateAction.mockResolvedValue(update([]));
    renderCard(["project:view"]);
    expect(await screen.findByText(/Milestone “Desain UI” diajukan/)).toBeInTheDocument();
  });

  it("renders nothing for a project without a weekly update", async () => {
    getLatestUpdateAction.mockResolvedValue(null);
    renderCard(["project:view"]);
    await waitFor(() => expect(getLatestUpdateAction).toHaveBeenCalled());
    expect(screen.queryByText("Update minggu ini")).not.toBeInTheDocument();
  });

  it("hides Tulis catatan from a client", async () => {
    renderCard(["project:view"]);
    await screen.findByText("Update minggu ini");
    expect(screen.queryByRole("button", { name: "Tulis catatan" })).not.toBeInTheDocument();
  });

  it("lets a PM write a note, clears the draft and refreshes the list", async () => {
    const user = userEvent.setup();
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    createNoteAction.mockResolvedValue(note());
    renderCard(["project:view", "project:manage"]);
    await user.click(await screen.findByRole("button", { name: "Tulis catatan" }));
    await user.type(await screen.findByLabelText("Catatan"), "Halo klien");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(createNoteAction).toHaveBeenCalledWith("p1", { body: "Halo klien" })
    );
    await waitFor(() => expect(getLatestUpdateAction).toHaveBeenCalledTimes(2));
    expect(back).toHaveBeenCalled();
    expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain(
      "Halo klien"
    );
  });

  it("opens the editor prefilled for an editable note and saves the change", async () => {
    const user = userEvent.setup();
    getLatestUpdateAction.mockResolvedValue(update([note({ can_edit: true })]));
    updateNoteAction.mockResolvedValue(note());
    renderCard(["project:view", "project:manage"]);
    await user.click(await screen.findByRole("button", { name: "Kelola catatan" }));
    await user.click(await screen.findByRole("menuitem", { name: "Ubah" }));
    const field = await screen.findByLabelText("Catatan");
    expect(field).toHaveValue("Login SSO sudah selesai.");
    await user.type(field, " Lagi");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(updateNoteAction).toHaveBeenCalledWith("p1", "n1", {
        body: "Login SSO sudah selesai. Lagi",
      })
    );
  });

  it("deletes a note after confirmation", async () => {
    const user = userEvent.setup();
    getLatestUpdateAction.mockResolvedValue(update([note({ can_edit: true })]));
    deleteNoteAction.mockResolvedValue(undefined);
    renderCard(["project:view", "project:manage"]);
    await user.click(await screen.findByRole("button", { name: "Kelola catatan" }));
    await user.click(await screen.findByRole("menuitem", { name: "Hapus" }));
    await user.click(await screen.findByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(deleteNoteAction).toHaveBeenCalledWith("p1", "n1"));
  });

  it("does not offer a menu on notes the viewer cannot edit", async () => {
    renderCard(["project:view", "project:manage"]);
    await screen.findByText("Login SSO sudah selesai.");
    expect(screen.queryByRole("button", { name: "Kelola catatan" })).not.toBeInTheDocument();
  });

  it("wraps a 1000-char note", async () => {
    getLatestUpdateAction.mockResolvedValue(update([note({ body: "x".repeat(1000) })]));
    renderCard(["project:view"]);
    expect(await screen.findByText("x".repeat(1000))).toHaveClass("break-words");
  });
});
