import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LETTERHEAD_MESSAGES, normalizeLetterhead } from "../normalize-letterhead";

const drawImage = vi.fn();
let blobSize = 500_000;
let bitmap = { width: 4419, height: 6250, close: vi.fn() };

beforeEach(() => {
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => bitmap)
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
    fillRect: vi.fn(),
    fillStyle: "",
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (
    this: HTMLCanvasElement,
    cb,
    type
  ) {
    cb(new Blob([new Uint8Array(blobSize)], { type }));
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  drawImage.mockClear();
  blobSize = 500_000;
  bitmap = { width: 4419, height: 6250, close: vi.fn() };
});

const png = () => new File([new Uint8Array(10)], "kop.png", { type: "image/png" });

describe("normalizeLetterhead", () => {
  it("redraws an A4 image at 300 dpi as a JPEG", async () => {
    const out = await normalizeLetterhead(png());
    expect(out.width).toBe(2480);
    expect(out.height).toBe(3508);
    expect(out.blob.type).toBe("image/jpeg");
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 2480, 3508);
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/jpeg",
      0.85
    );
  });

  it("rejects a square image", async () => {
    bitmap = { width: 1000, height: 1000, close: vi.fn() };
    await expect(normalizeLetterhead(png())).rejects.toThrow(LETTERHEAD_MESSAGES.ratio);
    expect(LETTERHEAD_MESSAGES.ratio).toBe("Gambar harus berukuran A4 (rasio 1:1,414)");
  });

  it("rejects a file that is not PNG or JPG", async () => {
    const gif = new File([new Uint8Array(1)], "kop.gif", { type: "image/gif" });
    await expect(normalizeLetterhead(gif)).rejects.toThrow(LETTERHEAD_MESSAGES.type);
  });

  it("rejects a result over 2 MB", async () => {
    blobSize = 2 * 1024 * 1024 + 1;
    await expect(normalizeLetterhead(png())).rejects.toThrow(LETTERHEAD_MESSAGES.size);
  });
});
