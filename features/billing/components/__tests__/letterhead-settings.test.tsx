import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = {
  listLetterheadsAction: vi.fn(),
  putLetterheadAction: vi.fn(),
  setLetterheadLayoutAction: vi.fn(),
  deleteLetterheadAction: vi.fn(),
  presignLetterheadAction: vi.fn(),
};
vi.mock("../../actions/billing.actions", () => actions);
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));
const normalizeLetterhead = vi.fn();
vi.mock("../../helpers/normalize-letterhead", async (importActual) => ({
  ...(await importActual<typeof import("../../helpers/normalize-letterhead")>()),
  normalizeLetterhead,
}));
const xhrTransport = vi.fn();
vi.mock("@mono/hooks/upload", async (importActual) => ({
  ...(await importActual<typeof import("@mono/hooks/upload")>()),
  xhrTransport,
}));

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

const { LetterheadSettingsPage } = await import("../letterhead-settings");
const { DEFAULT_LAYOUT } = await import("../../schema");

const fetchMock = vi.fn();
const letterhead = {
  id: "l1",
  doc_type: null,
  s3_key: "letterheads/org/kop.jpg",
  width: 2480,
  height: 3508,
  layout: { ...DEFAULT_LAYOUT, content: { ...DEFAULT_LAYOUT.content, top: 50 } },
  url: "https://s3/kop.jpg",
};

function renderPage() {
  return renderWithProviders(
    <PermissionsProvider permissions={["project.billing:manage"]}>
      <LetterheadSettingsPage />
    </PermissionsProvider>
  );
}

describe("letterhead settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockResolvedValue(new Response(new Blob(["%PDF"]), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("uploads a template: normalize, presign, upload, save with the default layout", async () => {
    actions.listLetterheadsAction.mockResolvedValue([]);
    const blob = new Blob(["jpg"], { type: "image/jpeg" });
    normalizeLetterhead.mockResolvedValue({ blob, width: 2480, height: 3508 });
    actions.presignLetterheadAction.mockResolvedValue({
      ok: true,
      data: { uploadId: "u1", url: "https://s3/up", s3_key: "letterheads/org/new.jpg" },
    });
    xhrTransport.mockResolvedValue(undefined);
    actions.putLetterheadAction.mockResolvedValue({ ok: true, data: letterhead });
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Belum ada template")).toBeInTheDocument();
    const file = new File([new Uint8Array(3)], "kop.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Unggah template"), file);
    await waitFor(() =>
      expect(actions.putLetterheadAction).toHaveBeenCalledWith({
        s3_key: "letterheads/org/new.jpg",
        width: 2480,
        height: 3508,
        layout: DEFAULT_LAYOUT,
      })
    );
    expect(normalizeLetterhead).toHaveBeenCalledWith(file);
    expect(actions.presignLetterheadAction).toHaveBeenCalledWith({
      filename: "kop.jpg",
      content_type: "image/jpeg",
      size: 3,
    });
    expect(xhrTransport).toHaveBeenCalledWith(
      expect.objectContaining({ url: "https://s3/up" }),
      expect.any(File),
      expect.any(Object)
    );
  });

  it("explains why an image was refused", async () => {
    actions.listLetterheadsAction.mockResolvedValue([]);
    normalizeLetterhead.mockRejectedValue(new Error("Gambar harus berukuran A4 (rasio 1:1,414)"));
    const user = userEvent.setup();
    renderPage();
    const input = await screen.findByLabelText("Unggah template");
    await user.upload(input, new File([new Uint8Array(1)], "x.png", { type: "image/png" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Gambar harus berukuran A4 (rasio 1:1,414)"
    );
    expect(actions.presignLetterheadAction).not.toHaveBeenCalled();
  });

  it("saves the layout in mm and restores the defaults", async () => {
    actions.listLetterheadsAction.mockResolvedValue([letterhead]);
    actions.setLetterheadLayoutAction.mockResolvedValue({ ok: true, data: letterhead });
    const user = userEvent.setup();
    renderPage();
    const top = await screen.findByLabelText("Margin atas (mm)");
    await waitFor(() => expect(top).toHaveValue("50"));
    await user.click(screen.getByRole("button", { name: "Kembalikan default" }));
    expect(top).toHaveValue("42");
    const left = screen.getByLabelText("Margin kiri (mm)");
    await user.clear(left);
    await user.type(left, "25");
    await user.click(screen.getByRole("button", { name: "Simpan tata letak" }));
    await waitFor(() =>
      expect(actions.setLetterheadLayoutAction).toHaveBeenCalledWith("l1", {
        ...DEFAULT_LAYOUT,
        content: { ...DEFAULT_LAYOUT.content, left: 25 },
      })
    );
  });

  it("previews the PDF with the layout being edited", async () => {
    actions.listLetterheadsAction.mockResolvedValue([letterhead]);
    renderPage();
    const frame = await screen.findByTitle("Pratinjau PDF", {}, { timeout: 3000 });
    expect(frame).toHaveAttribute("src", "blob:preview");
    expect(fetchMock).toHaveBeenCalledWith(
      "/pengaturan/template-dokumen/preview",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ layout: letterhead.layout, s3_key: null }),
      })
    );
  });

  it("shows the API's message when the preview fails", async () => {
    actions.listLetterheadsAction.mockResolvedValue([letterhead]);
    fetchMock.mockResolvedValue(new Response("Sesi berakhir, muat ulang halaman", { status: 401 }));
    renderPage();
    expect(
      await screen.findByText("Sesi berakhir, muat ulang halaman", {}, { timeout: 3000 })
    ).toBeInTheDocument();
  });
});
