import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = {
  getPaymentGatewayAction: vi.fn(),
  putPaymentGatewayAction: vi.fn(),
  disconnectPaymentGatewayAction: vi.fn(),
};
vi.mock("../../actions/billing.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

const { MidtransSettings } = await import("../midtrans-settings");

const off = {
  connected: false,
  enabled: true,
  mode: null,
  client_key: null,
  connected_at: null,
  webhook_url: null,
};
const on = {
  ...off,
  connected: true,
  mode: "sandbox",
  client_key: "SB-Mid-client-1",
  connected_at: "2026-12-25T01:00:00.000Z",
  webhook_url: "https://api.example.com/v1/webhooks/midtrans/abc",
};

const fill = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText("Server Key"), "SB-Mid-server-1");
  await user.type(screen.getByLabelText("Signature Key"), "sig-1");
  await user.type(screen.getByLabelText("Client Key"), "SB-Mid-client-1");
};

describe("Midtrans settings", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["connecting", off, "Hubungkan"],
    ["replacing keys", on, "Ganti kunci"],
  ])("secret fields are cleared after save (%s)", async (_case, before, label) => {
    actions.getPaymentGatewayAction.mockResolvedValueOnce(before).mockResolvedValue(on);
    actions.putPaymentGatewayAction.mockResolvedValue({ ok: true, data: on });
    const user = userEvent.setup();
    renderWithProviders(<MidtransSettings />);
    await screen.findByLabelText("Server Key");
    await user.clear(screen.getByLabelText("Client Key"));
    await fill(user);
    const save = screen.getByRole("button", { name: label });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() =>
      expect(actions.putPaymentGatewayAction).toHaveBeenCalledWith({
        server_key: "SB-Mid-server-1",
        signature_key: "sig-1",
        client_key: "SB-Mid-client-1",
      })
    );
    await waitFor(() => expect(screen.getByLabelText("Server Key")).toHaveValue(""));
    expect(screen.getByLabelText("Signature Key")).toHaveValue("");
    expect(toast.success).toHaveBeenCalledWith("Akun Midtrans disimpan");
  });

  it("shows the mode and webhook URL, and never prefills secrets", async () => {
    actions.getPaymentGatewayAction.mockResolvedValue(on);
    renderWithProviders(<MidtransSettings />);
    expect(await screen.findByText("Terhubung")).toBeInTheDocument();
    expect(screen.getByText("Mode uji")).toBeInTheDocument();
    expect(screen.getByText("MODE UJI — tidak ada uang sungguhan")).toBeInTheDocument();
    expect(screen.getByText(on.webhook_url)).toBeInTheDocument();
    expect(screen.getByLabelText("Server Key")).toHaveValue("");
    expect(screen.getByLabelText("Server Key")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Signature Key")).toHaveAttribute("type", "password");
  });

  it("asks before disconnecting", async () => {
    actions.getPaymentGatewayAction.mockResolvedValue({ ...on, mode: "production" });
    actions.disconnectPaymentGatewayAction.mockResolvedValue({ ok: true, data: off });
    const user = userEvent.setup();
    renderWithProviders(<MidtransSettings />);
    expect(await screen.findByText("Produksi")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Putuskan" }));
    const confirm = await screen.findByTestId("gateway-disconnect-confirm");
    expect(actions.disconnectPaymentGatewayAction).not.toHaveBeenCalled();
    await user.click(within(confirm).getByRole("button", { name: "Putuskan" }));
    await waitFor(() => expect(actions.disconnectPaymentGatewayAction).toHaveBeenCalled());
  });

  it("says online payments are not enabled and offers no form", async () => {
    actions.getPaymentGatewayAction.mockResolvedValue({ ...off, enabled: false });
    renderWithProviders(<MidtransSettings />);
    expect(await screen.findByText("Pembayaran online belum diaktifkan")).toBeInTheDocument();
    expect(screen.queryByLabelText("Server Key")).not.toBeInTheDocument();
  });

  it("shows the API's refusal and keeps what was typed", async () => {
    actions.getPaymentGatewayAction.mockResolvedValue(off);
    actions.putPaymentGatewayAction.mockResolvedValue({
      ok: false,
      error: { message: "Pembayaran online belum diaktifkan", status: 503 },
    });
    const user = userEvent.setup();
    renderWithProviders(<MidtransSettings />);
    await screen.findByText("Belum terhubung");
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Hubungkan" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Pembayaran online belum diaktifkan")
    );
    expect(screen.getByLabelText("Server Key")).toHaveValue("SB-Mid-server-1");
  });

  it("offers a retry when the status cannot load", async () => {
    actions.getPaymentGatewayAction.mockRejectedValue(new Error("x"));
    renderWithProviders(<MidtransSettings />);
    expect(await screen.findByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
  });
});
