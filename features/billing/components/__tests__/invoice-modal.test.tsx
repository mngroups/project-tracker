import { PermissionsProvider } from "@mono/auth/react";
import { UiConfigProvider } from "@mono/ui";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = {
  getInvoiceAction: vi.fn(),
  updateInvoiceAction: vi.fn(),
  issueInvoiceAction: vi.fn(),
  voidInvoiceAction: vi.fn(),
  addPaymentAction: vi.fn(),
  removePaymentAction: vi.fn(),
};
vi.mock("../../actions/billing.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { InvoiceModal } = await import("../invoice-modal");

const invoice = (over: Record<string, unknown> = {}) => ({
  id: "i1",
  number: null,
  status: "draft",
  term_id: "t2",
  issue_date: null,
  due_date: null,
  total: 22_199_999,
  settled: 0,
  project_id: "p1",
  subtotal: 20_000_000,
  dpp: 18_333_333,
  ppn: 2_199_999,
  ppn_enabled: true,
  notes: "",
  items: [
    { id: "x1", description: "Termin 2", qty: 1, unit_price: 20_000_000, amount: 20_000_000 },
  ],
  payments: [],
  snapshot: null,
  ...over,
});
const issued = (over: Record<string, unknown> = {}) =>
  invoice({
    number: "INV/2026/12/0002",
    status: "issued",
    issue_date: "2026-12-07",
    due_date: "2026-12-21",
    ...over,
  });

const TEAM = ["project:view", "project.billing:manage"];
const CLIENT = ["project:view"];

function renderModal(permissions: string[]) {
  window.history.replaceState(null, "", "/?tab=pembayaran&modal=invoice&target=i1");
  return renderWithProviders(
    <UiConfigProvider mobileNavV2>
      <PermissionsProvider permissions={permissions}>
        <InvoiceModal projectId="p1" />
      </PermissionsProvider>
    </UiConfigProvider>
  );
}

describe("invoice modal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("recomputes the totals with PPN as the draft's items change", async () => {
    actions.getInvoiceAction.mockResolvedValue(invoice());
    const user = userEvent.setup();
    renderModal(TEAM);
    const totals = await screen.findByTestId("invoice-totals");
    expect(within(totals).getByText("Rp 22.199.999")).toBeInTheDocument();
    const price = screen.getByLabelText("Harga satuan 1");
    await user.clear(price);
    await user.type(price, "10000000");
    expect(within(totals).getByText("Rp 11.099.999")).toBeInTheDocument();
  });

  it("saves the draft's items as whole rupiah", async () => {
    actions.getInvoiceAction.mockResolvedValue(invoice());
    actions.updateInvoiceAction.mockResolvedValue(invoice());
    const user = userEvent.setup();
    renderModal(TEAM);
    const qty = await screen.findByLabelText("Jumlah 1");
    await user.clear(qty);
    await user.type(qty, "2");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateInvoiceAction).toHaveBeenCalledWith("i1", {
        items: [{ description: "Termin 2", qty: 2, unit_price: 20_000_000 }],
        notes: "",
        issue_date: null,
        due_date: null,
      })
    );
  });

  it("issues the draft after confirmation and closes", async () => {
    actions.getInvoiceAction.mockResolvedValue(invoice());
    actions.issueInvoiceAction.mockResolvedValue(issued());
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: "Terbitkan" }));
    const confirm = await screen.findByTestId("invoice-issue-confirm");
    await user.click(within(confirm).getByRole("button", { name: "Terbitkan" }));
    await waitFor(() => expect(actions.issueInvoiceAction).toHaveBeenCalledWith("i1", undefined));
    await waitFor(() => expect(window.location.search).not.toContain("modal=invoice"));
  });

  it("fills PPh 23 at 2% of the subtotal and records the payment", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued());
    actions.addPaymentAction.mockResolvedValue(issued({ status: "paid" }));
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: "Catat pembayaran" }));
    await user.click(screen.getByRole("button", { name: "Hitung 2%" }));
    expect(screen.getByLabelText("PPh 23 dipotong")).toHaveValue("400.000");
    await user.type(screen.getByLabelText("Diterima"), "21799999");
    await user.type(screen.getByLabelText("Referensi"), "TRF-01");
    await user.click(screen.getByRole("button", { name: "Simpan pembayaran" }));
    await waitFor(() =>
      expect(actions.addPaymentAction).toHaveBeenCalledWith("i1", {
        paid_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        amount_received: 21_799_999,
        pph23_withheld: 400_000,
        reference: "TRF-01",
      })
    );
  });

  it("keeps void off once a payment is recorded", async () => {
    actions.getInvoiceAction.mockResolvedValue(
      issued({
        status: "partially_paid",
        settled: 1_000_000,
        payments: [
          {
            id: "pay1",
            paid_on: "2026-12-08",
            amount_received: 1_000_000,
            pph23_withheld: 0,
            reference: "TRF",
            recorded_by_name: "Sari",
          },
        ],
      })
    );
    renderModal(TEAM);
    expect(await screen.findByRole("button", { name: "Batalkan invoice" })).toBeDisabled();
    expect(
      screen.getByText("Hapus pembayaran dulu untuk membatalkan invoice.")
    ).toBeInTheDocument();
  });

  it("gives a client a read-only invoice with its PDF", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued());
    renderModal(CLIENT);
    const link = await screen.findByRole("link", { name: "Unduh PDF" });
    expect(link).toHaveAttribute("href", "/invoices/i1/pdf");
    expect(screen.queryByRole("button", { name: "Catat pembayaran" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Batalkan invoice" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Simpan" })).not.toBeInTheDocument();
  });
});
