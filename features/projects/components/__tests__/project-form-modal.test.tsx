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
const putProjectBillingAction = vi.fn();
const applyPresetAction = vi.fn();
vi.mock("@/features/billing/actions/billing.actions", () => ({
  putProjectBillingAction,
  applyPresetAction,
}));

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
  kind: "client" as const,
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

describe("ProjectFormModal (from a lead)", () => {
  const OMZA_TEMPLATES = [
    ...TEMPLATES,
    { id: "omza-lanjut", name: "Omza Lanjut", description: "", milestones: [] },
    { id: "omza-mulai", name: "Omza Mulai", description: "", milestones: [] },
  ];
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/?modal=project-form");
    listProjectTemplatesAction.mockResolvedValue(OMZA_TEMPLATES);
  });

  it("prefills name and template, sends the lead id", async () => {
    createProjectAction.mockResolvedValue({ id: "np" });
    const lead = { id: "l1", name: "Budi", business_name: "Toko Budi", platform: "omza" as const };
    renderWithProviders(<ProjectFormModal mode="create" lead={lead} />);

    expect(await screen.findByLabelText("Nama")).toHaveValue("Toko Budi");
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Template milestone" })).toHaveTextContent(
        "Omza Mulai"
      )
    );
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(createProjectAction).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Toko Budi", kind: "client", template_id: "omza-mulai" }),
        "l1"
      )
    );
  });

  it("falls back to the lead name and no template without a platform", async () => {
    const lead = { id: "l2", name: "Sari", business_name: "", platform: null };
    renderWithProviders(<ProjectFormModal mode="create" lead={lead} />);
    expect(await screen.findByLabelText("Nama")).toHaveValue("Sari");
    await waitFor(() => expect(listProjectTemplatesAction).toHaveBeenCalled());
    expect(screen.getByRole("combobox", { name: "Template milestone" })).toHaveTextContent(
      "Tanpa template"
    );
  });
});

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
    await userEvent.type(screen.getByLabelText("Nama"), " Beta  ");
    await userEvent.type(screen.getByLabelText("Project Manager"), " Rina ");
    await waitFor(() => expect(save).toBeEnabled());
    await waitFor(() => expect(readFormDraft("project-form:create")).not.toBeNull());

    fireEvent.click(save);
    await waitFor(() =>
      expect(createProjectAction).toHaveBeenCalledWith({
        name: "Beta",
        kind: "client",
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
    // Billing was skipped.
    expect(putProjectBillingAction).not.toHaveBeenCalled();
    expect(applyPresetAction).not.toHaveBeenCalled();
  });

  it("sets up billing for the new project when the section is filled", async () => {
    const order: string[] = [];
    createProjectAction.mockImplementation(async () => {
      order.push("create");
      return { id: "new" };
    });
    putProjectBillingAction.mockImplementation(async () => ({ ok: true, data: order.push("put") }));
    applyPresetAction.mockImplementation(async () => ({ ok: true, data: order.push("preset") }));
    const user = userEvent.setup();
    renderWithProviders(<ProjectFormModal mode="create" />);

    await user.type(await screen.findByLabelText("Nama"), "Toko X");
    await user.click(screen.getByRole("button", { name: "Pembayaran (opsional)" }));
    // On create there are no milestones yet: per milestone waits for the Pembayaran tab.
    expect(screen.queryByRole("button", { name: "Per milestone" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Lunas sekaligus" }));
    await user.type(screen.getByLabelText("Nilai kontrak"), "50000000");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);

    await waitFor(() => expect(order).toEqual(["create", "put", "preset"]));
    expect(putProjectBillingAction).toHaveBeenCalledWith(
      "new",
      expect.objectContaining({ contract_value: 50_000_000 })
    );
    expect(applyPresetAction).toHaveBeenCalledWith("new", { scheme: "lump_sum", at: "end" });
    await waitFor(() => expect(window.location.search).not.toContain("modal=project-form"));
  });

  it("accepts a two-term DP after the middle term is removed", async () => {
    createProjectAction.mockResolvedValue({ id: "new" });
    putProjectBillingAction.mockResolvedValue({ ok: true, data: undefined });
    applyPresetAction.mockResolvedValue({ ok: true, data: undefined });
    const user = userEvent.setup();
    renderWithProviders(<ProjectFormModal mode="create" />);
    await user.type(await screen.findByLabelText("Nama"), "Toko X");
    await user.click(screen.getByRole("button", { name: "Pembayaran (opsional)" }));
    await user.type(screen.getByLabelText("Nilai kontrak"), "20000000");
    await user.click(screen.getByRole("button", { name: "Hapus termin 2" }));
    for (const n of [1, 2]) {
      const input = screen.getByLabelText(`Persen termin ${n}`);
      await user.clear(input);
      await user.type(input, "50");
    }
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() =>
      expect(applyPresetAction).toHaveBeenCalledWith("new", {
        scheme: "dp_terms",
        percents: [50, 50],
        middle: [],
      })
    );
  });

  it("holds the save while an opened billing section is incomplete", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProjectFormModal mode="create" />);
    await user.type(await screen.findByLabelText("Nama"), "Toko X");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Pembayaran (opsional)" }));
    await waitFor(() => expect(save).toBeDisabled());
    // Closing the section skips billing again.
    await user.click(screen.getByRole("button", { name: "Pembayaran (opsional)" }));
    await waitFor(() => expect(save).toBeEnabled());
  });

  it("shows Jenis project with Klien selected by default", async () => {
    renderWithProviders(<ProjectFormModal mode="create" />);
    expect(await screen.findByRole("combobox", { name: /jenis project/i })).toHaveTextContent(
      "Klien"
    );
    expect(screen.getByLabelText("Email PM")).toBeInTheDocument();
  });

  it("internal hides PM contact, staging and billing and relabels PM as Penanggung jawab", async () => {
    renderWithProviders(<ProjectFormModal mode="create" />);
    await userEvent.click(await screen.findByRole("combobox", { name: /jenis project/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Internal" }));
    expect(await screen.findByLabelText("Penanggung jawab")).toBeInTheDocument();
    expect(screen.queryByLabelText("Project Manager")).toBeNull();
    expect(screen.queryByLabelText("Email PM")).toBeNull();
    expect(screen.queryByLabelText("WhatsApp PM")).toBeNull();
    expect(screen.queryByLabelText("URL staging")).toBeNull();
    expect(screen.queryByRole("button", { name: "Pembayaran (opsional)" })).toBeNull();
  });

  it("internal form omits client fields from payload", async () => {
    createProjectAction.mockResolvedValue({ id: "1" });
    renderWithProviders(<ProjectFormModal mode="create" />);
    await userEvent.type(await screen.findByLabelText("Nama"), "Ops");
    await userEvent.type(screen.getByLabelText("Email PM"), "rina@flowkind.id");
    await userEvent.click(screen.getByRole("combobox", { name: /jenis project/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Internal" }));
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(createProjectAction).toHaveBeenCalled());
    const sent = createProjectAction.mock.calls[0]?.[0];
    expect(sent).toMatchObject({ kind: "internal", pm_email: "", staging_url: "" });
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

    await userEvent.type(screen.getByLabelText("Nama"), "Web");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(createProjectAction).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Web", template_id: "website" })
      )
    );
  });

  it("shows a 409 message as a toast as-is and stays open", async () => {
    createProjectAction.mockRejectedValue(new Error("Kode project bentrok"));
    renderWithProviders(<ProjectFormModal mode="create" />);
    expect(await screen.findByText(/Kode project dibuat otomatis/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Kode")).toBeNull();
    await userEvent.type(screen.getByLabelText("Nama"), "Dup");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Kode project bentrok"));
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
    await userEvent.type(await screen.findByLabelText("Nama"), "B");
    const user = userEvent.setup();
    await pickDate(user, "project-start-date", 15);
    await pickDate(user, "project-target-date", 10);
    expect(await screen.findByText("Tanggal target harus setelah tanggal mulai")).toBeVisible();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("closes on Batal and clears the draft", async () => {
    renderWithProviders(<ProjectFormModal mode="create" />);
    await userEvent.type(await screen.findByLabelText("Nama"), "A");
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
    expect(screen.getByTestId("project-code")).toHaveTextContent("PRJ-1");
    expect(screen.queryByLabelText("Kode")).toBeNull();
    expect(screen.getByTestId("project-start-date")).toHaveTextContent("01 Jan 2026");
    expect(screen.getByTestId("project-target-date")).toHaveTextContent("Pilih tanggal");

    await userEvent.type(screen.getByLabelText("Nama"), " 2");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(updateProjectAction).toHaveBeenCalledWith("p1", {
        name: "Alpha 2",
        kind: "client",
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

  it("edit shows the BE refusal message when the kind switch is refused", async () => {
    const refusal =
      "Project ini masih memakai fitur klien (anggota klien, pembayaran, UAT, intake, atau milestone yang menunggu persetujuan), jadi tidak bisa diubah menjadi internal";
    updateProjectAction.mockRejectedValue(new Error(refusal));
    renderWithProviders(<ProjectFormModal mode="edit" project={project} />);
    await userEvent.click(await screen.findByRole("combobox", { name: /jenis project/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Internal" }));
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(refusal));
    expect(window.location.search).toContain("modal=project-form");
  });

  it("keeps in-progress edits when the project is refetched", async () => {
    const view = renderWithProviders(<ProjectFormModal mode="edit" project={project} />);
    const name = await screen.findByLabelText("Nama");
    await userEvent.type(name, " baru");
    view.rerender(<ProjectFormModal mode="edit" project={{ ...project, name: "Server" }} />);
    expect(screen.getByLabelText("Nama")).toHaveValue("Alpha baru");
  });
});
