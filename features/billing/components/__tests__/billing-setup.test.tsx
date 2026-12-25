import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { pickDate } from "@/test-utils/date-picker";
import { renderWithProviders } from "@/test-utils/render";

const actions = { putProjectBillingAction: vi.fn(), applyPresetAction: vi.fn() };
vi.mock("../../actions/billing.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { BillingSetupModal } = await import("../billing-setup-form");

const empty = {
  contract_value: null,
  ppn_enabled: false,
  pph23_enabled: false,
  payment_scheme: null,
  billing: { name: null, address: null, npwp: null, email: null },
  retainer: { amount: null, day: null },
  terms: [],
  invoices: [],
  totals: { contract: 0, billed: 0, received: 0, outstanding: 0 },
  sum_matches: true,
};
const MS = [{ id: "11111111-1111-4111-8111-111111111111", title: "Desain" }];

function renderModal(billing = empty) {
  window.history.replaceState(null, "", "/?tab=pembayaran&modal=billing-setup");
  return renderWithProviders(
    <BillingSetupModal projectId="p1" milestones={MS} billing={billing} />
  );
}

describe("billing setup modal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("previews 30/40/30 of 50 jt as 15/20/15 jt", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.type(await screen.findByLabelText("Nilai kontrak"), "50000000");
    const preview = screen.getByTestId("term-preview");
    expect(within(preview).getAllByText("Rp 15.000.000")).toHaveLength(2);
    expect(within(preview).getByText("Rp 20.000.000")).toBeInTheDocument();
    expect(within(preview).getByText("Pilih tanggal termin")).toBeInTheDocument();
    await pickDate(user, "middle-date-2", 15);
    expect(within(preview).getByText("Total 100%")).toBeInTheDocument();
  });

  it("blocks saving until the percents add up to 100", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.type(await screen.findByLabelText("Nilai kontrak"), "50000000");
    const second = screen.getByLabelText("Persen termin 2");
    await user.clear(second);
    await user.type(second, "39");
    expect(
      within(screen.getByTestId("term-preview")).getByText("Total persentase harus 100%")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("keeps a Termin row per middle term as terms are added and removed", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(await screen.findByRole("button", { name: "Tambah termin" }));
    expect(screen.getByLabelText("Persen termin 4")).toBeInTheDocument();
    expect(screen.getByTestId("middle-date-3")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hapus termin 2" }));
    await user.click(screen.getByRole("button", { name: "Hapus termin 2" }));
    expect(screen.queryByTestId(/middle-date/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hapus termin 2" })).toBeDisabled();
  });

  it("saves a lump sum: settings first, then the scheme", async () => {
    const order: string[] = [];
    actions.putProjectBillingAction.mockImplementation(async () => ({
      ok: true,
      data: order.push("put"),
    }));
    actions.applyPresetAction.mockImplementation(async () => ({
      ok: true,
      data: order.push("preset"),
    }));
    const user = userEvent.setup();
    renderModal();
    await user.click(await screen.findByRole("button", { name: "Lunas sekaligus" }));
    await user.click(screen.getByRole("button", { name: "Di awal proyek" }));
    await user.type(screen.getByLabelText("Nilai kontrak"), "50.000.000");
    await user.type(screen.getByLabelText("Nama di invoice"), "PT Klien");
    await user.click(screen.getByRole("switch", { name: /PPh 23/ }));
    const save = screen.getByRole("button", { name: "Simpan" });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(order).toEqual(["put", "preset"]));
    expect(actions.putProjectBillingAction).toHaveBeenCalledWith("p1", {
      contract_value: 50_000_000,
      ppn_enabled: false,
      pph23_enabled: true,
      billing_name: "PT Klien",
      billing_address: null,
      billing_npwp: null,
      billing_email: null,
    });
    expect(actions.applyPresetAction).toHaveBeenCalledWith("p1", {
      scheme: "lump_sum",
      at: "start",
    });
    await waitFor(() => expect(window.location.search).not.toContain("modal=billing-setup"));
  });

  it("splits per milestone and checks the sum against the contract", async () => {
    const user = userEvent.setup();
    renderModal({ ...empty, contract_value: 10_000_000 } as never);
    await user.click(await screen.findByRole("button", { name: "Per milestone" }));
    await user.type(screen.getByLabelText("Desain"), "9000000");
    expect(
      within(screen.getByTestId("term-preview")).getByText(
        "Total termin harus sama dengan nilai kontrak"
      )
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Desain"), "0");
    await user.clear(screen.getByLabelText("Desain"));
    await user.type(screen.getByLabelText("Desain"), "10000000");
    expect(
      within(screen.getByTestId("term-preview")).getByText("Total Rp 10.000.000")
    ).toBeInTheDocument();
  });

  it("describes a retainer instead of listing terms", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(await screen.findByRole("button", { name: "Retainer bulanan" }));
    await user.type(screen.getByLabelText("Nominal per bulan"), "5000000");
    expect(screen.getByTestId("term-preview")).toHaveTextContent(
      "Draft invoice Rp 5.000.000 dibuat setiap tanggal 1"
    );
  });

  it("keeps a new middle term quiet until it is filled, and bills it on a milestone", async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(await screen.findByRole("button", { name: "Tambah termin" }));
    const row = screen.getByRole("listitem", { name: "Termin 3" });
    expect(within(row).queryByText("Pilih tanggal termin")).not.toBeInTheDocument();
    // The preview still says what is missing.
    expect(within(screen.getByTestId("term-preview")).getByRole("alert")).toBeInTheDocument();
    const trigger = within(row).getByRole("group", { name: "Ditagih saat termin 3" });
    await user.click(within(trigger).getByRole("button", { name: "Milestone" }));
    expect(within(row).getByTestId("middle-milestone-3")).toBeInTheDocument();
    expect(within(row).queryByTestId("middle-date-3")).not.toBeInTheDocument();
  });

  it("says a new scheme only splits what is not billed yet", async () => {
    const term = (over: Record<string, unknown>) => ({
      id: "t1",
      position: 0,
      label: "DP",
      amount: 15_000_000,
      percent: 30,
      trigger: "project_start",
      milestone_id: null,
      due_on: null,
      status: "invoiced",
      invoice_id: null,
      ...over,
    });
    renderModal({
      ...empty,
      contract_value: 50_000_000,
      payment_scheme: "dp_terms",
      terms: [
        term({}),
        term({
          id: "t2",
          position: 1,
          label: "Pelunasan",
          amount: 35_000_000,
          percent: 70,
          status: "scheduled",
          trigger: "project_completed",
        }),
      ],
    } as never);
    const modal = await screen.findByTestId("billing-setup-modal");
    expect(within(modal).getByRole("note")).toHaveTextContent(
      "Sudah ditagih Rp 15.000.000. Skema baru membagi sisa Rp 35.000.000."
    );
  });
});
