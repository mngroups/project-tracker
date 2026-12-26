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
  setInvoicePph23Action: vi.fn(),
  rotatePayLinkAction: vi.fn(),
  markSlipReceivedAction: vi.fn(),
  unmarkSlipAction: vi.fn(),
};
vi.mock("../../actions/billing.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));
const attachments = {
  presignAttachmentAction: vi.fn(),
  commitAttachmentAction: vi.fn(),
  listAttachmentsAction: vi.fn(),
  getDownloadUrlAction: vi.fn(),
  deleteAttachmentAction: vi.fn(),
};
vi.mock("@/features/project-detail/actions/attachments.actions", () => attachments);
const transport = vi.fn(async () => {});
vi.mock("@mono/hooks/upload", async (original) => {
  const real = await original<typeof import("@mono/hooks/upload")>();
  return {
    ...real,
    useUploadQueue: (opts: Parameters<typeof real.useUploadQueue>[0]) =>
      real.useUploadQueue({ ...opts, transport }),
  };
});

/** The DS previewer renders with pdf.js; the stub shows what it was given. */
vi.mock("@mono/ui/file-previewer", () => ({
  FilePreviewer: ({
    open,
    title,
    files,
  }: {
    open: boolean;
    title?: string;
    files?: { name: string; url: string; mimeType?: string }[];
  }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        {files?.map((f) => (
          <a key={f.url} href={f.url} data-mime={f.mimeType}>
            {f.name}
          </a>
        ))}
      </div>
    ) : null,
}));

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
  pph23_enabled: false,
  pph23_expected: 0,
  amount_due: 22_199_999,
  pay_url: null,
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

const payment = (over: Record<string, unknown> = {}) => ({
  id: "pay1",
  paid_on: "2026-12-08",
  amount_received: 1_000_000,
  pph23_withheld: 0,
  reference: "TRF",
  recorded_by_name: "Sari",
  source: "manual",
  deleted: false,
  delete_reason: null,
  pph23_slip_received: false,
  pph23_slip_attachment_id: null,
  ...over,
});
const midtrans = (over: Record<string, unknown> = {}) =>
  payment({ source: "midtrans", recorded_by_name: "Midtrans", ...over });
const PAY_URL = "https://pt.example.com/bayar/tok";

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
    actions.updateInvoiceAction.mockResolvedValue({ ok: true, data: invoice() });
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
    actions.issueInvoiceAction.mockResolvedValue({ ok: true, data: issued() });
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
    actions.addPaymentAction.mockResolvedValue({ ok: true, data: issued({ status: "paid" }) });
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
        payments: [payment()],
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

  it("previews a clean draft's PDF inside the app", async () => {
    actions.getInvoiceAction.mockResolvedValue(invoice());
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: "Pratinjau PDF" }));
    // pdf.js renders the route itself: Chrome's own viewer sized itself while the modal
    // animated in and showed only a strip of the page.
    const dialog = await screen.findByRole("dialog", { name: "Pratinjau PDF" });
    const file = within(dialog).getByRole("link", { name: "Draft invoice.pdf" });
    expect(file.getAttribute("href")).toMatch(/^\/invoices\/i1\/pdf\?v=\d+$/);
    expect(file).toHaveAttribute("data-mime", "application/pdf");
    expect(actions.updateInvoiceAction).not.toHaveBeenCalled();
  });

  it("saves pending draft edits before previewing", async () => {
    actions.getInvoiceAction.mockResolvedValue(invoice());
    actions.updateInvoiceAction.mockResolvedValue({ ok: true, data: invoice() });
    const user = userEvent.setup();
    renderModal(TEAM);
    const qty = await screen.findByLabelText("Jumlah 1");
    await user.clear(qty);
    await user.type(qty, "2");
    await user.click(screen.getByRole("button", { name: "Pratinjau PDF" }));
    await waitFor(() => expect(actions.updateInvoiceAction).toHaveBeenCalled());
    expect(await screen.findByRole("dialog", { name: "Pratinjau PDF" })).toBeInTheDocument();
  });

  it("previews an issued invoice, for a client too", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued());
    const user = userEvent.setup();
    renderModal(CLIENT);
    await user.click(await screen.findByRole("button", { name: "Pratinjau" }));
    const dialog = await screen.findByRole("dialog", { name: "Pratinjau PDF" });
    expect(within(dialog).getByRole("link", { name: "INV-2026-12-0002.pdf" })).toBeInTheDocument();
  });

  it("copy writes pay_url to the clipboard", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued({ pay_url: PAY_URL }));
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: "Salin link bayar" }));
    expect(write).toHaveBeenCalledWith(PAY_URL);
  });

  it("rotate asks to confirm", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued({ pay_url: PAY_URL }));
    actions.rotatePayLinkAction.mockResolvedValue({ ok: true, data: issued() });
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: "Buat ulang link" }));
    const confirm = await screen.findByTestId("pay-link-rotate-confirm");
    expect(actions.rotatePayLinkAction).not.toHaveBeenCalled();
    await user.click(within(confirm).getByRole("button", { name: "Buat ulang link" }));
    await waitFor(() => expect(actions.rotatePayLinkAction).toHaveBeenCalledWith("i1"));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Link bayar dibuat ulang"));
  });

  it("shows no pay link controls without pay_url", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued());
    renderModal(TEAM);
    await screen.findByRole("button", { name: "Catat pembayaran" });
    expect(screen.queryByRole("button", { name: "Salin link bayar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buat ulang link" })).not.toBeInTheDocument();
  });

  it("client sees Bayar only with pay_url", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued({ pay_url: PAY_URL }));
    const first = renderModal(CLIENT);
    expect(await screen.findByRole("link", { name: "Bayar online" })).toHaveAttribute(
      "href",
      PAY_URL
    );
    expect(screen.queryByRole("button", { name: "Salin link bayar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    first.unmount();

    actions.getInvoiceAction.mockResolvedValue(issued());
    renderModal(CLIENT);
    await screen.findByRole("link", { name: "Unduh PDF" });
    expect(screen.queryByRole("link", { name: "Bayar online" })).not.toBeInTheDocument();
  });

  it("toggles PPh 23 on an issued invoice without payments", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued());
    actions.setInvoicePph23Action.mockResolvedValue({ ok: true, data: issued() });
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("switch", { name: /PPh 23/ }));
    await waitFor(() => expect(actions.setInvoicePph23Action).toHaveBeenCalledWith("i1", true));
  });

  it("PPh switch hidden once a payment exists", async () => {
    actions.getInvoiceAction.mockResolvedValue(
      issued({ status: "partially_paid", payments: [payment()] })
    );
    renderModal(TEAM);
    await screen.findByRole("list", { name: "Pembayaran" });
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("shows a deleted Midtrans payment with its reason and lets the invoice be voided", async () => {
    actions.getInvoiceAction.mockResolvedValue(
      issued({
        payments: [midtrans({ deleted: true, delete_reason: "Dobel bayar", pph23_withheld: 1 })],
      })
    );
    renderModal(TEAM);
    const list = await screen.findByRole("list", { name: "Pembayaran" });
    expect(within(list).getByText("Midtrans")).toBeInTheDocument();
    expect(within(list).getByText("Dihapus: Dobel bayar")).toBeInTheDocument();
    expect(within(list).queryByRole("button")).not.toBeInTheDocument();
    expect(within(list).queryByText("Bukti potong belum diterima")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batalkan invoice" })).toBeEnabled();
    expect(screen.getByRole("switch", { name: /PPh 23/ })).toBeInTheDocument();
  });

  // The API records a payment that arrives after the void and asks staff to remove it.
  it("lets staff remove a late payment on a void invoice, and nothing else", async () => {
    actions.getInvoiceAction.mockResolvedValue(
      issued({ status: "void", payments: [midtrans({ pph23_withheld: 400_000 })] })
    );
    actions.removePaymentAction.mockResolvedValue({ ok: true, data: issued({ status: "void" }) });
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: /^Hapus pembayaran / }));
    expect(screen.getByRole("button", { name: "Tandai diterima", hidden: true })).toBeVisible();
    const modal = await screen.findByTestId("delete-payment-modal");
    await user.type(within(modal).getByLabelText("Alasan"), "Dana dikembalikan");
    await user.click(within(modal).getByRole("button", { name: "Hapus" }));
    await waitFor(() =>
      expect(actions.removePaymentAction).toHaveBeenCalledWith("i1", "pay1", "Dana dikembalikan")
    );
    for (const name of ["Catat pembayaran", "Batalkan invoice", "Pratinjau"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("shows no payment section on a void invoice without payments, or to a client", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued({ status: "void" }));
    const first = renderModal(TEAM);
    await screen.findByTestId("invoice-totals");
    expect(screen.queryByRole("heading", { name: "Pembayaran" })).not.toBeInTheDocument();
    first.unmount();

    actions.getInvoiceAction.mockResolvedValue(issued({ status: "void", payments: [midtrans()] }));
    renderModal(CLIENT);
    await screen.findByTestId("invoice-totals");
    expect(screen.queryByRole("list", { name: "Pembayaran" })).not.toBeInTheDocument();
  });

  it("deletes a manual payment without asking for a reason", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued({ payments: [payment()] }));
    actions.removePaymentAction.mockResolvedValue({ ok: true, data: issued() });
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: /^Hapus pembayaran / }));
    await waitFor(() =>
      expect(actions.removePaymentAction).toHaveBeenCalledWith("i1", "pay1", undefined)
    );
  });

  it("Midtrans delete requires a reason", async () => {
    actions.getInvoiceAction.mockResolvedValue(issued({ payments: [midtrans()] }));
    actions.removePaymentAction.mockResolvedValue({ ok: true, data: issued() });
    const user = userEvent.setup();
    renderModal(TEAM);
    await user.click(await screen.findByRole("button", { name: /^Hapus pembayaran / }));
    const modal = await screen.findByTestId("delete-payment-modal");
    await user.click(within(modal).getByRole("button", { name: "Hapus" }));
    expect(await within(modal).findByText("Alasan wajib diisi")).toBeInTheDocument();
    expect(actions.removePaymentAction).not.toHaveBeenCalled();
    const reason = within(modal).getByLabelText("Alasan");
    expect(reason).toHaveAttribute("maxlength", "300");
    await user.type(reason, "  Dana dikembalikan  ");
    await user.click(within(modal).getByRole("button", { name: "Hapus" }));
    await waitFor(() =>
      expect(actions.removePaymentAction).toHaveBeenCalledWith("i1", "pay1", "Dana dikembalikan")
    );
  });

  it("marks a slip received without a file", async () => {
    actions.getInvoiceAction.mockResolvedValue(
      issued({ status: "partially_paid", payments: [payment({ pph23_withheld: 400_000 })] })
    );
    actions.markSlipReceivedAction.mockResolvedValue({ ok: true, data: issued() });
    const user = userEvent.setup();
    renderModal(TEAM);
    expect(await screen.findByText("Bukti potong belum diterima")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tandai diterima" }));
    const modal = await screen.findByTestId("slip-modal");
    await user.click(within(modal).getByRole("button", { name: "Tandai diterima" }));
    await waitFor(() =>
      expect(actions.markSlipReceivedAction).toHaveBeenCalledWith("i1", "pay1", undefined)
    );
    expect(attachments.commitAttachmentAction).not.toHaveBeenCalled();
  });

  it("uploads the slip file as an internal attachment and links it", async () => {
    actions.getInvoiceAction.mockResolvedValue(
      issued({ status: "partially_paid", payments: [payment({ pph23_withheld: 400_000 })] })
    );
    actions.markSlipReceivedAction.mockResolvedValue({ ok: true, data: issued() });
    attachments.presignAttachmentAction.mockResolvedValue({
      ok: true,
      data: { uploadId: "u1", url: "https://s3", fields: {}, s3_key: "k/bukti.pdf" },
    });
    attachments.commitAttachmentAction.mockResolvedValue({ id: "att1" });
    const user = userEvent.setup();
    renderModal([...TEAM, "project.attachment:upload", "project.internal:view"]);
    await user.click(await screen.findByRole("button", { name: "Tandai diterima" }));
    const modal = await screen.findByTestId("slip-modal");
    const input = modal.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, new File(["x"], "bukti.pdf", { type: "application/pdf" }));
    await user.click(within(modal).getByRole("button", { name: "Tandai diterima" }));
    await waitFor(() =>
      expect(actions.markSlipReceivedAction).toHaveBeenCalledWith("i1", "pay1", "att1")
    );
    expect(attachments.commitAttachmentAction).toHaveBeenCalledWith("p1", {
      upload_uuid: "u1",
      s3_key: "k/bukti.pdf",
      file_name: "bukti.pdf",
      is_internal: true,
    });
  });

  it("can undo a received slip", async () => {
    actions.getInvoiceAction.mockResolvedValue(
      issued({
        status: "partially_paid",
        payments: [payment({ pph23_withheld: 400_000, pph23_slip_received: true })],
      })
    );
    actions.unmarkSlipAction.mockResolvedValue({ ok: true, data: issued() });
    const user = userEvent.setup();
    renderModal(TEAM);
    expect(await screen.findByText("Bukti potong diterima")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Batalkan tanda" }));
    await waitFor(() => expect(actions.unmarkSlipAction).toHaveBeenCalledWith("i1", "pay1"));
  });
});
