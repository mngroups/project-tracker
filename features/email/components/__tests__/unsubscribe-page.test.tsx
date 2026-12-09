import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const setWeeklySummaryAction = vi.fn();
vi.mock("../../actions/email.actions", () => ({ setWeeklySummaryAction }));

const { UnsubscribePage } = await import("../unsubscribe-page");

const ok = (on: boolean) => ({ ok: true, data: { email: "j***@klien.id", weekly_summary: on } });

describe("UnsubscribePage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("on load it unsubscribes and shows 'Anda tidak akan menerima update mingguan lagi'", async () => {
    setWeeklySummaryAction.mockResolvedValue(ok(false));
    renderWithProviders(<UnsubscribePage token="a.b" />);
    expect(screen.getByTestId("unsubscribe-loading")).toBeInTheDocument();
    expect(
      await screen.findByText("Anda tidak akan menerima update mingguan lagi")
    ).toBeInTheDocument();
    expect(screen.getByText("j***@klien.id")).toBeInTheDocument();
    expect(setWeeklySummaryAction).toHaveBeenCalledWith("a.b", false);
  });

  it("Batalkan resubscribes and shows 'Update mingguan diaktifkan kembali'", async () => {
    setWeeklySummaryAction.mockResolvedValueOnce(ok(false)).mockResolvedValueOnce(ok(true));
    renderWithProviders(<UnsubscribePage token="a.b" />);
    await userEvent.click(await screen.findByRole("button", { name: "Batalkan" }));
    expect(await screen.findByText("Update mingguan diaktifkan kembali")).toBeInTheDocument();
    expect(setWeeklySummaryAction).toHaveBeenLastCalledWith("a.b", true);
    expect(screen.queryByRole("button", { name: "Batalkan" })).not.toBeInTheDocument();
  });

  it("a bad token shows the API's message", async () => {
    setWeeklySummaryAction.mockResolvedValue({
      ok: false,
      error: { status: 422, message: "Tautan tidak valid atau sudah kedaluwarsa" },
    });
    renderWithProviders(<UnsubscribePage token="bad" />);
    expect(
      await screen.findByText("Tautan tidak valid atau sudah kedaluwarsa")
    ).toBeInTheDocument();
  });

  it("a missing token never calls the API", async () => {
    renderWithProviders(<UnsubscribePage token="" />);
    expect(
      await screen.findByText("Tautan tidak valid atau sudah kedaluwarsa")
    ).toBeInTheDocument();
    expect(setWeeklySummaryAction).not.toHaveBeenCalled();
  });
});
