import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { FormSpec } from "@/features/intake/schema";
import { makeView, SLOTS } from "@/test-utils/intake-form";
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
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  window.scrollTo = vi.fn();
});

const { IntakeFormPage, NO_SLOT_COPY } = await import("../intake-form-page");

const ok = (data: unknown) => ({ ok: true, data });

const BOOKING_FORM: FormSpec = {
  id: "booking-v1",
  title: "Booking discovery Omza / Shopify",
  estimated_minutes: 2,
  steps: [
    {
      id: "data",
      title: "Data kamu",
      questions: [
        { id: "contact_name", label: "Nama kamu", type: "text", required: true },
        { id: "whatsapp", label: "WhatsApp", type: "tel", required: true },
        { id: "email", label: "Email", type: "email", required: true },
      ],
    },
    {
      id: "jadwal",
      title: "Jadwal",
      questions: [
        { id: "meeting_slot", label: "Pilih jadwal", type: "slot", required: false },
        {
          id: "meeting_days",
          label: "Hari terbaik",
          type: "multi",
          required: true,
          required_unless: "meeting_slot",
          options: [{ value: "senin", label: "Senin" }],
        },
      ],
    },
  ],
};

describe("booking link in the wizard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getIntakeAction.mockResolvedValue(
      ok({
        ...makeView({ form: BOOKING_FORM, form_version: "booking-v1", label: "Booking" }),
        kind: "booking",
      })
    );
    getSlotsAction.mockResolvedValue(ok(SLOTS));
    submitIntakeAction.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
  });

  it("books without draft autosave or attachments and confirms the slot", async () => {
    renderWithProviders(<IntakeFormPage token="t" />);
    await userEvent.type(await screen.findByLabelText(/^Nama kamu/), "Sari");
    await userEvent.type(screen.getByLabelText(/^WhatsApp/), "081234567890");
    await userEvent.type(screen.getByLabelText(/^Email/), "sari@toko.id");
    expect(screen.queryByRole("button", { name: /Simpan draf/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));
    await userEvent.click(await screen.findByRole("button", { name: "13.00" }));
    expect(screen.queryByText("Unggah berkas")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Kirim/ }));

    expect(
      await screen.findByText(
        "Jadwal discovery kamu sudah tercatat. Undangan kalender dikirim ke email kamu."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Selasa, 29 Desember 2026 13.00 WIB")).toBeInTheDocument();
    expect(saveIntakeDraftAction).not.toHaveBeenCalled();
    expect(submitIntakeAction.mock.calls[0][1].meeting_slot).toBe("2026-12-29T13:00:00+07:00");
  }, 20_000);

  it("without free slots asks for a preferred day and promises a WhatsApp follow-up", async () => {
    getSlotsAction.mockResolvedValue(ok({ available: false, slot_minutes: 0, slots: [] }));
    renderWithProviders(<IntakeFormPage token="t" />);
    await userEvent.type(await screen.findByLabelText(/^Nama kamu/), "Sari");
    await userEvent.type(screen.getByLabelText(/^WhatsApp/), "081234567890");
    await userEvent.type(screen.getByLabelText(/^Email/), "sari@toko.id");
    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));
    await userEvent.click(await screen.findByText("Senin"));
    await userEvent.click(screen.getByRole("button", { name: /Kirim/ }));

    expect(await screen.findByText(NO_SLOT_COPY)).toBeInTheDocument();
    expect(screen.queryByText(/Undangan kalender/)).toBeNull();
    expect(submitIntakeAction.mock.calls[0][1].meeting_days).toEqual(["senin"]);
  }, 20_000);
});
