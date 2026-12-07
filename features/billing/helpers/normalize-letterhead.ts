/** A4 at 300 dpi: big enough to print sharp, small enough to upload quickly. */
export const LETTERHEAD_WIDTH = 2480;
export const LETTERHEAD_HEIGHT = 3508;
const A4_RATIO = 297 / 210;
const MAX_BYTES = 2 * 1024 * 1024;

export const LETTERHEAD_MESSAGES = {
  type: "Gunakan gambar PNG atau JPG",
  ratio: "Gambar harus berukuran A4 (rasio 1:1,414)",
  size: "Gambar terlalu besar setelah dikompres (maks. 2 MB)",
  read: "Gambar tidak dapat dibaca",
} as const;

/**
 * Scales a letterhead to A4 300 dpi JPEG (q 0.85) in the browser, so a 4419×6250 PNG of a few
 * MB uploads as a few hundred KB. The API checks the ratio again.
 */
export async function normalizeLetterhead(
  file: File
): Promise<{ blob: Blob; width: typeof LETTERHEAD_WIDTH; height: typeof LETTERHEAD_HEIGHT }> {
  if (file.type !== "image/png" && file.type !== "image/jpeg") {
    throw new Error(LETTERHEAD_MESSAGES.type);
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(LETTERHEAD_MESSAGES.read);
  }
  try {
    const ratio = bitmap.height / bitmap.width;
    if (Math.abs(ratio - A4_RATIO) / A4_RATIO > 0.02) throw new Error(LETTERHEAD_MESSAGES.ratio);

    const canvas = document.createElement("canvas");
    canvas.width = LETTERHEAD_WIDTH;
    canvas.height = LETTERHEAD_HEIGHT;
    const ctx = canvas.getContext("2d");
    /* v8 ignore next -- @preserve a 2D context is only missing in exotic browsers */
    if (!ctx) throw new Error(LETTERHEAD_MESSAGES.read);
    // JPEG has no alpha: paint transparent areas white, not black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, LETTERHEAD_WIDTH, LETTERHEAD_HEIGHT);
    ctx.drawImage(bitmap, 0, 0, LETTERHEAD_WIDTH, LETTERHEAD_HEIGHT);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85)
    );
    /* v8 ignore next -- @preserve toBlob yields null only for a zero-size canvas */
    if (!blob) throw new Error(LETTERHEAD_MESSAGES.read);
    if (blob.size > MAX_BYTES) throw new Error(LETTERHEAD_MESSAGES.size);
    return { blob, width: LETTERHEAD_WIDTH, height: LETTERHEAD_HEIGHT };
  } finally {
    bitmap.close();
  }
}
