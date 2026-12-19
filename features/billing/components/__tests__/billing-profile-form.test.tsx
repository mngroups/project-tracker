import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = { getBillingProfileAction: vi.fn(), putBillingProfileAction: vi.fn() };
vi.mock("../../actions/billing.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

const { BillingProfilePage } = await import("../billing-profile-form");

const profile = {
  issuer_name: "PT Monexa",
  issuer_address: "Jl. Sudirman 1",
  issuer_npwp: null,
  issuer_phone: null,
  issuer_email: null,
  bank_name: "BCA",
  bank_account: "123",
  bank_holder: "PT Monexa",
  invoice_prefix: "INV",
  default_due_days: 14,
  footer_note: "",
};

describe("billing profile page", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires the bank details before saving a new profile", async () => {
    actions.getBillingProfileAction.mockResolvedValue(null);
    const user = userEvent.setup();
    renderWithProviders(<BillingProfilePage />);
    await user.type(await screen.findByLabelText("Nama penerbit"), "PT Monexa");
    await user.type(screen.getByLabelText("Alamat"), "Jl. Sudirman 1");
    await user.click(screen.getByRole("combobox", { name: "Bank" }));
    await user.click(await screen.findByRole("option", { name: "Bank lain" }));
    const bank = screen.getByRole("textbox", { name: "Nama bank" });
    await user.type(bank, "x");
    await user.clear(bank);
    expect(await screen.findByText("Nama bank wajib diisi")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  }, 15_000);

  it("picks a listed bank by search and saves its name", async () => {
    actions.getBillingProfileAction.mockResolvedValue(profile);
    actions.putBillingProfileAction.mockResolvedValue({ ok: true, data: profile });
    const user = userEvent.setup();
    renderWithProviders(<BillingProfilePage />);
    const select = await screen.findByRole("combobox", { name: "Bank" });
    await waitFor(() => expect(select).toHaveTextContent("BCA"));
    expect(screen.queryByRole("textbox", { name: "Nama bank" })).not.toBeInTheDocument();
    await user.click(select);
    await user.type(await screen.findByPlaceholderText("Cari bank"), "mandiri");
    await user.click(await screen.findByRole("option", { name: "Mandiri" }));
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() =>
      expect(actions.putBillingProfileAction).toHaveBeenCalledWith({
        ...profile,
        bank_name: "Mandiri",
      })
    );
  });

  it("opens a bank saved before the list as Bank lain with its name", async () => {
    actions.getBillingProfileAction.mockResolvedValue({ ...profile, bank_name: "Bank Lama" });
    renderWithProviders(<BillingProfilePage />);
    const select = await screen.findByRole("combobox", { name: "Bank" });
    await waitFor(() => expect(select).toHaveTextContent("Bank lain"));
    expect(screen.getByRole("textbox", { name: "Nama bank" })).toHaveValue("Bank Lama");
  });

  it("types a bank missing from the list under Bank lain", async () => {
    actions.getBillingProfileAction.mockResolvedValue(profile);
    actions.putBillingProfileAction.mockResolvedValue({ ok: true, data: profile });
    const user = userEvent.setup();
    renderWithProviders(<BillingProfilePage />);
    const select = await screen.findByRole("combobox", { name: "Bank" });
    await waitFor(() => expect(select).toHaveTextContent("BCA"));
    await user.click(select);
    await user.click(await screen.findByRole("option", { name: "Bank lain" }));
    const name = screen.getByRole("textbox", { name: "Nama bank" });
    expect(name).toHaveValue("");
    await user.type(name, "Bank Baru");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.putBillingProfileAction).toHaveBeenCalledWith({
        ...profile,
        bank_name: "Bank Baru",
      })
    );
  });

  it("saves edits with empty optionals as null", async () => {
    actions.getBillingProfileAction.mockResolvedValue(profile);
    actions.putBillingProfileAction.mockResolvedValue({ ok: true, data: profile });
    const user = userEvent.setup();
    renderWithProviders(<BillingProfilePage />);
    const days = await screen.findByLabelText("Jatuh tempo (hari)");
    await waitFor(() => expect(days).toHaveValue("14"));
    await user.clear(days);
    await user.type(days, "30");
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() =>
      expect(actions.putBillingProfileAction).toHaveBeenCalledWith({
        ...profile,
        default_due_days: 30,
      })
    );
    expect(toast.success).toHaveBeenCalledWith("Profil penagihan disimpan");
  });
});
