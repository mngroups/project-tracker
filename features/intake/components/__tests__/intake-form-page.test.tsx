import { ApiError } from "@mono/auth";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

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

const { IntakeFormPage, THANK_YOU_COPY } = await import("../intake-form-page");

const TEMPLATES = [{ id: "website", name: "Website" }];
const view = (over: Record<string, unknown> = {}) => ({
  kind: "public",
  label: "Agensi Maju",
  templates: TEMPLATES,
  intake: null,
  status: null,
  files: [],
  ...over,
});
const ok = (data: unknown) => ({ ok: true, data });
const fail = (status: number, message = "x") => ({ ok: false, error: { status, message } });
const filled = {
  company_name: "PT Rudi Jaya",
  contact_name: "Rudi",
  contact_email: "rudi@rudi.id",
  contact_phone: "081234567890",
  contact_title: "",
  project_title: "Toko online",
  project_type: "website",
  goals: "Jualan",
  scope: "Katalog",
  target_users: "",
  references: "",
  target_date: null,
  budget_range: null,
};

const type = (label: string, value: string) => userEvent.type(screen.getByLabelText(label), value);

async function fillStepOne() {
  await userEvent.type(await screen.findByLabelText("Nama perusahaan / instansi"), "PT Maju");
  await type("Nama Anda", "Ani");
  await type("Email", "ani@maju.id");
  await type("WhatsApp", "081234567890");
}

async function fillStepTwo() {
  await type("Judul project", "Toko");
  await userEvent.click(screen.getByTestId("intake-project-type"));
  await userEvent.click(await screen.findByRole("option", { name: "Website" }));
  await type("Tujuan project", "Jualan");
  await type("Ruang lingkup / fitur utama", "Katalog");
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

  it("walks the three public steps, validates, and shows the thank-you", async () => {
    getIntakeAction.mockResolvedValue(ok(view()));
    submitIntakeAction.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
    renderWithProviders(<IntakeFormPage token="t" />);

    expect(await screen.findByTestId("intake-label")).toHaveTextContent("Agensi Maju");
    expect(screen.getByText("Langkah 1 dari 3")).toBeInTheDocument();
    // The honeypot is a real, unfocusable, invisible field.
    const honeypot = screen.getByTestId("intake-honeypot");
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot).toHaveAttribute("autocomplete", "off");
    expect(honeypot.closest("[aria-hidden]")).not.toBeNull();
    // No draft button for public links.
    expect(screen.queryByRole("button", { name: "Simpan draf" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));
    expect(await screen.findAllByText("Nama perusahaan wajib diisi")).not.toHaveLength(0);
    expect(screen.queryByLabelText("Judul project")).toBeNull();

    await fillStepOne();
    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));
    await fillStepTwo();
    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));

    // Arriving on the last step must not submit by itself (the Lanjut button turns into Kirim).
    const send = await screen.findByRole("button", { name: /Kirim/ });
    expect(submitIntakeAction).not.toHaveBeenCalled();
    await userEvent.click(send);
    expect(await screen.findByText(THANK_YOU_COPY)).toBeInTheDocument();
    expect(submitIntakeAction).toHaveBeenCalledWith(
      "t",
      expect.objectContaining({
        company_name: "PT Maju",
        project_type: "website",
        website: "",
      })
    );
    expect(saveIntakeDraftAction).not.toHaveBeenCalled();
  });

  it("toasts a submit failure and stays on the form", async () => {
    getIntakeAction.mockResolvedValue(ok(view()));
    submitIntakeAction.mockResolvedValue(fail(429, "x"));
    renderWithProviders(<IntakeFormPage token="t" />);
    await fillStepOne();
    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));
    await fillStepTwo();
    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));
    await userEvent.click(await screen.findByRole("button", { name: /Kirim/ }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Terlalu banyak percobaan, coba lagi sebentar lagi.")
    );
    expect(screen.getByRole("button", { name: /Kirim/ })).toBeInTheDocument();
  });

  it("restores an invite draft, saves on step change and on the button, and uploads on step 4", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", label: "Rudi Jaya", intake: filled, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(
      ok(view({ kind: "invite", intake: filled, status: "draft" }))
    );
    renderWithProviders(<IntakeFormPage token="inv" />);

    expect(await screen.findByDisplayValue("PT Rudi Jaya")).toBeInTheDocument();
    expect(screen.getByText("Langkah 1 dari 4")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Simpan draf" }));
    await waitFor(() => expect(saveIntakeDraftAction).toHaveBeenCalledTimes(1));
    expect(saveIntakeDraftAction.mock.calls[0][1]).not.toHaveProperty("website");
    expect(toast.success).toHaveBeenCalledWith("Draf tersimpan");

    await userEvent.click(screen.getByRole("button", { name: /Lanjut/ }));
    await waitFor(() => expect(saveIntakeDraftAction).toHaveBeenCalledTimes(2));
    await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    expect(await screen.findByTestId("intake-dropzone")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kirim/ })).toBeInTheDocument();

    // Going back saves again.
    await userEvent.click(screen.getByRole("button", { name: /Kembali/ }));
    await waitFor(() => expect(saveIntakeDraftAction).toHaveBeenCalledTimes(5));
  });

  it("does not trap the visitor when a draft save fails", async () => {
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", intake: filled, status: "draft" }))
    );
    saveIntakeDraftAction.mockResolvedValue(fail(429));
    renderWithProviders(<IntakeFormPage token="inv" />);
    await userEvent.click(await screen.findByRole("button", { name: /Lanjut/ }));
    expect(await screen.findByLabelText("Judul project")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("Terlalu banyak percobaan, coba lagi sebentar lagi.");
  });

  it("shows the uploaded files and the cap on step 4", async () => {
    const files = Array.from({ length: 5 }, (_, i) => ({
      id: `f${i}`,
      file_name: `berkas-${i}.pdf`,
      content_type: "application/pdf",
      size: 2048,
    }));
    getIntakeAction.mockResolvedValue(
      ok(view({ kind: "invite", intake: filled, status: "draft", files }))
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
          intake: { ...filled, budget_range: "lt_50jt", target_date: "2026-12-01" },
          status,
          files: [{ id: "f", file_name: "brief.pdf", content_type: "application/pdf", size: 1 }],
        })
      )
    );
    renderWithProviders(<IntakeFormPage token="inv" />);
    expect(await screen.findByText(label)).toBeInTheDocument();
    expect(screen.getByTestId("intake-summary")).toHaveTextContent("PT Rudi Jaya");
    expect(screen.getByTestId("intake-summary")).toHaveTextContent("< Rp50 juta");
    expect(screen.getByTestId("intake-summary")).toHaveTextContent("Website");
    expect(screen.queryByRole("button", { name: /Lanjut/ })).toBeNull();
  });

  it("says Lainnya for a custom type", async () => {
    getIntakeAction.mockResolvedValue(
      ok(
        view({
          kind: "invite",
          intake: { ...filled, project_type: "lainnya" },
          status: "submitted",
        })
      )
    );
    renderWithProviders(<IntakeFormPage token="inv" />);
    expect(await screen.findByTestId("intake-summary")).toHaveTextContent("Lainnya");
  });

  it("falls back to the raw error for a non-Api failure", async () => {
    getIntakeAction.mockRejectedValue(new ApiError("boom", 500));
    renderWithProviders(<IntakeFormPage token="t" />);
    expect(await screen.findByText("boom")).toBeInTheDocument();
  });
});
