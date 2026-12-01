import { PermissionsProvider } from "@mono/auth/react";
import { readFormDraft } from "@mono/hooks/form-draft";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const getLatestUpdateAction = vi.fn();
const listNotesAction = vi.fn();
const createNoteAction = vi.fn();
const updateNoteAction = vi.fn();
const deleteNoteAction = vi.fn();
vi.mock("@/features/activity/actions/activity.actions", () => ({
  getLatestUpdateAction,
  listNotesAction,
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

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const note = (over: Record<string, unknown> = {}) => ({
  id: "n1",
  author_name: "Rina Novita",
  author_role: "Project Manager",
  body: "Login SSO sudah selesai.",
  created_at: hoursAgo(2),
  updated_at: hoursAgo(2),
  can_edit: false,
  ...over,
});
const update = () => ({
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
  notes: [],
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
    getLatestUpdateAction.mockResolvedValue(update());
    listNotesAction.mockResolvedValue({ items: [note()] });
  });

  it("shows the note, week range and chips", async () => {
    renderCard(["project:view"]);
    expect(await screen.findByText("Login SSO sudah selesai.")).toBeInTheDocument();
    expect(screen.getByText("Update minggu ini")).toBeInTheDocument();
    expect(screen.getByText("Rina Novita")).toBeInTheDocument();
    expect(screen.getByText(/Project Manager · 2 jam lalu/)).toBeInTheDocument();
    expect(screen.getByText("RN")).toBeInTheDocument();
    expect(screen.getByText("Ringkasan otomatis · 16–22 Nov")).toBeInTheDocument();
    expect(screen.getByText("4 task selesai")).toBeInTheDocument();
    expect(screen.getByText("1 file baru")).toBeInTheDocument();
    expect(screen.getByText("1 milestone diajukan")).toBeInTheDocument();
  });

  it("shows the summary with the range top-right when there are no recent notes", async () => {
    listNotesAction.mockResolvedValue({ items: [note({ created_at: hoursAgo(24 * 9) })] });
    renderCard(["project:view"]);
    expect(await screen.findByText(/Milestone “Desain UI” diajukan/)).toBeInTheDocument();
    expect(screen.getByText("16–22 Nov")).toBeInTheDocument();
    expect(screen.queryByText("Login SSO sudah selesai.")).not.toBeInTheDocument();
  });

  it("lists this week's notes newest first above the summary, even for older summaries", async () => {
    listNotesAction.mockResolvedValue({
      items: [
        note({ id: "a", body: "Lama", created_at: hoursAgo(50) }),
        note({ id: "b", body: "Baru", created_at: hoursAgo(1) }),
      ],
    });
    renderCard(["project:view"]);
    const baru = await screen.findByText("Baru");
    const lama = screen.getByText("Lama");
    const summary = screen.getByText(/Milestone “Desain UI” diajukan/);
    expect(baru.compareDocumentPosition(lama) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(lama.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows notes alone when there is no weekly update yet", async () => {
    getLatestUpdateAction.mockResolvedValue(null);
    renderCard(["project:view"]);
    expect(await screen.findByText("Login SSO sudah selesai.")).toBeInTheDocument();
    expect(screen.queryByText(/Ringkasan otomatis/)).not.toBeInTheDocument();
  });

  it("renders nothing without a weekly update or notes", async () => {
    getLatestUpdateAction.mockResolvedValue(null);
    listNotesAction.mockResolvedValue({ items: [] });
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
    await waitFor(() => expect(listNotesAction).toHaveBeenCalledTimes(2));
    expect(back).toHaveBeenCalled();
    expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain(
      "Halo klien"
    );
  });

  it("opens the editor prefilled for an editable note and saves the change", async () => {
    const user = userEvent.setup();
    listNotesAction.mockResolvedValue({ items: [note({ can_edit: true })] });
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

  it("keeps a typed draft when the modal is dismissed with the close button, and clears it on Batal", async () => {
    const user = userEvent.setup();
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    // Earlier mocked back() calls leave the modal hook's in-flight flag set.
    window.dispatchEvent(new PopStateEvent("popstate"));
    renderCard(["project:view", "project:manage"]);
    await user.click(await screen.findByRole("button", { name: "Tulis catatan" }));
    await user.type(await screen.findByLabelText("Catatan"), "Draf saya");
    await waitFor(() => expect(readFormDraft("note-form:p1:new")).not.toBeNull());
    await user.click(screen.getByRole("button", { name: /close|tutup/i }));
    await waitFor(() => expect(back).toHaveBeenCalled());
    expect(readFormDraft("note-form:p1:new")?.values).toEqual({ body: "Draf saya" });
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(readFormDraft("note-form:p1:new")).toBeNull();
  });

  it("deletes a note after confirmation", async () => {
    const user = userEvent.setup();
    listNotesAction.mockResolvedValue({ items: [note({ can_edit: true })] });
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
    listNotesAction.mockResolvedValue({ items: [note({ body: "x".repeat(1000) })] });
    renderCard(["project:view"]);
    expect(await screen.findByText("x".repeat(1000))).toHaveClass("break-words");
  });
});
