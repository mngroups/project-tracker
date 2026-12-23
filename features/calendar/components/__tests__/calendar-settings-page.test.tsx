import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = {
  getCalendarAction: vi.fn(),
  connectCalendarAction: vi.fn(),
  disconnectCalendarAction: vi.fn(),
  saveCalendarSettingsAction: vi.fn(),
};
vi.mock("../../actions/calendar.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));
let query = "";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useSearchParams: () => new URLSearchParams(query),
}));

const { CalendarSettingsPage } = await import("../calendar-settings-page");

const settings = {
  work_days: [1, 2, 3, 4, 5, 6],
  work_start: "09:00",
  work_end: "17:00",
  day_hours: [1, 2, 3, 4, 5, 6].map((day) => ({ day, start: "09:00", end: "17:00" })),
  slot_minutes: 60,
  min_notice_hours: 24,
  horizon_days: 14,
};
const status = (over = {}) => ({
  configured: true,
  connected: false,
  google_email: null,
  last_error: null,
  settings,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  query = "";
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

describe("calendar settings page", () => {
  it("shows an info box and no buttons when the integration is not configured", async () => {
    actions.getCalendarAction.mockResolvedValue(status({ configured: false }));
    renderWithProviders(<CalendarSettingsPage />);
    expect(await screen.findByText("Integrasi Google Calendar belum diatur")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("connects by redirecting to Google's consent url", async () => {
    actions.getCalendarAction.mockResolvedValue(status());
    actions.connectCalendarAction.mockResolvedValue({
      ok: true,
      data: { url: "https://g.test/x" },
    });
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    const user = userEvent.setup();
    renderWithProviders(<CalendarSettingsPage />);
    expect(await screen.findByText(/aplikasi belum diverifikasi/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hubungkan Google Calendar" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://g.test/x"));
    vi.unstubAllGlobals();
  });

  it("shows the connection error and lets the user reconnect", async () => {
    actions.getCalendarAction.mockResolvedValue(
      status({
        connected: true,
        google_email: "m@gmail.com",
        last_error: "Akses Google Calendar dicabut, hubungkan ulang",
      })
    );
    renderWithProviders(<CalendarSettingsPage />);
    expect(await screen.findByText("m@gmail.com")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Akses Google Calendar dicabut");
    expect(screen.getByRole("button", { name: "Hubungkan ulang" })).toBeInTheDocument();
  });

  it("disconnects after confirming", async () => {
    actions.getCalendarAction.mockResolvedValue(
      status({ connected: true, google_email: "m@gmail.com" })
    );
    actions.disconnectCalendarAction.mockResolvedValue({ ok: true, data: null });
    const user = userEvent.setup();
    renderWithProviders(<CalendarSettingsPage />);
    await user.click(await screen.findByRole("button", { name: "Putuskan" }));
    expect(actions.disconnectCalendarAction).not.toHaveBeenCalled();
    await user.click(await screen.findByTestId("confirm-disconnect-calendar-confirm"));
    await waitFor(() => expect(actions.disconnectCalendarAction).toHaveBeenCalled());
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Google Calendar diputuskan"));
  });

  const connected = () =>
    actions.getCalendarAction.mockResolvedValue(
      status({ connected: true, google_email: "m@gmail.com" })
    );

  it("lists Senin to Minggu with on/off switches, Sunday off, from day_hours", async () => {
    connected();
    renderWithProviders(<CalendarSettingsPage />);
    const senin = await screen.findByRole("switch", { name: "Senin" });
    expect(senin).toBeChecked();
    expect(screen.getByRole("switch", { name: "Minggu" })).not.toBeChecked();
    expect(screen.getAllByRole("switch")).toHaveLength(7);
    expect(screen.getByRole("combobox", { name: /Mulai Minggu/ })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: /Mulai Senin/ })).toBeEnabled();
  });

  it("saves per-day hours for the on-days", async () => {
    connected();
    actions.saveCalendarSettingsAction.mockResolvedValue({ ok: true, data: settings });
    const user = userEvent.setup();
    renderWithProviders(<CalendarSettingsPage />);
    await user.click(await screen.findByRole("switch", { name: "Minggu" }));
    await user.click(screen.getByRole("switch", { name: "Selasa" }));
    await user.click(screen.getByRole("combobox", { name: /Mulai Sabtu/ }));
    await user.click(await screen.findByRole("option", { name: "10:00" }));
    await user.click(screen.getByRole("combobox", { name: /Selesai Sabtu/ }));
    await user.click(await screen.findByRole("option", { name: "13:00" }));
    const horizon = screen.getByLabelText("Jangkauan (hari)");
    await user.clear(horizon);
    await user.type(horizon, "30");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.saveCalendarSettingsAction).toHaveBeenCalledWith({
        work_days: [1, 3, 4, 5, 6, 7],
        work_start: "09:00",
        work_end: "17:00",
        day_hours: [
          { day: 1, start: "09:00", end: "17:00" },
          { day: 3, start: "09:00", end: "17:00" },
          { day: 4, start: "09:00", end: "17:00" },
          { day: 5, start: "09:00", end: "17:00" },
          { day: 6, start: "10:00", end: "13:00" },
          { day: 7, start: "09:00", end: "17:00" },
        ],
        slot_minutes: 60,
        min_notice_hours: 24,
        horizon_days: 30,
      })
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Pengaturan kalender disimpan"));
  }, 20_000);

  it("derives day_hours from the old fields when the API sends none", async () => {
    const { day_hours: _d, ...old } = settings;
    actions.getCalendarAction.mockResolvedValue(
      status({ connected: true, google_email: "m@gmail.com", settings: old })
    );
    renderWithProviders(<CalendarSettingsPage />);
    expect(await screen.findByRole("switch", { name: "Sabtu" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "Minggu" })).not.toBeChecked();
  });

  it("requires at least one day and an end after the start", async () => {
    connected();
    const user = userEvent.setup();
    renderWithProviders(<CalendarSettingsPage />);
    await user.click(await screen.findByRole("combobox", { name: /Selesai Senin/ }));
    await user.click(await screen.findByRole("option", { name: "08:00" }));
    expect(await screen.findByText("Jam selesai harus setelah jam mulai")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
    await user.click(screen.getByRole("switch", { name: "Senin" }));
    for (const d of ["Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"])
      await user.click(screen.getByRole("switch", { name: d }));
    expect(await screen.findByText("Pilih minimal satu hari kerja")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  }, 20_000);

  it("toasts on return from Google and strips the query", async () => {
    query = "status=connected";
    const replace = vi.spyOn(window.history, "replaceState");
    actions.getCalendarAction.mockResolvedValue(status({ connected: true, google_email: "a@b.c" }));
    renderWithProviders(<CalendarSettingsPage />);
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Google Calendar berhasil dihubungkan")
    );
    expect(replace).toHaveBeenCalledWith(null, "", window.location.pathname);
  });

  it("toasts an error when Google returns status=error", async () => {
    query = "status=error";
    actions.getCalendarAction.mockResolvedValue(status());
    renderWithProviders(<CalendarSettingsPage />);
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Gagal menghubungkan Google Calendar")
    );
  });
});
