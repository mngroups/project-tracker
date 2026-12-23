import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ViewerProvider } from "@/features/auth/components/viewer-provider";
import { pickDate } from "@/test-utils/date-picker";
import { renderWithProviders } from "@/test-utils/render";

const getLeadAction = vi.fn();
const updateLeadAction = vi.fn();
const takeOverLeadAction = vi.fn();
const addLeadNoteAction = vi.fn();
const inviteLeadAction = vi.fn();
vi.mock("../../actions/leads.actions", () => ({
  getLeadAction,
  updateLeadAction,
  takeOverLeadAction,
  addLeadNoteAction,
  inviteLeadAction,
  listLeadsAction: vi.fn(),
  createLeadAction: vi.fn(),
}));
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));
const createProjectAction = vi.fn();
const listProjectTemplatesAction = vi.fn();
vi.mock("@/features/projects/actions/projects.actions", () => ({
  createProjectAction,
  listProjectTemplatesAction,
  updateProjectAction: vi.fn(),
}));

beforeAll(() => {
  // Radix Select calls these; jsdom lacks them.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { LeadDetailPage } = await import("../lead-detail-page");

const lead = (over = {}) => ({
  id: "l1",
  name: "Budi",
  business_name: "Toko Budi",
  whatsapp: "0812-3456-789",
  email: "budi@toko.id",
  source: "instagram",
  platform: "omza",
  stage: "contacted",
  owner_name: "Sari",
  owner_id: "u-other",
  next_follow_up_on: "2026-12-30",
  due: false,
  updated_at: "2026-12-01T00:00:00Z",
  services: ["website"],
  lost_reason: null,
  project_id: null,
  project_code: null,
  notes: "",
  created_at: "2026-12-01T00:00:00Z",
  activities: [
    {
      id: "a1",
      kind: "note",
      body: "Sudah ditelepon",
      created_by: "u1",
      created_by_name: "Sari",
      created_at: "2026-12-01T00:00:00Z",
      stage: "contacted",
    },
    {
      id: "a3",
      kind: "note",
      body: "Minta brosur",
      created_by: "u1",
      created_by_name: "Sari",
      created_at: "2026-11-30T00:00:00Z",
      stage: "new",
    },
    {
      id: "a2",
      kind: "system",
      body: "Formulir diisi",
      created_by: "system",
      created_by_name: "Sistem",
      created_at: "2026-12-01T00:00:00Z",
      stage: null,
    },
  ],
  intakes: [
    {
      id: "i1",
      status: "submitted",
      form_version: "discovery-v1",
      submitted_at: "2026-12-02T03:00:00Z",
      meeting_start: "2026-12-05T03:00:00Z",
      booking_status: "booked",
    },
  ],
  ...over,
});

const render = (viewer = "u-me") =>
  renderWithProviders(
    <ViewerProvider userId={viewer}>
      <LeadDetailPage id="l1" />
    </ViewerProvider>
  );

describe("LeadDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getLeadAction.mockResolvedValue(lead());
    listProjectTemplatesAction.mockResolvedValue([
      { id: "omza-mulai", name: "Omza Mulai", description: "", milestones: [] },
    ]);
  });

  it("shows header, contact card with wa.me link, and linked intakes", async () => {
    render();
    expect(await screen.findByRole("heading", { name: "Budi" })).toBeInTheDocument();
    expect(screen.getAllByText("Toko Budi").length).toBeGreaterThan(0);
    expect(screen.getByText("30 Des 2026")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /0812-3456-789/ })).toHaveAttribute(
      "href",
      "https://wa.me/628123456789"
    );
    expect(screen.getByText("budi@toko.id")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Formulir discovery-v1/ });
    expect(link).toHaveAttribute("href", "/calon-project/i1");
    expect(screen.getByText("Terjadwal di Google Calendar")).toBeInTheDocument();
  });

  it("labels a booking-v1 intake as Booking discovery", async () => {
    getLeadAction.mockResolvedValue(
      lead({ intakes: [{ ...lead().intakes[0], form_version: "booking-v1" }] })
    );
    render();
    const link = await screen.findByRole("link", { name: "Booking discovery" });
    expect(link).toHaveAttribute("href", "/calon-project/i1");
    expect(screen.queryByText(/Formulir booking-v1/)).toBeNull();
  });

  it("links the project when won", async () => {
    getLeadAction.mockResolvedValue(
      lead({ stage: "won", project_id: "p1", project_code: "PRJ-1" })
    );
    render();
    expect(await screen.findByRole("link", { name: /PRJ-1/ })).toHaveAttribute(
      "href",
      "/projects/p1"
    );
  });

  it("asks for a reason when the stage becomes Batal", async () => {
    const user = userEvent.setup();
    updateLeadAction.mockResolvedValue({ ok: true, data: lead({ stage: "lost" }) });
    render();
    await screen.findByRole("heading", { name: "Budi" });
    await user.click(screen.getByRole("combobox", { name: "Tahap" }));
    await user.click(await screen.findByRole("option", { name: "Batal" }));

    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Simpan" });
    expect(confirm).toBeDisabled();
    expect(updateLeadAction).not.toHaveBeenCalled();
    await user.type(within(dialog).getByLabelText(/Alasan/), "Tidak jadi");
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await waitFor(() =>
      expect(updateLeadAction).toHaveBeenCalledWith("l1", {
        stage: "lost",
        lost_reason: "Tidak jadi",
      })
    );
  });

  it("changes a normal stage directly", async () => {
    const user = userEvent.setup();
    updateLeadAction.mockResolvedValue({ ok: true, data: lead() });
    render();
    await screen.findByRole("heading", { name: "Budi" });
    await user.click(screen.getByRole("combobox", { name: "Tahap" }));
    await user.click(await screen.findByRole("option", { name: "Penawaran" }));
    await waitFor(() => expect(updateLeadAction).toHaveBeenCalledWith("l1", { stage: "proposal" }));
  });

  it("takes over when the viewer is not the owner, and hides it for the owner", async () => {
    const user = userEvent.setup();
    takeOverLeadAction.mockResolvedValue({ ok: true, data: lead() });
    const first = render("u-me");
    await user.click(await screen.findByRole("button", { name: "Ambil alih" }));
    await waitFor(() => expect(takeOverLeadAction).toHaveBeenCalledWith("l1"));
    first.unmount();

    render("u-other");
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.queryByRole("button", { name: "Ambil alih" })).toBeNull();
  });

  it("hides take-over when the viewer is unknown", async () => {
    renderWithProviders(
      <ViewerProvider userId={null}>
        <LeadDetailPage id="l1" />
      </ViewerProvider>
    );
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.queryByRole("button", { name: "Ambil alih" })).toBeNull();
  });

  it("adds a note with a follow-up date", async () => {
    const user = userEvent.setup();
    addLeadNoteAction.mockResolvedValue({ ok: true, data: lead() });
    render();
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.getByText("Sudah ditelepon")).toBeInTheDocument();

    const add = screen.getByRole("button", { name: "Tambah catatan" });
    expect(add).toBeDisabled();
    await user.type(screen.getByLabelText("Tulis catatan"), "Kirim penawaran");
    await pickDate(user, "note-follow-up", 15);
    await user.click(add);
    await waitFor(() =>
      expect(addLeadNoteAction).toHaveBeenCalledWith("l1", {
        body: "Kirim penawaran",
        next_follow_up_on: expect.stringMatching(/^\d{4}-\d{2}-15$/),
      })
    );
  });

  it("sends a discovery link and shows the URL", async () => {
    const user = userEvent.setup();
    getLeadAction.mockResolvedValue(lead({ platform: null }));
    inviteLeadAction.mockResolvedValue({
      ok: true,
      data: { url: "https://app.test/ajukan/tok123", token: "tok123" },
    });
    render();
    await user.click(await screen.findByRole("button", { name: "Kirim link discovery" }));
    expect(await screen.findByText("https://app.test/ajukan/tok123")).toBeInTheDocument();
    await waitFor(() => expect(getLeadAction).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("link", { name: "Kirim via WhatsApp" })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/628123456789")
    );
  });

  it("edits the contact fields in a modal", async () => {
    const user = userEvent.setup();
    updateLeadAction.mockResolvedValue({ ok: true, data: lead() });
    render();
    await user.click(await screen.findByRole("button", { name: "Ubah kontak" }));
    const dialog = await screen.findByRole("dialog");
    const email = within(dialog).getByLabelText("Email");
    await user.clear(email);
    await user.type(email, "baru@toko.id");
    await user.click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(updateLeadAction).toHaveBeenCalledWith(
        "l1",
        expect.objectContaining({ email: "baru@toko.id", name: "Budi" })
      )
    );
  });

  it("filters notes by stage tab, defaulting to the active one", async () => {
    const user = userEvent.setup();
    render();
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.getByRole("tab", { name: /^Dihubungi/ })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByText("Sudah ditelepon")).toBeInTheDocument();
    expect(screen.queryByText("Minta brosur")).toBeNull();
    expect(screen.queryByText("Formulir diisi")).toBeNull();
    expect(screen.getByLabelText("Tulis catatan")).toBeInTheDocument();
    // Stages with no history and not active get no tab.
    expect(screen.queryByRole("tab", { name: /^Penawaran/ })).toBeNull();

    await user.click(screen.getByRole("tab", { name: /^Baru/ }));
    expect(screen.getByText("Minta brosur")).toBeInTheDocument();
    expect(screen.queryByText("Sudah ditelepon")).toBeNull();
    // A past stage is read-only: new notes go to the active stage.
    expect(screen.queryByLabelText("Tulis catatan")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Ke tahap Dihubungi" }));
    expect(screen.getByRole("tab", { name: /^Dihubungi/ })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    await user.click(screen.getByRole("tab", { name: /^Semua/ }));
    expect(screen.getByText("Minta brosur")).toBeInTheDocument();
    expect(screen.getByText("Formulir diisi")).toBeInTheDocument();
    const item = screen.getByText("Minta brosur").closest("li") as HTMLElement;
    expect(within(item).getByText("Baru")).toBeInTheDocument();
  });

  it("follows the active stage when it changes", async () => {
    const user = userEvent.setup();
    updateLeadAction.mockResolvedValue({ ok: true, data: lead({ stage: "proposal" }) });
    render();
    await screen.findByRole("heading", { name: "Budi" });
    await user.click(screen.getByRole("combobox", { name: "Tahap" }));
    await user.click(await screen.findByRole("option", { name: "Penawaran" }));
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: /^Penawaran/ })).toHaveAttribute(
        "aria-selected",
        "true"
      )
    );
  });

  it("shows a hint when there is no general note yet", async () => {
    render();
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.getByText(/Info tetap tentang calon client ini/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tambah catatan umum" })).toBeInTheDocument();
  });

  it("edits the general note and saves only when changed", async () => {
    const user = userEvent.setup();
    getLeadAction.mockResolvedValue(lead({ notes: "Awal" }));
    updateLeadAction.mockResolvedValue({ ok: true, data: lead({ notes: "Awal lagi" }) });
    render();
    expect(await screen.findByText("Awal")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ubah catatan umum" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByLabelText("Catatan umum")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Ubah catatan umum" }));
    const box = screen.getByLabelText("Catatan umum");
    expect(box).toHaveValue("Awal");
    const save = screen.getByRole("button", { name: "Simpan catatan" });
    expect(save).toBeDisabled();
    await user.type(box, " lagi");
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() =>
      expect(updateLeadAction).toHaveBeenCalledWith("l1", { notes: "Awal lagi" })
    );
    await waitFor(() => expect(screen.queryByLabelText("Catatan umum")).toBeNull());
  });

  it("shows the Omza card instead of the discovery link and creates the project", async () => {
    const user = userEvent.setup();
    createProjectAction.mockResolvedValue({ id: "np", code: "PRJ-9" });
    render();
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.queryByRole("button", { name: "Kirim link discovery" })).toBeNull();
    expect(screen.getByText("Project Omza/Shopify")).toBeInTheDocument();
    expect(screen.getByText(/tidak perlu formulir discovery/)).toBeInTheDocument();

    // One button only: the card's, not a second one in the header.
    const buttons = screen.getAllByRole("button", { name: "Buat project" });
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Nama")).toHaveValue("Toko Budi");
    const save = within(dialog).getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() =>
      expect(createProjectAction).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Toko Budi", template_id: "omza-mulai" }),
        "l1"
      )
    );
    await waitFor(() => expect(getLeadAction).toHaveBeenCalledTimes(2));
  });

  it("offers Buat project for a lead without platform, hidden when there is a project or lost", async () => {
    getLeadAction.mockResolvedValue(lead({ platform: null }));
    const first = render();
    expect(await screen.findByRole("button", { name: "Buat project" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kirim link discovery" })).toBeInTheDocument();
    first.unmount();

    getLeadAction.mockResolvedValue(lead({ stage: "lost" }));
    const second = render();
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.queryByRole("button", { name: "Buat project" })).toBeNull();
    second.unmount();

    getLeadAction.mockResolvedValue(lead({ stage: "won", project_id: "p1", project_code: "P" }));
    render();
    await screen.findByRole("heading", { name: "Budi" });
    expect(screen.queryByRole("button", { name: "Buat project" })).toBeNull();
  });

  it("shows an error state", async () => {
    getLeadAction.mockRejectedValue(new Error("x"));
    render();
    expect(await screen.findByText("Calon client tidak ditemukan")).toBeInTheDocument();
  });
});
