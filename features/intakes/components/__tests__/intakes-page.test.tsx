import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const listIntakesAction = vi.fn();
const listIntakeLinksAction = vi.fn();
const createIntakeLinkAction = vi.fn();
vi.mock("../../actions/intakes.actions", () => ({
  listIntakesAction,
  listIntakeLinksAction,
  createIntakeLinkAction,
}));
const listProjectTemplatesAction = vi.fn();
vi.mock("@/features/projects/actions/projects.actions", () => ({ listProjectTemplatesAction }));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const isMobile = { value: false };
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => isMobile.value,
}));

const { IntakesPage } = await import("../intakes-page");

const row = (over = {}) => ({
  id: "i1",
  status: "submitted",
  company_name: "PT Rudi Jaya",
  contact_name: "Rudi",
  contact_email: "rudi@rudi.id",
  project_title: "Toko online",
  services: ["website"],
  link_kind: "public",
  link_label: "Publik",
  files_count: 0,
  submitted_at: "2026-11-20T03:00:00Z",
  created_at: "2026-11-19T03:00:00Z",
  project_id: null,
  meeting_start: null,
  meeting_end: null,
  booking_status: null,
  ...over,
});
/** Opens "Link aktif", then the Buat/Ganti button of one link, which opens that link's modal. */
async function manageLink(title: string) {
  await userEvent.click(await screen.findByTestId("intake-active-links"));
  await userEvent.click(await screen.findByRole("button", { name: new RegExp(`${title}$`) }));
  await waitFor(() => expect(screen.queryByTestId("active-links-modal")).toBeNull());
}
const counts = { draft: 2, submitted: 3, approved: 1, rejected: 0 };

