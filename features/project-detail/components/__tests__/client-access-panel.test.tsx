import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const listMembersAction = vi.fn();
const addMemberAction = vi.fn();
const removeMemberAction = vi.fn();
vi.mock("../../actions/members.actions", () => ({
  listMembersAction,
  addMemberAction,
  removeMemberAction,
}));
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

const { ClientAccessPanel } = await import("../client-access-panel");

const member = {
  user_id: "u1",
  name: "Budi Santoso",
  email: "budi@klien.id",
  added_at: "2026-11-05T03:00:00Z",
};
const render = (permissions = ["project:manage"]) =>
  renderWithProviders(
    <PermissionsProvider permissions={permissions} routes={{}}>
      <ClientAccessPanel projectId="p1" />
    </PermissionsProvider>
  );

describe("ClientAccessPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listMembersAction.mockResolvedValue([member]);
  });

  it("lists clients with their email and added date", async () => {
    render();
    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
    expect(screen.getByText("budi@klien.id")).toBeInTheDocument();
    expect(screen.getByText("Ditambahkan 5 Nov 2026")).toBeInTheDocument();
    expect(listMembersAction).toHaveBeenCalledWith("p1");
  });

  it("renders nothing, and loads nothing, without project:manage", () => {
    render(["project:view"]);
    expect(screen.queryByText("Akses klien")).toBeNull();
    expect(listMembersAction).not.toHaveBeenCalled();
  });

  it("explains the empty state and a load failure", async () => {
    listMembersAction.mockResolvedValueOnce([]);
    const view = render();
    expect(await screen.findByText(/Belum ada klien/)).toBeInTheDocument();
    view.unmount();
    listMembersAction.mockRejectedValueOnce(new Error("x"));
    render();
    expect(await screen.findByText("Gagal memuat akses klien.")).toBeInTheDocument();
  });

  it("adds a client and shows the one-time password", async () => {
    addMemberAction.mockResolvedValue({
      ok: true,
      data: {
        user_id: "u2",
        email: "ani@klien.id",
        name: "Ani",
        created: true,
        temporary_password: "Tmp-Ani-42",
      },
    });
    render();
    await userEvent.click(await screen.findByTestId("client-add"));
    const modal = await screen.findByTestId("add-client-modal");
    const confirm = within(modal).getByRole("button", { name: "Tambah" });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(modal).getByLabelText("Nama"), "Ani");
    await userEvent.type(within(modal).getByLabelText("Email"), "ani@klien.id");
    await userEvent.click(confirm);
    expect(addMemberAction).toHaveBeenCalledWith("p1", { name: "Ani", email: "ani@klien.id" });
    expect(await screen.findByText("Tmp-Ani-42")).toBeInTheDocument();
    expect(screen.getByText(/Password ini hanya ditampilkan sekali/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Kirim via WhatsApp/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Selesai" }));
    await waitFor(() => expect(screen.queryByText("Tmp-Ani-42")).toBeNull());
    // The list is refreshed for the new member.
    await waitFor(() => expect(listMembersAction.mock.calls.length).toBeGreaterThan(1));
  });

  it("validates the email and toasts a failure", async () => {
    addMemberAction.mockResolvedValue({
      ok: false,
      error: { status: 409, message: "Gagal membuat akun klien, coba lagi" },
    });
    render();
    await userEvent.click(await screen.findByTestId("client-add"));
    const modal = await screen.findByTestId("add-client-modal");
    await userEvent.type(within(modal).getByLabelText("Nama"), "Ani");
    await userEvent.type(within(modal).getByLabelText("Email"), "bukan-email");
    expect(await within(modal).findByText("Email tidak valid")).toBeInTheDocument();
    await userEvent.clear(within(modal).getByLabelText("Email"));
    await userEvent.type(within(modal).getByLabelText("Email"), "ani@klien.id");
    await userEvent.click(within(modal).getByRole("button", { name: "Tambah" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Gagal membuat akun klien, coba lagi")
    );
  });

  it("removes a client after confirming", async () => {
    removeMemberAction.mockResolvedValue({ ok: true, data: undefined });
    render();
    await userEvent.click(await screen.findByRole("button", { name: "Cabut akses Budi Santoso" }));
    const modal = await screen.findByTestId("confirm-remove-client-modal");
    expect(removeMemberAction).not.toHaveBeenCalled();
    await userEvent.click(within(modal).getByRole("button", { name: "Cabut akses" }));
    expect(removeMemberAction).toHaveBeenCalledWith("p1", "u1");
    await waitFor(() => expect(screen.queryByTestId("confirm-remove-client-modal")).toBeNull());
    expect(toast.success).toHaveBeenCalledWith("Akses klien dicabut");
  });
});
