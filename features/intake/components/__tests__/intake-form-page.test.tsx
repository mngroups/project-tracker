import { ApiError } from "@mono/auth";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { makeView, VALID_ANSWERS } from "@/test-utils/intake-form";
import { renderWithProviders } from "@/test-utils/render";

const getIntakeAction = vi.fn();
const saveIntakeDraftAction = vi.fn();
const submitIntakeAction = vi.fn();
const presignIntakeFileAction = vi.fn();
const commitIntakeFileAction = vi.fn();
vi.mock("../../actions/intake.actions", () => ({
  getIntakeAction,
  saveIntakeDraftAction,
  submitIntakeAction,
  presignIntakeFileAction,
  commitIntakeFileAction,
}));
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  window.scrollTo = vi.fn();
});

const { IntakeFormPage, REPLY_COPY, THANK_YOU_COPY } = await import("../intake-form-page");

const view = (over: Record<string, unknown> = {}) => ({
  ...makeView(),
  label: "Agensi Maju",
  ...over,
});
const ok = (data: unknown) => ({ ok: true, data });
const fail = (status: number, message = "x", data?: unknown) => ({
  ok: false,
  error: { status, message, data },
});

const field = (name: string) => screen.getByLabelText(new RegExp(`^${name}`));
const type = (name: string, value: string) => userEvent.type(field(name), value);
const tick = (name: string) => userEvent.click(screen.getByRole("checkbox", { name }));
const lanjut = () => userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));

async function fillStep1() {
  await type("Nama PIC", "Ani");
  await type("Email", "ani@maju.id");
  await type("WhatsApp", "081234567890");
  await tick("Senin");
}

