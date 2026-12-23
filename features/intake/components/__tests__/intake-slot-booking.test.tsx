import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { makeView, SLOT_FORM, SLOTS, VALID_ANSWERS } from "@/test-utils/intake-form";
import { renderWithProviders } from "@/test-utils/render";

const getIntakeAction = vi.fn();
const getSlotsAction = vi.fn();
const saveIntakeDraftAction = vi.fn();
const submitIntakeAction = vi.fn();
vi.mock("../../actions/intake.actions", () => ({
  getIntakeAction,
  getSlotsAction,
  saveIntakeDraftAction,
  submitIntakeAction,
  presignIntakeFileAction: vi.fn(),
  commitIntakeFileAction: vi.fn(),
}));
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  window.scrollTo = vi.fn();
});

const { IntakeFormPage } = await import("../intake-form-page");

const ok = (data: unknown) => ({ ok: true, data });
const fail = (status: number, message: string) => ({ ok: false, error: { status, message } });
const TAKEN = "Jadwal ini baru saja terisi, pilih jadwal lain";
const { meeting_days: _days, ...WITHOUT_DAYS } = VALID_ANSWERS;

const invite = () =>
  ok({
    ...makeView({ form: SLOT_FORM, form_version: "discovery-v2" }),
    kind: "invite",
    answers: WITHOUT_DAYS,
    status: "draft",
  });
const lanjut = () => userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));

async function toLastStep() {
  for (let i = 0; i < 4; i += 1)
    await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
}

