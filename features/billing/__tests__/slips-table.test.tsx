import { isRouteAllowed } from "@mono/auth";
import { PermissionsProvider } from "@mono/auth/react";
import { filterAppShellMenu, UiConfigProvider } from "@mono/ui";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MENU_ITEMS } from "@/features/app-shell/constants/menu-items";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";
import { renderWithProviders } from "@/test-utils/render";

const actions = {
  listSlipsAction: vi.fn(),
  getInvoiceAction: vi.fn(),
  markSlipReceivedAction: vi.fn(),
  unmarkSlipAction: vi.fn(),
};
vi.mock("../actions/billing.actions", () => actions);
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/project-detail/actions/attachments.actions", () => ({
  presignAttachmentAction: vi.fn(),
  commitAttachmentAction: vi.fn(),
}));
vi.mock("@mono/ui/file-previewer", () => ({ FilePreviewer: () => null }));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { SlipsTable } = await import("../components/slips-table");

const slip = (over: Record<string, unknown> = {}) => ({
  payment_id: "p1",
  invoice_id: "i1",
  invoice_number: "INV/2026/001",
  project_id: "pr1",
  project_name: "Toko Kopi",
  project_archived: false,
  client_name: "PT Sinar",
  pph23_withheld: 200_000,
  paid_on: "2026-12-03",
  source: "midtrans",
  received: false,
  attachment_id: null,
  ...over,
});
const list = (items: unknown[], total = items.length, page = 1) => ({ items, total, page });

const lastParams = () => actions.listSlipsAction.mock.lastCall?.[0];

function renderPage() {
  return renderWithProviders(
    <UiConfigProvider>
      <PermissionsProvider permissions={["project.billing:manage"]} routes={ROUTE_PERMISSIONS}>
        <SlipsTable />
      </PermissionsProvider>
    </UiConfigProvider>
  );
}

describe("SlipsTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    actions.listSlipsAction.mockResolvedValue(list([slip()]));
  });

  it("lists missing slips with formatted rupiah", async () => {
    renderPage();
    const row = (await screen.findByText("PT Sinar")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Toko Kopi")).toBeInTheDocument();
    expect(within(row).getByText("INV/2026/001")).toBeInTheDocument();
    expect(within(row).getByText("Rp 200.000")).toBeInTheDocument();
    expect(within(row).getByText("3 Des 2026")).toBeInTheDocument();
    expect(within(row).getByText("Midtrans")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Tandai diterima" })).toBeInTheDocument();
    expect(lastParams()).toEqual({ status: "missing", page: 1 });
  });

  it("filter switches to all", async () => {
    renderPage();
    await screen.findByText("PT Sinar");
    actions.listSlipsAction.mockResolvedValue(
      list([slip({ received: true, source: "manual", client_name: "CV Lama" })])
    );
    await userEvent.click(screen.getByRole("tab", { name: "Semua" }));
    const row = (await screen.findByText("CV Lama")).closest("tr") as HTMLElement;
    expect(lastParams()).toEqual({ status: "all", page: 1 });
    expect(within(row).getByText("Manual")).toBeInTheDocument();
    expect(within(row).getByText("Bukti potong diterima")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Batalkan tanda" })).toBeInTheDocument();
  });

  it("mark received removes the row from the missing view", async () => {
    actions.markSlipReceivedAction.mockImplementation(async () => {
      actions.listSlipsAction.mockResolvedValue(list([]));
      return { ok: true, data: {} };
    });
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Tandai diterima" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Tandai diterima" })
    );
    await waitFor(() => expect(screen.queryByText("PT Sinar")).not.toBeInTheDocument());
    expect(actions.markSlipReceivedAction).toHaveBeenCalledWith("i1", "p1", undefined);
    expect(screen.getByText("Semua bukti potong sudah diterima")).toBeInTheDocument();
  });

  it("filters by month range", async () => {
    vi.setSystemTime(new Date("2026-12-25T10:00:00+07:00"));
    renderPage();
    await screen.findByText("PT Sinar");
    await userEvent.click(screen.getByRole("combobox", { name: /Dari bulan/ }));
    await userEvent.click(screen.getByRole("option", { name: "Okt 2026" }));
    await waitFor(() =>
      expect(lastParams()).toEqual({ status: "missing", page: 1, from: "2026-10" })
    );
    await userEvent.click(screen.getByRole("combobox", { name: /Sampai bulan/ }));
    // A range can't end before it starts.
    expect(screen.queryByRole("option", { name: "Sep 2026" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "Nov 2026" }));
    await waitFor(() =>
      expect(lastParams()).toEqual({ status: "missing", page: 1, from: "2026-10", to: "2026-11" })
    );
    await userEvent.click(screen.getByRole("combobox", { name: /Dari bulan/ }));
    expect(screen.queryByRole("option", { name: "Des 2026" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "Semua bulan" }));
    await waitFor(() =>
      expect(lastParams()).toEqual({ status: "missing", page: 1, to: "2026-11" })
    );
    vi.useRealTimers();
  });

  it("opens the invoice modal from Lihat detail", async () => {
    actions.getInvoiceAction.mockReturnValue(new Promise(() => {}));
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Lihat detail INV/2026/001" }));
    expect(await screen.findByTestId("invoice-loading")).toBeInTheDocument();
    expect(actions.getInvoiceAction).toHaveBeenCalledWith("i1");
  });

  it("cannot open an archived project's invoice, but can still mark it, without a file", async () => {
    actions.listSlipsAction.mockResolvedValue(
      list([slip({ project_archived: true, invoice_number: null })])
    );
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Tandai diterima" }));
    expect(screen.queryByRole("button", { name: /Lihat detail/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("slip-dropzone")).not.toBeInTheDocument();
  });

  it("pages through, and steps back when the last page empties", async () => {
    actions.listSlipsAction.mockImplementation(async ({ page }: { page: number }) =>
      page === 1 ? list([slip()], 51) : list([slip({ client_name: "PT Kedua" })], 51, 2)
    );
    actions.markSlipReceivedAction.mockImplementation(async () => {
      actions.listSlipsAction.mockImplementation(async ({ page }: { page: number }) =>
        page === 1 ? list([slip()], 50) : list([], 50, 2)
      );
      return { ok: true, data: {} };
    });
    renderPage();
    await screen.findByText("PT Sinar");
    await userEvent.click(screen.getByRole("button", { name: "2" }));
    await screen.findByText("PT Kedua");
    await userEvent.click(screen.getByRole("button", { name: "Tandai diterima" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Tandai diterima" })
    );
    await screen.findByText("PT Sinar");
    expect(lastParams()).toEqual({ status: "missing", page: 1 });
  });

  it("shows cards on mobile", async () => {
    mobile = true;
    renderPage();
    expect(await screen.findByText("PT Sinar")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Rp 200.000")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat detail INV/2026/001" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tandai diterima" })).toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    actions.listSlipsAction.mockRejectedValueOnce(new Error("x"));
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("PT Sinar")).toBeInTheDocument();
  });

  it("nav item hidden without billing permission", () => {
    const hrefs = (permissions: string[]) =>
      filterAppShellMenu(MENU_ITEMS, (path) =>
        isRouteAllowed(ROUTE_PERMISSIONS, path, new Set(permissions))
      ).map((entry) => ("href" in entry ? entry.href : entry.id));
    expect(hrefs(["project:view"])).not.toContain("/penagihan/bukti-potong");
    expect(hrefs(["project:view", "project.billing:manage"])).toContain("/penagihan/bukti-potong");
  });
});
