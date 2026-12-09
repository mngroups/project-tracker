import { PermissionsProvider } from "@mono/auth/react";
import { UiConfigProvider } from "@mono/ui";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = {
  getProjectBillingAction: vi.fn(),
  draftInvoiceAction: vi.fn(),
  getInvoiceAction: vi.fn(),
};
vi.mock("../../actions/billing.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

const { BillingTab } = await import("../billing-tab");

const term = (over: Record<string, unknown> = {}) => ({
  id: "t1",
  position: 0,
  label: "DP",
  amount: 15_000_000,
  percent: 30,
  trigger: "project_start",
  milestone_id: null,
  due_on: null,
  period: null,
  status: "paid",
  invoice_id: "i1",
  ...over,
});
const invoice = (over: Record<string, unknown> = {}) => ({
  id: "i1",
  number: "INV/2026/12/0001",
  status: "paid",
  term_id: "t1",
  issue_date: "2026-12-01",
  due_date: "2026-12-15",
  total: 16_650_000,
  settled: 16_650_000,
  ...over,
});
const billing = (over: Record<string, unknown> = {}) => ({
  contract_value: 50_000_000,
  ppn_enabled: true,
  payment_scheme: "dp_terms",
  billing: { name: "PT Klien", address: null, npwp: null, email: null },
  retainer: { amount: null, day: null },
  terms: [
    term(),
    term({
      id: "t2",
      position: 1,
      label: "Termin 2",
      amount: 20_000_000,
      trigger: "manual",
      status: "scheduled",
      invoice_id: null,
    }),
    term({
      id: "t3",
      position: 2,
      label: "Pelunasan",
      amount: 15_000_000,
      trigger: "project_completed",
      status: "scheduled",
      invoice_id: null,
    }),
  ],
  invoices: [invoice()],
  totals: {
    contract: 50_000_000,
    billed: 16_650_000,
    received: 16_650_000,
    outstanding: 38_850_000,
  },
  sum_matches: true,
  ...over,
});

const project = { id: "p1", milestones: [{ id: "m1", title: "Desain" }] } as never;
const TEAM = ["project:view", "project.billing:manage"];
const CLIENT = ["project:view"];

function renderTab(permissions: string[]) {
  return renderWithProviders(
    <UiConfigProvider mobileNavV2>
      <PermissionsProvider permissions={permissions}>
        <BillingTab project={project} />
      </PermissionsProvider>
    </UiConfigProvider>
  );
}

describe("billing tab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/?tab=pembayaran");
    actions.getProjectBillingAction.mockResolvedValue(billing());
  });

  it("shows the contract totals in rupiah", async () => {
    renderTab(TEAM);
    const tiles = await screen.findByTestId("billing-tiles");
    expect(within(tiles).getByText("Rp 50.000.000")).toBeInTheDocument();
    expect(within(tiles).getAllByText("Rp 16.650.000")).toHaveLength(2);
    expect(within(tiles).getByText("Rp 38.850.000")).toBeInTheDocument();
    // Issued but unpaid, not what is left of the contract.
    expect(within(tiles).getByText("Belum dibayar")).toBeInTheDocument();
  });

  it("numbers the terms from 1 although the API counts from 0", async () => {
    renderTab(TEAM);
    const row = (await screen.findByText("Termin 2")).closest("tr");
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getAllByRole("cell")[0]).toHaveTextContent(/^2$/);
  });

  it("lets the team draft an invoice for a manual term", async () => {
    actions.draftInvoiceAction.mockResolvedValue({ ok: true, data: { id: "i2" } });
    actions.getInvoiceAction.mockReturnValue(new Promise(() => {}));
    renderTab(TEAM);
    const button = await screen.findByRole("button", { name: "Buat invoice Termin 2" });
    await userEvent.click(button);
    expect(actions.draftInvoiceAction).toHaveBeenCalledWith("p1", "t2");
    // The new draft opens for review.
    await waitFor(() => expect(window.location.search).toContain("modal=invoice&target=i2"));
    // A completion term waits for its trigger.
    expect(
      screen.queryByRole("button", { name: "Buat invoice Pelunasan" })
    ).not.toBeInTheDocument();
  });

  it("gives a client no term actions", async () => {
    renderTab(CLIENT);
    await screen.findByTestId("billing-tiles");
    expect(screen.queryByRole("button", { name: /Buat invoice/ })).not.toBeInTheDocument();
  });

  it("warns when the terms do not add up to the contract", async () => {
    actions.getProjectBillingAction.mockResolvedValue(billing({ sum_matches: false }));
    renderTab(TEAM);
    expect(
      await screen.findByText("Total termin belum sama dengan nilai kontrak")
    ).toBeInTheDocument();
  });

  it("opens an invoice's detail from its term", async () => {
    actions.getInvoiceAction.mockReturnValue(new Promise(() => {}));
    renderTab(TEAM);
    await userEvent.click(await screen.findByRole("button", { name: "Lihat detail DP" }));
    expect(window.location.search).toContain("modal=invoice&target=i1");
    expect(await screen.findByTestId("invoice-modal")).toBeInTheDocument();
  });

  it("links each invoice to its PDF", async () => {
    renderTab(CLIENT);
    const link = await screen.findByRole("link", { name: "Unduh PDF INV/2026/12/0001" });
    expect(link).toHaveAttribute("href", "/invoices/i1/pdf");
  });

  it("offers setup to the team when there is no scheme yet", async () => {
    actions.getProjectBillingAction.mockResolvedValue(
      billing({ contract_value: null, payment_scheme: null, terms: [], invoices: [] })
    );
    renderTab(TEAM);
    expect(await screen.findByText("Belum ada skema pembayaran")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Atur pembayaran" }));
    expect(window.location.search).toContain("modal=billing-setup");
    expect(await screen.findByTestId("billing-setup-modal")).toBeInTheDocument();
  });

  it("shows a client the empty state without the setup button", async () => {
    actions.getProjectBillingAction.mockResolvedValue(
      billing({ contract_value: null, payment_scheme: null, terms: [], invoices: [] })
    );
    renderTab(CLIENT);
    expect(await screen.findByText("Belum ada skema pembayaran")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Atur pembayaran" })).not.toBeInTheDocument();
  });
});