describe("discovery slot booking in the wizard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getIntakeAction.mockResolvedValue(invite());
    saveIntakeDraftAction.mockResolvedValue(invite());
    getSlotsAction.mockResolvedValue(ok(SLOTS));
  });

  it("asks for a slot instead of the preferences, then submits and summarises it", async () => {
    submitIntakeAction.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
    renderWithProviders(<IntakeFormPage token="t" />);

    expect(await screen.findByTestId("slot-days")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Hari terbaik *" })).toBeNull();
    await lanjut();
    expect((await screen.findAllByText("Pilih jadwal")).length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole("button", { name: "13.00" }));
    await toLastStep();
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));

    expect(await screen.findByText("Selasa, 29 Desember 2026 13.00 WIB")).toBeInTheDocument();
    const sent = submitIntakeAction.mock.calls[0][1];
    expect(sent.meeting_slot).toBe("2026-12-29T13:00:00+07:00");
    expect(sent).not.toHaveProperty("meeting_days");
  }, 20_000);

  it.each([
    ["the calendar is off", ok({ available: false, slot_minutes: 60, slots: [] })],
    ["the fetch fails", fail(500, "x")],
    ["there are no free slots", ok({ available: true, slot_minutes: 60, slots: [] })],
  ])("falls back to day and time preferences when %s", async (_n, response) => {
    getSlotsAction.mockResolvedValue(response);
    getIntakeAction.mockResolvedValue(
      ok({ ...makeView({ form: SLOT_FORM }), kind: "invite", answers: {}, status: "draft" })
    );
    renderWithProviders(<IntakeFormPage token="t" />);
    expect(await screen.findByRole("group", { name: "Hari terbaik *" })).toBeInTheDocument();
    expect(screen.queryByTestId("slot-days")).toBeNull();
    await lanjut();
    expect(await screen.findAllByText("Wajib diisi")).not.toHaveLength(0);
    expect(screen.queryByText("Pilih jadwal")).toBeNull();
  });

  it("on a taken slot (409) clears the pick, refetches and keeps the other answers", async () => {
    submitIntakeAction.mockResolvedValue(fail(409, TAKEN));
    renderWithProviders(<IntakeFormPage token="t" />);
    await userEvent.click(await screen.findByRole("button", { name: "13.00" }));
    await toLastStep();
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));

    expect(await screen.findByText(TAKEN)).toBeInTheDocument();
    await waitFor(() => expect(getSlotsAction).toHaveBeenCalledTimes(2));
    expect(screen.getByText("Langkah 1 dari 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "13.00" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByLabelText(/^Nama PIC/)).toHaveValue("Dewi");
    // Picking again removes the notice.
    await userEvent.click(screen.getByRole("button", { name: "09.00" }));
    expect(screen.queryByText(TAKEN)).toBeNull();
  }, 20_000);

  it.each([
    ["no slots left", ok({ available: true, slot_minutes: 60, slots: [] })],
    ["the calendar unavailable", ok({ available: false, slot_minutes: 60, slots: [] })],
  ])(
    "after a 409 with %s, shows the preferences and keeps the notice",
    async (_n, refetched) => {
      submitIntakeAction.mockResolvedValue(fail(409, TAKEN));
      renderWithProviders(<IntakeFormPage token="t" />);
      await userEvent.click(await screen.findByRole("button", { name: "13.00" }));
      await toLastStep();
      getSlotsAction.mockResolvedValue(refetched);
      await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));

      expect(await screen.findByRole("group", { name: "Hari terbaik *" })).toBeInTheDocument();
      expect(screen.getByTestId("slot-notice")).toHaveTextContent(TAKEN);
      expect(screen.queryByTestId("slot-days")).toBeNull();
      expect(screen.queryByTestId("slot-skeleton")).toBeNull();
    },
    20_000
  );

  it("sends the form version the page was loaded with", async () => {
    submitIntakeAction.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
    renderWithProviders(<IntakeFormPage token="t" />);
    await userEvent.click(await screen.findByRole("button", { name: "13.00" }));
    await toLastStep();
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    await waitFor(() => expect(submitIntakeAction).toHaveBeenCalled());
    expect(submitIntakeAction.mock.calls[0][3]).toBe("discovery-v2");
  }, 20_000);

  it("after a 422 on a submit with a slot, turns the picker off, keeps answers and never blocks", async () => {
    submitIntakeAction.mockResolvedValueOnce(fail(422, "Pilih hari dan waktu yang diinginkan"));
    submitIntakeAction.mockResolvedValueOnce(ok({ id: "i1", status: "submitted" }));
    renderWithProviders(<IntakeFormPage token="t" />);
    await userEvent.click(await screen.findByRole("button", { name: "13.00" }));
    await toLastStep();
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));

    expect(await screen.findByTestId("slot-notice")).toHaveTextContent(
      "Jadwal otomatis sedang tidak tersedia, pilih hari dan waktu yang Anda inginkan"
    );
    expect(await screen.findByRole("group", { name: "Hari terbaik *" })).toBeInTheDocument();
    expect(screen.queryByTestId("slot-days")).toBeNull();
    expect(screen.getByText("Langkah 1 dari 5")).toBeInTheDocument();
    await waitFor(() => expect(getSlotsAction).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText(/^Nama PIC/)).toHaveValue("Dewi");

    // The visitor can still finish with day and time.
    await userEvent.click(screen.getByRole("checkbox", { name: "Senin" }));
    await toLastStep();
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    await waitFor(() => expect(submitIntakeAction).toHaveBeenCalledTimes(2));
    expect(submitIntakeAction.mock.calls[1][1]).not.toHaveProperty("meeting_slot");
  }, 30_000);

  it("after that 422, a refetch saying available:false keeps the preferences", async () => {
    submitIntakeAction.mockResolvedValue(fail(422, "Pilih hari dan waktu yang diinginkan"));
    renderWithProviders(<IntakeFormPage token="t" />);
    await userEvent.click(await screen.findByRole("button", { name: "13.00" }));
    await toLastStep();
    getSlotsAction.mockResolvedValue(ok({ available: false, slot_minutes: 60, slots: [] }));
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    expect(await screen.findByRole("group", { name: "Hari terbaik *" })).toBeInTheDocument();
    expect(screen.getByTestId("slot-notice")).toBeInTheDocument();
    expect(screen.queryByTestId("slot-skeleton")).toBeNull();
  }, 20_000);

  it("shows the one-booking message as it is", async () => {
    const copy = "Anda sudah punya jadwal discovery pada Selasa, 29 Desember 2026 13.00 WIB";
    submitIntakeAction.mockResolvedValue(fail(409, copy));
    renderWithProviders(<IntakeFormPage token="t" />);
    await userEvent.click(await screen.findByRole("button", { name: "13.00" }));
    await toLastStep();
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(copy));
    expect(getSlotsAction).toHaveBeenCalledTimes(1);
  }, 20_000);
});