describe("IntakeFormPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    [404, "Link tidak ditemukan"],
    [410, "Link sudah tidak berlaku. Minta link baru kepada tim kami."],
    [429, "Terlalu banyak percobaan, coba lagi sebentar lagi."],
  ])("shows the %s copy", async (status, copy) => {
    getIntakeAction.mockResolvedValue(fail(status, "pesan BE"));
    renderWithProviders(<IntakeFormPage token="t" />);
    expect(await screen.findByText(copy)).toBeInTheDocument();
    // A dead link will not come back; a rate limit may.
    const retry = screen.queryByRole("button", { name: "Coba lagi" });
    if (status === 429) expect(retry).toBeInTheDocument();
    else expect(retry).toBeNull();
  });

  it("keeps the BE message for other failures", async () => {
    getIntakeAction.mockResolvedValue(fail(500, "Server bermasalah"));
    renderWithProviders(<IntakeFormPage token="t" />);
    expect(await screen.findByText("Server bermasalah")).toBeInTheDocument();
  });

  it("walks the six-style public flow, validating each step, and shows the thank-you with a summary", async () => {
    getIntakeAction.mockResolvedValue(ok(view()));
    submitIntakeAction.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
    renderWithProviders(<IntakeFormPage token="t" />);

    expect(await screen.findByTestId("intake-label")).toHaveTextContent("Agensi Maju");
    expect(screen.getByText("Langkah 1 dari 5")).toBeInTheDocument();
    expect(screen.getByTestId("intake-eta")).toHaveTextContent("Sekitar 12 menit lagi");
    // The honeypot is a real, unfocusable, invisible field.
    const honeypot = screen.getByTestId("intake-honeypot");
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot).toHaveAttribute("autocomplete", "off");
    expect(honeypot.closest("[aria-hidden]")).not.toBeNull();
    // No draft button for public links.
    expect(screen.queryByRole("button", { name: "Simpan draf" })).toBeNull();

    // Required validation per step: stays on step 1 and shows the messages.
    await lanjut();
    expect((await screen.findAllByText("Wajib diisi")).length).toBeGreaterThan(2);
    // A chip group in error is flagged and points at its message.
    const days = screen.getByRole("group", { name: "Hari terbaik *" });
    expect(days).toHaveAttribute("aria-invalid", "true");
    expect(days.getAttribute("aria-describedby")).toContain("meeting_days-error");
    expect(screen.queryByLabelText(/^Tentang bisnis/)).toBeNull();
    // An error vanishes once the answer is fixed.
    await userEvent.type(field("Nama bisnis"), "PT Maju");
    await waitFor(() => expect(screen.getAllByText("Wajib diisi")).toHaveLength(4));

    await fillStep1();
    await lanjut();

    await userEvent.type(await screen.findByLabelText(/^Tentang bisnis/), "Distributor");
    await tick("Meningkatkan penjualan");
    await tick("Lainnya");
    await lanjut();
    expect(await screen.findAllByText("Tulis pilihan Lainnya")).not.toHaveLength(0);
    await type("Tulis pilihan Lainnya", "Ekspor");
    await lanjut();

    // showIf: the platform question appears with Website, the city only with Interior.
    await tick("Website/Platform digital");
    expect(
      screen.getByRole("radiogroup", { name: "Prioritas Website/Platform digital" })
    ).toBeInTheDocument();
    expect(await screen.findByText("Platform *")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Kota/)).toBeNull();
    await tick("Interior/Physical space");
    expect(screen.getByLabelText(/^Kota/)).toBeInTheDocument();
    await lanjut();
    expect(
      await screen.findAllByText("Tandai setiap layanan sebagai Wajib atau Pelengkap")
    ).not.toHaveLength(0);
    for (const name of ["Website/Platform digital", "Interior/Physical space"]) {
      const group = screen.getByRole("radiogroup", { name: `Prioritas ${name}` });
      await userEvent.click(within(group).getByRole("radio", { name: "Wajib" }));
    }
    await userEvent.click(screen.getByRole("radio", { name: "Web" }));
    // Untick Interior: its priority row and city question disappear.
    await tick("Interior/Physical space");
    expect(screen.queryByLabelText(/^Kota/)).toBeNull();
    await lanjut();

    await tick("Logo");
    await userEvent.type(screen.getByLabelText(/^Tautan Logo/), "https://drive.test/logo");
    await lanjut();

    // Arriving on the last step must not submit by itself (the Lanjut button turns into Kirim).
    const send = await screen.findByRole("button", { name: /Kirim/ });
    expect(submitIntakeAction).not.toHaveBeenCalled();
    await userEvent.click(send);
    expect(await screen.findAllByText("Pilih tanggal atau Fleksibel")).not.toHaveLength(0);
    await tick("Fleksibel");
    await userEvent.click(screen.getByRole("button", { name: /Kirim/ }));

    expect(await screen.findByText(THANK_YOU_COPY)).toBeInTheDocument();
    expect(screen.getByText(REPLY_COPY)).toBeInTheDocument();
    expect(REPLY_COPY).toBe("Kami balas dalam 1×24 jam");
    const summary = within(screen.getByTestId("intake-answers"));
    expect(summary.getByText("PT Maju")).toBeInTheDocument();
    expect(summary.getByText("Lainnya: Ekspor")).toBeInTheDocument();
    expect(summary.getByText("Fleksibel")).toBeInTheDocument();
    expect(submitIntakeAction).toHaveBeenCalledWith(
      "t",
      expect.objectContaining({
        business_name: "PT Maju",
        meeting_days: ["senin"],
        main_goals: ["penjualan", "lainnya"],
        main_goals_other: "Ekspor",
        services: ["website"],
        service_priority: { website: "wajib" },
        web_platform: "web",
        assets: { logo: { link: "https://drive.test/logo" } },
        target_launch: { flexible: true },
      }),
      "",
      "discovery-v1"
    );
    expect(submitIntakeAction.mock.calls[0][1]).not.toHaveProperty("interior_city");
    expect(saveIntakeDraftAction).not.toHaveBeenCalled();
  }, 20_000);

  it("shows the Didukung oleh footer with the logo", async () => {
    getIntakeAction.mockResolvedValue(ok(view()));
    renderWithProviders(<IntakeFormPage token="t" />);
    const footer = await screen.findByTestId("powered-by");
    expect(footer).toHaveTextContent("Didukung oleh");
    expect(within(footer).getByRole("img")).toHaveAttribute("src", expect.stringContaining("logo"));
  });

  it("toasts a submit failure and stays on the form", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", answers: VALID_ANSWERS, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(ok(view()));
    submitIntakeAction.mockResolvedValue(fail(429, "x"));
    renderWithProviders(<IntakeFormPage token="t" />);
    for (let i = 0; i < 4; i += 1) {
      await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    }
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Terlalu banyak percobaan, coba lagi sebentar lagi.")
    );
    expect(screen.getByRole("button", { name: /Kirim/ })).toBeInTheDocument();
  }, 20_000);

  it("maps a 422 to the field, jumps to its step and clears the message once it is edited", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", answers: VALID_ANSWERS, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(ok(view()));
    submitIntakeAction.mockResolvedValue(
      fail(422, "Data tidak valid", {
        issues: [
          { path: ["answers", "about_business"], message: "Terlalu pendek", in: "body" },
          { path: ["answers", "zzz"], message: "diabaikan", in: "body" },
        ],
      })
    );
    renderWithProviders(<IntakeFormPage token="t" />);
    for (let i = 0; i < 4; i += 1) {
      await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    }
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    // Back on the step with the field, with the API's message.
    expect(await screen.findByLabelText(/^Tentang bisnis/)).toBeInTheDocument();
    expect(await screen.findByText("Terlalu pendek")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("Terlalu pendek");
    await userEvent.type(screen.getByLabelText(/^Tentang bisnis/), " lagi");
    await waitFor(() => expect(screen.queryByText("Terlalu pendek")).toBeNull());
  }, 20_000);

  it("shows a 422 on a chip group until the choice changes", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", answers: VALID_ANSWERS, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(ok(view()));
    submitIntakeAction.mockResolvedValue(
      fail(422, "x", {
        issues: [{ path: ["answers", "main_goals_other"], message: "Tulis tujuannya" }],
      })
    );
    renderWithProviders(<IntakeFormPage token="t" />);
    for (let i = 0; i < 4; i += 1) {
      await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    }
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    const goals = await screen.findByRole("group", { name: "Tujuan utama *" });
    expect(goals).toHaveAttribute("aria-invalid", "true");
    expect(within(goals).getByRole("alert")).toHaveTextContent("Tulis tujuannya");
    await userEvent.click(within(goals).getByRole("checkbox", { name: "Brand image" }));
    await waitFor(() => expect(within(goals).queryByRole("alert")).toBeNull());
  }, 20_000);

  it("does not save a draft or navigate while an asset link is not http(s)", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", answers: VALID_ANSWERS, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(ok(view()));
    renderWithProviders(<IntakeFormPage token="t" />);
    for (let i = 0; i < 3; i += 1) {
      await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    }
    await userEvent.click(await screen.findByRole("checkbox", { name: "Logo" }));
    await userEvent.type(screen.getByLabelText(/^Tautan Logo/), "javascript:alert(1)");
    const saves = saveIntakeDraftAction.mock.calls.length;

    for (const name of [/Kembali/, /Simpan draf/, /Lanjut/]) {
      await userEvent.click(screen.getByRole("button", { name }));
      expect(await screen.findAllByText(/diawali http/)).not.toHaveLength(0);
      expect(screen.getByTestId("intake-dropzone")).toBeInTheDocument();
      expect(saveIntakeDraftAction).toHaveBeenCalledTimes(saves);
    }
    expect(toast.error).toHaveBeenCalledWith("Perbaiki tautan yang tidak valid");

    // Fixed: saving works again.
    const input = screen.getByLabelText(/^Tautan Logo/);
    await userEvent.clear(input);
    await userEvent.type(input, "https://drive.test/logo");
    await userEvent.click(screen.getByRole("button", { name: /Simpan draf/ }));
    await waitFor(() => expect(saveIntakeDraftAction).toHaveBeenCalledTimes(saves + 1));
  }, 20_000);

  it("restores an invite draft, saves on step change and on the button, and uploads in the assets step", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", label: "Rudi Jaya", answers: VALID_ANSWERS, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(ok(view({ kind: "invite", status: "draft" })));
    renderWithProviders(<IntakeFormPage token="inv" />);

    expect(await screen.findByDisplayValue("PT Sinar Dunia")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Senin" })).toBeChecked();

    await userEvent.click(screen.getByRole("button", { name: "Simpan draf" }));
    await waitFor(() => expect(saveIntakeDraftAction).toHaveBeenCalledTimes(1));
    const [token, answers] = saveIntakeDraftAction.mock.calls[0];
    expect(token).toBe("inv");
    expect(answers).toMatchObject({ business_name: "PT Sinar Dunia", meeting_days: ["senin"] });
    expect(answers).not.toHaveProperty("website");
    expect(toast.success).toHaveBeenCalledWith("Draf tersimpan");

    await lanjut();
    await waitFor(() => expect(saveIntakeDraftAction).toHaveBeenCalledTimes(2));
    await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    expect(await screen.findByTestId("intake-dropzone")).toBeInTheDocument();

    // Going back saves again.
    await userEvent.click(screen.getByRole("button", { name: /Kembali/ }));
    await waitFor(() => expect(saveIntakeDraftAction).toHaveBeenCalledTimes(5));
  });

  it("does not trap the visitor when a draft save fails", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", answers: VALID_ANSWERS, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(fail(429));
    renderWithProviders(<IntakeFormPage token="inv" />);
    await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    expect(await screen.findByLabelText(/^Tentang bisnis/)).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("Terlalu banyak percobaan, coba lagi sebentar lagi.");
  });

  it("shows the uploaded files and the cap in the assets step", async () => {
    const files = Array.from({ length: 5 }, (_, i) => ({
      id: `f${i}`,
      file_name: `berkas-${i}.pdf`,
      content_type: "application/pdf",
      size: 2048,
    }));
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", answers: VALID_ANSWERS, status: "draft", files }))
    );
    saveIntakeDraftAction.mockResolvedValue(ok(view()));
    renderWithProviders(<IntakeFormPage token="inv" />);
    for (let i = 0; i < 3; i += 1) {
      await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    }
    expect(await screen.findByText("berkas-0.pdf")).toBeInTheDocument();
    expect(screen.getByText("Batas 5 berkas tercapai.")).toBeInTheDocument();
    expect(screen.queryByTestId("intake-dropzone")).toBeNull();
  });

  it.each([
    ["submitted", "Diajukan"],
    ["approved", "Disetujui"],
    ["rejected", "Ditolak"],
  ])("is read-only once the invite is %s", async (status, label) => {
    getIntakeAction.mockResolvedValue(
      ok(
        view({
          kind: "invite",
          answers: {
            ...VALID_ANSWERS,
            budget: "lt_25jt",
            assets: { logo: { link: "https://d.test/l" } },
          },
          status,
          files: [{ id: "f", file_name: "brief.pdf", content_type: "application/pdf", size: 1 }],
        })
      )
    );
    renderWithProviders(<IntakeFormPage token="inv" />);
    expect(await screen.findByText(label)).toBeInTheDocument();
    const summary = screen.getByTestId("intake-summary");
    expect(summary).toHaveTextContent("PT Sinar Dunia");
    expect(summary).toHaveTextContent("< Rp25 juta");
    expect(summary).toHaveTextContent("brief.pdf");
    expect(within(summary).getByRole("link", { name: "https://d.test/l" })).toHaveAttribute(
      "rel",
      "noreferrer noopener"
    );
    expect(screen.queryByRole("button", { name: /Lanjut/ })).toBeNull();
  });

  it("falls back to the raw error for a non-Api failure", async () => {
    getIntakeAction.mockRejectedValue(new ApiError("boom", 500));
    renderWithProviders(<IntakeFormPage token="t" />);
    expect(await screen.findByText("boom")).toBeInTheDocument();
  });
});
