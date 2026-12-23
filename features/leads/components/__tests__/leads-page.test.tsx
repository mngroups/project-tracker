import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const listLeadsAction = vi.fn();
const createLeadAction = vi.fn();
vi.mock("../../actions/leads.actions", () => ({ listLeadsAction, createLeadAction }));
const listIntakeLinksAction = vi.fn();
const createIntakeLinkAction = vi.fn();
vi.mock("@/features/intakes/actions/intakes.actions", () => ({
  listIntakeLinksAction,
  createIntakeLinkAction,
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const push = vi.fn();
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push }),
}));
const isMobile = { value: false };
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => isMobile.value,
}));

const { LeadsPage } = await import("../leads-page");

const row = (over = {}) => ({
  id: "l1",
  name: "Budi",
  business_name: "Toko Budi",
  whatsapp: "0812",
  email: "",
  source: "instagram",
  platform: null,
  stage: "contacted",
  owner_name: "Sari",
  next_follow_up_on: "2026-12-20",
  due: true,
  updated_at: "2026-12-01T00:00:00Z",
  ...over,
});

describe("LeadsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isMobile.value = false;
    listLeadsAction.mockResolvedValue([row()]);
  });

  it("renders rows with the due badge and the Aksi button", async () => {
    renderWithProviders(<LeadsPage />);
    expect(await screen.findByText("Toko Budi")).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Nama/bisnis",
      "Tahap",
      "PIC",
      "Sumber",
      "Follow up berikutnya",
      "Aksi",
    ]);
    expect(screen.getByText("Dihubungi")).toBeInTheDocument();
    expect(screen.getByText("Instagram")).toBeInTheDocument();
    expect(screen.getByText("20 Des 2026")).toBeInTheDocument();
    expect(screen.getByText("Terlambat")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat detail Budi" })).toHaveAttribute(
      "href",
      "/calon-client/l1"
    );
    expect(listLeadsAction).toHaveBeenCalledWith({});
  });

  it("shows no due badge when not due", async () => {
    listLeadsAction.mockResolvedValue([row({ due: false })]);
    renderWithProviders(<LeadsPage />);
    await screen.findByText("Toko Budi");
    expect(screen.queryByText("Terlambat")).toBeNull();
  });

  it("filters: Perlu follow up, mine and search call the action with params", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LeadsPage />);
    await screen.findByText("Toko Budi");

    await user.click(screen.getByRole("tab", { name: "Perlu follow up" }));
    await waitFor(() => expect(listLeadsAction).toHaveBeenLastCalledWith({ due: "1" }));

    await user.click(screen.getByRole("checkbox", { name: "Hanya milik saya" }));
    await waitFor(() =>
      expect(listLeadsAction).toHaveBeenLastCalledWith({ due: "1", owner: "me" })
    );

    await user.type(screen.getByRole("searchbox"), "budi");
    await waitFor(() =>
      expect(listLeadsAction).toHaveBeenLastCalledWith({ due: "1", owner: "me", q: "budi" })
    );
  });

  it("shows an empty state", async () => {
    listLeadsAction.mockResolvedValue([]);
    renderWithProviders(<LeadsPage />);
    expect(await screen.findByText("Belum ada calon client")).toBeInTheDocument();
  });

  it("shows an error with retry", async () => {
    listLeadsAction.mockRejectedValueOnce(new Error("x"));
    renderWithProviders(<LeadsPage />);
    const retry = await screen.findByRole("button", { name: "Coba lagi" });
    await userEvent.click(retry);
    expect(await screen.findByText("Toko Budi")).toBeInTheDocument();
  });

  it("renders cards on mobile with the due badge", async () => {
    isMobile.value = true;
    renderWithProviders(<LeadsPage />);
    expect(await screen.findByText("Toko Budi")).toBeInTheDocument();
    expect(screen.getByText("Terlambat")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat detail Budi" })).toHaveAttribute(
      "href",
      "/calon-client/l1"
    );
  });

  it("validates the name, creates the lead and opens its detail", async () => {
    const user = userEvent.setup();
    createLeadAction.mockResolvedValue({ ok: true, data: row({ id: "new1", name: "Ani" }) });
    renderWithProviders(<LeadsPage />);
    await screen.findByText("Toko Budi");
    await user.click(screen.getByTestId("lead-create"));

    const save = await screen.findByRole("button", { name: "Simpan" });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText("Nama *"), "Ani");
    await user.click(screen.getByRole("checkbox", { name: "Website" }));
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);

    await waitFor(() => expect(push).toHaveBeenCalledWith("/calon-client/new1"));
    expect(createLeadAction).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Ani",
        source: "whatsapp",
        services: ["website"],
        platform: null,
        next_follow_up_on: null,
      })
    );
  });

  it("opens the booking link modal and creates the link", async () => {
    listIntakeLinksAction.mockResolvedValue({
      public: { id: null, active: false, created_at: null },
      website: { id: null, active: false, created_at: null },
      booking: { id: null, active: false, created_at: null },
      invites: [],
    });
    createIntakeLinkAction.mockResolvedValue({
      ok: true,
      data: { id: "b1", kind: "booking", token: "book-token", intake_id: null },
    });
    const user = userEvent.setup();
    renderWithProviders(<LeadsPage />);
    await user.click(await screen.findByTestId("lead-active-links"));
    await user.click(await screen.findByRole("button", { name: "Buat Link booking Omza/Shopify" }));
    await waitFor(() => expect(screen.queryByTestId("active-links-modal")).toBeNull());
    expect(await screen.findByText("Link booking Omza/Shopify")).toBeInTheDocument();
    expect(screen.getByText(/Bagikan link ini ke calon client Omza\/Shopify/)).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Buat link booking" }));
    expect(createIntakeLinkAction).toHaveBeenCalledWith({ kind: "booking" });
    expect(await screen.findByTestId("intake-link-result")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Selesai" }));
    await waitFor(() => expect(screen.queryByTestId("booking-link-modal")).toBeNull());
  });
});
