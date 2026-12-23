import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FORM } from "@/test-utils/intake-form";
import { renderWithProviders } from "@/test-utils/render";

const getIntakeDetailAction = vi.fn();
const approveIntakeAction = vi.fn();
const rejectIntakeAction = vi.fn();
const getIntakeFileUrlAction = vi.fn();
vi.mock("../../actions/intakes.actions", () => ({
  getIntakeDetailAction,
  approveIntakeAction,
  rejectIntakeAction,
  getIntakeFileUrlAction,
}));
const listProjectTemplatesAction = vi.fn();
vi.mock("@/features/projects/actions/projects.actions", () => ({ listProjectTemplatesAction }));
const addMemberAction = vi.fn();
vi.mock("@/features/project-detail/actions/members.actions", () => ({
  addMemberAction,
  listMembersAction: vi.fn(),
  removeMemberAction: vi.fn(),
}));
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));
const push = vi.fn();
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push }),
}));

beforeEach(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { IntakeDetailPage, MARKETING_NOTE, WAITING_COPY } = await import("../intake-detail-page");
const { PUBLIC_EMAIL_HINT } = await import("../approve-intake-modal");

const detail = (over = {}) => ({
  id: "i1",
  status: "submitted",
  company_name: "PT Rudi Jaya",
  contact_name: "Rudi",
  contact_email: "rudi@rudi.id",
  contact_phone: "0812 3456 7890",
  services: ["website"],
  project_title: "Toko online",
  form_version: "discovery-v1",
  form: FORM,
  suggested_template_id: "website",
  answers: {
    business_name: "PT Rudi Jaya",
    contact_name: "Rudi",
    job_title: "CTO",
    about_business: "Toko kelontong",
    main_goals: ["penjualan", "lainnya"],
    main_goals_other: "Ekspor",
    services: ["website", "interior"],
    service_priority: { website: "wajib", interior: "pelengkap" },
    web_platform: "web",
    assets: {
      logo: { link: "https://drive.test/logo" },
      guideline: { link: "javascript:alert(1)" },
    },
    target_launch: { flexible: false, date: "2026-12-31" },
    budget: "lt_25jt",
  },
  link_kind: "invite",
  link_label: "Rudi Jaya",
  link_id: "l1",
  files_count: 1,
  submitted_at: "2026-11-20T03:00:00Z",
  created_at: "2026-11-19T03:00:00Z",
  project_id: null,
  meeting_start: null,
  meeting_end: null,
  booking_status: null,
  reject_reason: null,
  decided_by_name: null,
  decided_at: null,
  files: [
    {
      id: "f1",
      file_name: "brief.pdf",
      content_type: "application/pdf",
      size: 2048,
      created_at: "2026-11-20T03:00:00Z",
    },
  ],
  ...over,
});

const PM = ["project:manage", "project.intake:manage", "project.intake:approve"];
const MARKETING = ["project.intake:manage"];
const render = (permissions: string[]) =>
  renderWithProviders(
    <PermissionsProvider permissions={permissions} routes={{}}>
      <IntakeDetailPage id="i1" />
    </PermissionsProvider>
  );

describe("IntakeDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getIntakeDetailAction.mockResolvedValue(detail());
    listProjectTemplatesAction.mockResolvedValue([
      { id: "website", name: "Website", description: "", milestones: [] },
    ]);
  });

  it("links to the Calon client when the intake has a lead", async () => {
    getIntakeDetailAction.mockResolvedValue(detail({ lead_id: "lead9" }));
    render(PM);
    const link = await screen.findByRole("link", { name: /Calon client/ });
    expect(link).toHaveAttribute("href", "/calon-client/lead9");
  });

  it("shows no Calon client link without a lead", async () => {
    render(PM);
    await screen.findByRole("heading", { name: "Toko online" });
    expect(screen.queryByRole("link", { name: /Calon client/ })).toBeNull();
  });

  it("shows no schedule row without a booked slot", async () => {
    render(PM);
    await screen.findByRole("heading", { name: "Toko online" });
    expect(screen.queryByText("Jadwal discovery")).toBeNull();
  });

  it("shows the booked slot with the calendar badge", async () => {
    getIntakeDetailAction.mockResolvedValue(
      detail({
        meeting_start: "2026-12-29T13:00:00+07:00",
        meeting_end: "2026-12-29T14:00:00+07:00",
        booking_status: "booked",
      })
    );
    render(PM);
    expect(await screen.findByText("Jadwal discovery")).toBeInTheDocument();
    expect(screen.getByText("Selasa, 29 Desember 2026 13.00\u201314.00 WIB")).toBeInTheDocument();
    expect(screen.getByText("Terjadwal di Google Calendar")).toBeInTheDocument();
    expect(screen.queryByText("Belum masuk kalender: buat undangan manual")).toBeNull();
  });

  it("warns when the booking did not reach the calendar", async () => {
    getIntakeDetailAction.mockResolvedValue(
      detail({
        meeting_start: "2026-12-29T13:00:00+07:00",
        meeting_end: "2026-12-29T14:00:00+07:00",
        booking_status: "failed",
      })
    );
    render(PM);
    expect(
      await screen.findByText("Belum masuk kalender: buat undangan manual")
    ).toBeInTheDocument();
    expect(screen.queryByText("Terjadwal di Google Calendar")).toBeNull();
  });

  it("shows every answer, contact links and the files", async () => {
    render(PM);
    expect(await screen.findByRole("heading", { name: "Toko online" })).toBeInTheDocument();
    expect(screen.getByText("Diajukan 20 Nov 2026")).toBeInTheDocument();
    expect(screen.getByText("Undangan: Rudi Jaya")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "rudi@rudi.id" })).toHaveAttribute(
      "href",
      "mailto:rudi@rudi.id"
    );
    const wa = screen.getByRole("link", { name: "0812 3456 7890" });
    expect(wa.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
    expect(wa).toHaveAttribute("rel", "noreferrer");
    expect(screen.queryByTestId("intake-answers")?.textContent).toContain("PT Rudi Jaya");
    // The answers are grouped by the spec's steps, with chips for chosen options.
    const answers = within(screen.getByTestId("intake-answers"));
    expect(answers.getByRole("region", { name: "Aset & konten" })).toBeInTheDocument();
    expect(answers.getByText("Toko kelontong")).toBeInTheDocument();
    expect(answers.getByText("Meningkatkan penjualan")).toBeInTheDocument();
    expect(answers.getByText("Lainnya: Ekspor")).toBeInTheDocument();
    expect(answers.getByText("Website/Platform digital: Wajib")).toBeInTheDocument();
    expect(answers.getByText("Interior/Physical space: Pelengkap")).toBeInTheDocument();
    expect(answers.getByText("31 Des 2026")).toBeInTheDocument();
    expect(answers.getByText("< Rp25 juta")).toBeInTheDocument();
    // Conditional answers show only when present and visible.
    expect(answers.getByText("Web")).toBeInTheDocument();
    expect(answers.queryByText("Kota/lokasi")).toBeNull();
    // Only http(s) asset links are clickable, always with noreferrer noopener.
    const logo = answers.getByRole("link", { name: "https://drive.test/logo" });
    expect(logo).toHaveAttribute("target", "_blank");
    expect(logo).toHaveAttribute("rel", "noreferrer noopener");
    expect(answers.queryByRole("link", { name: /javascript/ })).toBeNull();
    expect(answers.getByText(/javascript:alert/)).toBeInTheDocument();
    expect(screen.getByText("brief.pdf")).toBeInTheDocument();
  });

  it("downloads a file through the intake route", async () => {
    getIntakeFileUrlAction.mockResolvedValue("https://s3/brief.pdf");
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    render(PM);
    await userEvent.click(await screen.findByRole("button", { name: "Unduh brief.pdf" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://s3/brief.pdf"));
    expect(getIntakeFileUrlAction).toHaveBeenCalledWith("i1", "f1");
    vi.unstubAllGlobals();
  });

  it("shows the empty attachments copy", async () => {
    getIntakeDetailAction.mockResolvedValue(
      detail({
        files: [],
        contact_phone: "",
        contact_email: "",
        answers: {},
      })
    );
    render(PM);
    expect(await screen.findByText("Tidak ada lampiran.")).toBeInTheDocument();
  });

  it("waits for the client on a draft, with no actions", async () => {
    getIntakeDetailAction.mockResolvedValue(
      detail({ status: "draft", submitted_at: null, project_title: "" })
    );
    render(PM);
    expect(await screen.findByText(WAITING_COPY)).toBeInTheDocument();
    expect(screen.getByText(/Link undangan: Rudi Jaya/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Belum ada judul project" })).toBeInTheDocument();
    expect(screen.queryByTestId("intake-approve")).toBeNull();
    expect(screen.queryByTestId("intake-reject")).toBeNull();
  });

  it("links an approved intake to its project", async () => {
    getIntakeDetailAction.mockResolvedValue(
      detail({
        status: "approved",
        project_id: "p9",
        decided_by_name: "Rina",
        decided_at: "2026-11-21T03:00:00Z",
      })
    );
    render(PM);
    expect(await screen.findByText("Sudah menjadi project")).toBeInTheDocument();
    expect(screen.getByText("Disetujui oleh Rina, 21 Nov 2026")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Buka project/ })).toHaveAttribute(
      "href",
      "/projects/p9"
    );
  });

  it("shows why a rejected intake was rejected", async () => {
    getIntakeDetailAction.mockResolvedValue(
      detail({ status: "rejected", reject_reason: "Di luar layanan", decided_by_name: "Rina" })
    );
    render(PM);
    expect(await screen.findByText("Di luar layanan (Rina)")).toBeInTheDocument();
  });

  it("offers a retry when the intake cannot be loaded", async () => {
    getIntakeDetailAction.mockRejectedValueOnce(new Error("x"));
    render(PM);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "Toko online" })).toBeInTheDocument();
  });

  describe("permissions", () => {
    it("lets a PM approve and reject", async () => {
      render(PM);
      expect(await screen.findByTestId("intake-approve")).toBeInTheDocument();
      expect(screen.getByTestId("intake-reject")).toBeInTheDocument();
      expect(screen.queryByText(MARKETING_NOTE)).toBeNull();
    });

    it("shows Marketing an info note instead of Setujui, but still Tolak", async () => {
      render(MARKETING);
      expect(await screen.findByText(MARKETING_NOTE)).toBeInTheDocument();
      expect(screen.queryByTestId("intake-approve")).toBeNull();
      expect(screen.getByTestId("intake-reject")).toBeInTheDocument();
    });
  });

  describe("reject", () => {
    it("requires a reason", async () => {
      rejectIntakeAction.mockResolvedValue({ ok: true, data: undefined });
      render(PM);
      await userEvent.click(await screen.findByTestId("intake-reject"));
      const modal = await screen.findByTestId("reject-intake-modal");
      const confirm = within(modal).getByRole("button", { name: "Tolak" });
      expect(confirm).toBeDisabled();
      await userEvent.type(within(modal).getByLabelText("Alasan penolakan"), "Di luar layanan");
      await userEvent.click(confirm);
      await waitFor(() => expect(rejectIntakeAction).toHaveBeenCalledWith("i1", "Di luar layanan"));
      await waitFor(() => expect(screen.queryByTestId("reject-intake-modal")).toBeNull());
    });
  });

  it("labels a website lead and names it after its contact", async () => {
    getIntakeDetailAction.mockResolvedValue(
      detail({ link_kind: "website", link_label: "", company_name: "", contact_name: "Sari" })
    );
    render(PM);
    expect((await screen.findAllByText("Sari")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Website").length).toBeGreaterThan(0);
  });

  describe("approve", () => {
    async function openApprove(over = {}) {
      getIntakeDetailAction.mockResolvedValue(detail(over));
      render(PM);
      await userEvent.click(await screen.findByTestId("intake-approve"));
      const modal = await screen.findByTestId("approve-intake-modal");
      expect(within(modal).queryByLabelText("Kode")).toBeNull();
      expect(within(modal).getByText(/Kode project dibuat otomatis/)).toBeInTheDocument();
      return modal;
    }
    const approve = (modal: HTMLElement) =>
      userEvent.click(within(modal).getByRole("button", { name: "Setujui" }));

    it("prefills the name and template, and shows the contact email prominently", async () => {
      const modal = await openApprove();
      expect(within(modal).getByLabelText("Nama project")).toHaveValue("Toko online");
      expect(within(modal).getByTestId("approve-template")).toHaveTextContent("Website");
      expect(within(modal).getByText("rudi@rudi.id", { selector: "strong" })).toBeInTheDocument();
      expect(within(modal).getByTestId("approve-create-account")).toBeChecked();
      expect(within(modal).queryByTestId("approve-email-hint")).toBeNull();
      expect(within(modal).getByLabelText("Nama PM")).toHaveValue("");
    });

    it("preselects the suggested template, or none when there is no suggestion", async () => {
      listProjectTemplatesAction.mockResolvedValue([
        { id: "website", name: "Website", description: "", milestones: [] },
        { id: "branding", name: "Branding", description: "", milestones: [] },
      ]);
      const first = await openApprove({ suggested_template_id: "branding" });
      await waitFor(() =>
        expect(within(first).getByTestId("approve-template")).toHaveTextContent("Branding")
      );
    });

    it("leaves the template on Tanpa template without a suggestion", async () => {
      const modal = await openApprove({ suggested_template_id: null });
      expect(within(modal).getByTestId("approve-template")).toHaveTextContent("Tanpa template");
    });

    it("defaults the client account OFF for the public link and hints to check the email", async () => {
      const modal = await openApprove({ link_kind: "public", link_label: "Publik" });
      expect(within(modal).getByTestId("approve-create-account")).not.toBeChecked();
      expect(within(modal).getByTestId("approve-email-hint")).toHaveTextContent(PUBLIC_EMAIL_HINT);
      approveIntakeAction.mockResolvedValue({
        ok: true,
        data: {
          project_id: "p1",
          client: null,
          client_access: "skipped",
        },
      });
      await approve(modal);
      await waitFor(() =>
        expect(approveIntakeAction).toHaveBeenCalledWith(
          "i1",
          expect.objectContaining({ create_client_account: false })
        )
      );
      expect(await screen.findByText(/Akun klien tidak dibuat/)).toBeInTheDocument();
    });

    it("shows the one-time password for a new account and the WhatsApp message", async () => {
      approveIntakeAction.mockResolvedValue({
        ok: true,
        data: {
          project_id: "p1",
          client: {
            user_id: "u1",
            email: "rudi@rudi.id",
            created: true,
            temporary_password: "Tmp-Pass-123",
          },
          client_access: "granted",
        },
      });
      const modal = await openApprove();
      await approve(modal);
      expect(approveIntakeAction).toHaveBeenCalledWith("i1", {
        name: "Toko online",
        template_id: "website",
        create_client_account: true,
      });
      expect(await screen.findByText("Tmp-Pass-123")).toBeInTheDocument();
      expect(screen.getByText("Calon project disetujui")).toBeInTheDocument();
      expect(screen.getByText(/Password ini hanya ditampilkan sekali/)).toBeInTheDocument();
      const wa = screen.getByRole("link", { name: /Kirim via WhatsApp/ });
      const href = wa.getAttribute("href") ?? "";
      expect(href).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
      const text = decodeURIComponent(href.split("text=")[1]);
      expect(text).toContain(`${window.location.origin}/login`);
      expect(text).toContain("rudi@rudi.id");
      expect(text).toContain("Tmp-Pass-123");
      expect(text).toContain("Anda akan diminta mengganti password saat login pertama.");

      await userEvent.click(screen.getByRole("button", { name: "Buka project" }));
      expect(push).toHaveBeenCalledWith("/projects/p1");

      // The password is gone with the modal.
      await userEvent.click(screen.getByText("Tutup", { selector: "button" }));
      await waitFor(() => expect(screen.queryByText("Tmp-Pass-123")).toBeNull());
    });

    it("still shows the result when the refetch turns the intake into approved", async () => {
      approveIntakeAction.mockResolvedValue({
        ok: true,
        data: {
          project_id: "p1",
          client: {
            user_id: "u1",
            email: "rudi@rudi.id",
            created: true,
            temporary_password: "After-Refetch-1",
          },
          client_access: "granted",
        },
      });
      const modal = await openApprove();
      getIntakeDetailAction.mockResolvedValue(detail({ status: "approved", project_id: "p1" }));
      await approve(modal);
      expect(await screen.findByText("After-Refetch-1")).toBeInTheDocument();
      expect(await screen.findByText("Sudah menjadi project")).toBeInTheDocument();
    });

    it("tells that an existing account can log in", async () => {
      approveIntakeAction.mockResolvedValue({
        ok: true,
        data: {
          project_id: "p1",
          client: { user_id: "u1", email: "rudi@rudi.id", created: false },
          client_access: "granted",
        },
      });
      const modal = await openApprove();
      await approve(modal);
      expect(
        await screen.findByText("Klien sudah punya akun — ia bisa login dengan akun yang ada.")
      ).toBeInTheDocument();
      expect(screen.queryByText(/hanya ditampilkan sekali/)).toBeNull();
      expect(screen.getByRole("button", { name: "Salin link login" })).toBeInTheDocument();
    });

    it("retries a failed client account through the members route", async () => {
      approveIntakeAction.mockResolvedValue({
        ok: true,
        data: {
          project_id: "p1",
          client: null,
          client_access: "failed",
          reason: "unknown",
        },
      });
      addMemberAction.mockResolvedValue({
        ok: true,
        data: {
          user_id: "u1",
          email: "rudi@rudi.id",
          name: "Rudi",
          created: true,
          temporary_password: "Retry-Pass-9",
        },
      });
      const modal = await openApprove();
      await approve(modal);
      expect(await screen.findByTestId("client-access-failed")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
      expect(addMemberAction).toHaveBeenCalledWith("p1", { name: "Rudi", email: "rudi@rudi.id" });
      expect(await screen.findByText("Retry-Pass-9")).toBeInTheDocument();
      expect(screen.queryByTestId("client-access-failed")).toBeNull();
    });

    it("toasts a code clash and keeps the modal open", async () => {
      approveIntakeAction.mockResolvedValue({
        ok: false,
        error: { status: 409, message: "Kode project bentrok" },
      });
      const modal = await openApprove();
      await approve(modal);
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Kode project bentrok"));
      expect(screen.getByTestId("approve-intake-modal")).toBeInTheDocument();
    });

    it("copies the password", async () => {
      approveIntakeAction.mockResolvedValue({
        ok: true,
        data: {
          project_id: "p1",
          client: {
            user_id: "u1",
            email: "rudi@rudi.id",
            created: true,
            temporary_password: "Copy-Me-1",
          },
          client_access: "granted",
        },
      });
      const user = userEvent.setup();
      getIntakeDetailAction.mockResolvedValue(detail());
      render(PM);
      await user.click(await screen.findByTestId("intake-approve"));
      const modal = await screen.findByTestId("approve-intake-modal");
      await user.click(within(modal).getByRole("button", { name: "Setujui" }));
      await screen.findByText("Copy-Me-1");
      const pw = screen.getByTestId("secret-password-sementara").parentElement as HTMLElement;
      await user.click(within(pw).getByRole("button", { name: "Salin" }));
      expect(await navigator.clipboard.readText()).toBe("Copy-Me-1");
      expect(await within(pw).findByRole("button", { name: "Tersalin" })).toBeInTheDocument();
    });
  });
});