describe("IntakesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isMobile.value = false;
    listProjectTemplatesAction.mockResolvedValue([
      { id: "website", name: "Website", description: "", milestones: [] },
    ]);
    listIntakesAction.mockResolvedValue({ items: [row()], counts });
  });

  it("shows tabs with counts and a table ending with the Aksi button", async () => {
    renderWithProviders(<IntakesPage />);
    expect(await screen.findByRole("tab", { name: "Diajukan · 3" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Draf · 2" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Disetujui · 1" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Ditolak · 0" })).toBeInTheDocument();
    expect(listIntakesAction).toHaveBeenCalledWith("submitted");

    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual([
      "Perusahaan",
      "Project",
      "Kontak",
      "Layanan",
      "Masuk",
      "Status",
      "Aksi",
    ]);
    expect(await screen.findByText("Website")).toBeInTheDocument();
    expect(screen.getByText("20 Nov 2026")).toBeInTheDocument();
    const button = screen.getByRole("link", { name: "Lihat detail PT Rudi Jaya" });
    expect(button).toHaveAttribute("href", "/calon-project/i1");
    // The name is plain text, not a link.
    expect(screen.getByText("PT Rudi Jaya").closest("a")).toBeNull();
  });

  it("adds a Jadwal column when a row has a booked slot", async () => {
    listIntakesAction.mockResolvedValue({
      items: [
        row({
          meeting_start: "2026-12-29T13:00:00+07:00",
          meeting_end: "2026-12-29T14:00:00+07:00",
          booking_status: "booked",
        }),
      ],
      counts,
    });
    renderWithProviders(<IntakesPage />);
    expect(await screen.findByRole("columnheader", { name: "Jadwal" })).toBeInTheDocument();
    expect(screen.getByText("Selasa, 29 Des")).toBeInTheDocument();
    expect(screen.getByText("13.00 WIB")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat detail PT Rudi Jaya" })).toBeInTheDocument();
  });

  it("shows the slot on the phone card", async () => {
    isMobile.value = true;
    listIntakesAction.mockResolvedValue({
      items: [
        row({
          meeting_start: "2026-12-29T13:00:00+07:00",
          meeting_end: "2026-12-29T14:00:00+07:00",
          booking_status: "failed",
        }),
      ],
      counts,
    });
    renderWithProviders(<IntakesPage />);
    expect(await screen.findByText("Jadwal: Selasa, 29 Des 13.00 WIB")).toBeInTheDocument();
  });

  it("switches tab through the URL and refetches", async () => {
    renderWithProviders(<IntakesPage />);
    await userEvent.click(await screen.findByRole("tab", { name: "Draf · 2" }));
    await waitFor(() => expect(listIntakesAction).toHaveBeenLastCalledWith("draft"));
    expect(window.location.search).toBe("?status=draft");
  });

  it("falls back to Diajukan for an unknown status param", async () => {
    window.history.replaceState(null, "", "/?status=zzz");
    renderWithProviders(<IntakesPage />);
    await waitFor(() => expect(listIntakesAction).toHaveBeenCalledWith("submitted"));
  });

  it("renders cards on phones", async () => {
    isMobile.value = true;
    renderWithProviders(<IntakesPage />);
    const link = await screen.findByRole("link", { name: "Lihat detail PT Rudi Jaya" });
    expect(link).toHaveTextContent("Lihat detail");
    expect(screen.getByText("Toko online")).toBeInTheDocument();
    expect(screen.getByText("Diajukan")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader")).toBeNull();
    // Labelled buttons replace the icon-only header actions on phones.
    expect(screen.getByRole("button", { name: "Link aktif" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat link undangan" })).toBeInTheDocument();
  });

  it("falls back to the link label when a draft has no company yet", async () => {
    isMobile.value = true;
    listIntakesAction.mockResolvedValue({
      items: [
        row({ company_name: "", link_label: "Agensi X", status: "draft", project_title: "" }),
      ],
      counts,
    });
    renderWithProviders(<IntakesPage />);
    expect(await screen.findByText("Agensi X")).toBeInTheDocument();
    expect(screen.getByText("Draf")).toBeInTheDocument();
  });

  it("shows an empty state with the next step, per tab", async () => {
    listIntakesAction.mockResolvedValue({ items: [], counts });
    renderWithProviders(<IntakesPage />);
    expect(await screen.findByText("Belum ada calon project yang diajukan")).toBeInTheDocument();
    expect(screen.getByText("Bagikan link publik atau buat link undangan.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: /Ditolak/ }));
    expect(await screen.findByText("Belum ada calon project yang ditolak")).toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    listIntakesAction.mockRejectedValueOnce(new Error("x"));
    renderWithProviders(<IntakesPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Toko online")).toBeInTheDocument();
  });

  describe("invite link modal", () => {
    it("creates a link and shows its URL once", async () => {
      createIntakeLinkAction.mockResolvedValue({
        ok: true,
        data: {
          id: "l1",
          kind: "invite",
          token: "secret-token",
          intake_id: "i9",
        },
      });
      renderWithProviders(<IntakesPage />);
      await userEvent.click(await screen.findByTestId("intake-invite-link"));
      const modal = await screen.findByTestId("invite-link-modal");
      await userEvent.type(
        within(modal).getByLabelText("Label (mis. nama klien atau agensi)"),
        "Rudi Jaya"
      );
      await userEvent.click(within(modal).getByRole("button", { name: "Buat link" }));

      expect(createIntakeLinkAction).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "invite", label: "Rudi Jaya" })
      );
      const url = `${window.location.origin}/ajukan/secret-token`;
      expect(await screen.findByTestId("secret-link-formulir")).toHaveTextContent(url);
      expect(screen.getByText(/hanya ditampilkan sekali/)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Kirim via WhatsApp/ })).toHaveAttribute(
        "href",
        expect.stringContaining(encodeURIComponent(url))
      );
      expect(screen.getByRole("link", { name: /Kirim via WhatsApp/ })).toHaveAttribute(
        "rel",
        "noreferrer"
      );

      await userEvent.click(screen.getByRole("button", { name: "Selesai" }));
      await waitFor(() => expect(screen.queryByTestId("intake-link-result")).toBeNull());
      // Reopening shows an empty form, not the old link.
      await userEvent.click(screen.getByTestId("intake-invite-link"));
      expect(await screen.findByText("Buat link undangan", { selector: "h2" })).toBeInTheDocument();
      expect(screen.queryByTestId("secret-link-formulir")).toBeNull();
    });

    it("requires a label", async () => {
      renderWithProviders(<IntakesPage />);
      await userEvent.click(await screen.findByTestId("intake-invite-link"));
      const modal = await screen.findByTestId("invite-link-modal");
      expect(within(modal).getByRole("button", { name: "Buat link" })).toBeDisabled();
    });
  });

  describe("active links", () => {
    it("lists every org link with a copy button, or a hint when it cannot be shown", async () => {
      listIntakeLinksAction.mockResolvedValue({
        public: { id: "l1", active: true, created_at: "2026-10-01T03:00:00Z", token: "pub-tok" },
        website: { id: "w1", active: true, created_at: "2026-10-02T03:00:00Z", token: "site-tok" },
        booking: { id: "b1", active: true, created_at: "2026-10-03T03:00:00Z", token: null },
        invites: [],
      });
      renderWithProviders(<IntakesPage />);
      await userEvent.click(await screen.findByTestId("intake-active-links"));
      const pub = await screen.findByTestId("active-link-public");
      expect(within(pub).getByTestId("secret-link-discovery")).toHaveTextContent(
        `${window.location.origin}/ajukan/pub-tok`
      );
      expect(within(pub).getByRole("button", { name: "Salin" })).toBeInTheDocument();
      expect(within(pub).getByText("Dibuat 1 Okt 2026")).toBeInTheDocument();
      const site = screen.getByTestId("active-link-website");
      expect(within(site).getByTestId("secret-kode-website").textContent).toBe("site-tok");
      const book = screen.getByTestId("active-link-booking");
      expect(within(book).getByText(/dibuat sebelum bisa disalin ulang/)).toBeInTheDocument();
      expect(
        within(book).getByRole("button", { name: "Ganti Link booking Omza/Shopify" })
      ).toBeInTheDocument();
    });

    it("offers Buat for a missing link and closes with Tutup", async () => {
      listIntakeLinksAction.mockResolvedValue({
        public: { id: null, active: false, created_at: null },
        website: { id: null, active: false, created_at: null },
        invites: [],
      });
      renderWithProviders(<IntakesPage />);
      await userEvent.click(await screen.findByTestId("intake-active-links"));
      const book = await screen.findByTestId("active-link-booking");
      expect(within(book).getByText("Belum ada")).toBeInTheDocument();
      expect(
        within(book).getByRole("button", { name: "Buat Link booking Omza/Shopify" })
      ).toBeInTheDocument();
      // The footer's Tutup (the header X is named Tutup too).
      const close = screen.getAllByRole("button", { name: "Tutup" });
      await userEvent.click(close[close.length - 1] as HTMLElement);
      await waitFor(() => expect(screen.queryByTestId("active-links-modal")).toBeNull());
    });

    it("shows the live link in its own modal too, and says a new org link can be copied again", async () => {
      listIntakeLinksAction.mockResolvedValue({
        public: { id: "l1", active: true, created_at: "2026-10-01T03:00:00Z", token: "pub-tok" },
        website: { id: null, active: false, created_at: null },
        invites: [],
      });
      createIntakeLinkAction.mockResolvedValue({
        ok: true,
        data: { id: "l2", kind: "public", token: "next", intake_id: null },
      });
      renderWithProviders(<IntakesPage />);
      await manageLink("Link discovery publik");
      expect(await screen.findByTestId("secret-link-formulir")).toHaveTextContent(
        "/ajukan/pub-tok"
      );
      await userEvent.click(screen.getByRole("button", { name: "Buat link baru" }));
      await userEvent.click(await screen.findByRole("button", { name: "Ya, buat link baru" }));
      expect(await screen.findByText(/bisa disalin lagi kapan saja/)).toBeInTheDocument();
    });
  });

  describe("public link modal", () => {
    it("shows the status, then rotates after confirming and shows the new URL once", async () => {
      listIntakeLinksAction.mockResolvedValue({
        public: { id: "l0", active: true, created_at: "2026-10-01T03:00:00Z" },
        website: { id: null, active: false, created_at: null },
        invites: [],
      });
      createIntakeLinkAction.mockResolvedValue({
        ok: true,
        data: {
          id: "l2",
          kind: "public",
          token: "new-token",
          intake_id: null,
        },
      });
      renderWithProviders(<IntakesPage />);
      await manageLink("Link discovery publik");
      expect(await screen.findByText("Aktif")).toBeInTheDocument();
      expect(screen.getByText("Dibuat 1 Okt 2026")).toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Buat link baru" }));
      expect(await screen.findByText(/Link lama tidak berlaku lagi/)).toBeInTheDocument();
      expect(createIntakeLinkAction).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole("button", { name: "Ya, buat link baru" }));
      expect(createIntakeLinkAction).toHaveBeenCalledWith({ kind: "public" });
      expect(await screen.findByTestId("secret-link-formulir")).toHaveTextContent(
        "/ajukan/new-token"
      );
    });

    it("creates the first link without a confirmation", async () => {
      listIntakeLinksAction.mockResolvedValue({
        public: { id: null, active: false, created_at: null },
        website: { id: null, active: false, created_at: null },
        invites: [],
      });
      createIntakeLinkAction.mockResolvedValue({
        ok: true,
        data: {
          id: "l2",
          kind: "public",
          token: "first",
          intake_id: null,
        },
      });
      renderWithProviders(<IntakesPage />);
      await manageLink("Link discovery publik");
      expect(await screen.findByText("Belum ada link aktif")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Buat link baru" }));
      expect(await screen.findByTestId("secret-link-formulir")).toHaveTextContent("/ajukan/first");
    });
  });

  describe("website link modal", () => {
    const created = {
      ok: true,
      data: { id: "w2", kind: "website", token: "site-code", intake_id: null },
    };
    const publicOff = { id: null, active: false, created_at: null };

    it("creates the code for the site and shows it once, not as a page to open", async () => {
      listIntakeLinksAction.mockResolvedValue({
        public: { id: "l0", active: true, created_at: "2026-10-01T03:00:00Z" },
        website: { id: null, active: false, created_at: null },
        invites: [],
      });
      createIntakeLinkAction.mockResolvedValue(created);
      renderWithProviders(<IntakesPage />);
      await manageLink("Kode link website");
      expect(await screen.findByText("Belum ada link aktif")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Buat link website" }));
      expect(createIntakeLinkAction).toHaveBeenCalledWith({ kind: "website" });
      expect((await screen.findByTestId("secret-kode-link-website")).textContent).toBe("site-code");
      expect(screen.queryByText("Kirim via WhatsApp")).not.toBeInTheDocument();
    });

    it("warns that the site's form stops before replacing it", async () => {
      listIntakeLinksAction.mockResolvedValue({
        public: publicOff,
        website: { id: "w1", active: true, created_at: "2026-10-01T03:00:00Z" },
        invites: [],
      });
      createIntakeLinkAction.mockResolvedValue(created);
      renderWithProviders(<IntakesPage />);
      await manageLink("Kode link website");
      await userEvent.click(await screen.findByRole("button", { name: "Ganti link website" }));
      expect(await screen.findByText(/Formulir di website berhenti/)).toBeInTheDocument();
      expect(createIntakeLinkAction).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole("button", { name: "Ya, ganti link website" }));
      expect(await screen.findByTestId("secret-kode-link-website")).toBeInTheDocument();
    });
  });

  it.each([false, true])("names a website lead without a company (mobile: %s)", async (mobile) => {
    isMobile.value = mobile;
    listIntakesAction.mockResolvedValue({
      items: [row({ company_name: "", link_label: "", link_kind: "website", services: [] })],
      counts,
    });
    renderWithProviders(<IntakesPage />);
    expect(await screen.findByRole("link", { name: "Lihat detail Rudi" })).toBeInTheDocument();
    expect(screen.getByText(/(^|· )Website$/)).toBeInTheDocument();
  });
});
