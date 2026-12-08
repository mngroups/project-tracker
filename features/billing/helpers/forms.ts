import { z } from "zod";

import { formatRupiah, parseRupiahInput } from "./money";

/** `400000` → `"400.000"`: what a rupiah field shows after the app fills it. */
export const rupiahDigits = (n: number) => formatRupiah(n).replace(/^-?Rp /, "");

/** Today's calendar date in Jakarta, `YYYY-MM-DD` — the API bills on Jakarta days too. */
export const jakartaToday = (now = new Date()) =>
  now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

const rupiahText = (message: string) =>
  z.string().refine((v) => parseRupiahInput(v) !== null, message);

export const invoiceDraftFormSchema = z.object({
  items: z
    .array(
      z.object({
        description: z
          .string()
          .trim()
          .min(1, "Deskripsi wajib diisi")
          .max(300, "Maksimal 300 karakter"),
        qty: z.string().regex(/^[1-9]\d{0,5}$/, "Jumlah minimal 1"),
        unit_price: rupiahText("Harga wajib diisi"),
      })
    )
    .min(1, "Minimal satu baris"),
  notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
  issue_date: z.string(),
  due_date: z.string(),
});
export type InvoiceDraftFormValues = z.infer<typeof invoiceDraftFormSchema>;

export const paymentFormSchema = z.object({
  paid_on: z.string().min(1, "Tanggal wajib diisi"),
  amount_received: rupiahText("Jumlah diterima wajib diisi"),
  pph23_withheld: z.string(),
  reference: z.string().trim().max(200, "Maksimal 200 karakter"),
});
export type PaymentFormValues = z.infer<typeof paymentFormSchema>;

/** Subtotal of the draft rows as typed; rows not yet valid count as zero. */
export function draftSubtotal(items: InvoiceDraftFormValues["items"]): number {
  return items.reduce((sum, row) => {
    const qty = Number(row.qty);
    const price = parseRupiahInput(row.unit_price) ?? 0;
    return sum + (Number.isInteger(qty) && qty > 0 ? qty * price : 0);
  }, 0);
}

const mm = (max: number, min = 0) =>
  z
    .string()
    .regex(/^\d{1,3}(\.\d)?$/, "Isi angka mm")
    .refine((v) => Number(v) >= min && Number(v) <= max, `Isi ${min}–${max} mm`);

/** Letterhead layout as typed, in mm; ranges mirror the API's. */
export const layoutFormSchema = z.object({
  logo_x: mm(210),
  logo_y: mm(297),
  logo_max_height: mm(100, 1),
  logo_max_width: mm(200, 1),
  top: mm(150),
  bottom: mm(150),
  left: mm(80),
  right: mm(80),
  logo_first_page_only: z.boolean(),
});
export type LayoutFormValues = z.infer<typeof layoutFormSchema>;

type Layout = {
  logo: { x: number; y: number; maxHeight: number; maxWidth: number };
  content: { top: number; bottom: number; left: number; right: number };
  logoFirstPageOnly: boolean;
};

export const toLayoutForm = (l: Layout): LayoutFormValues => ({
  logo_x: String(l.logo.x),
  logo_y: String(l.logo.y),
  logo_max_height: String(l.logo.maxHeight),
  logo_max_width: String(l.logo.maxWidth),
  top: String(l.content.top),
  bottom: String(l.content.bottom),
  left: String(l.content.left),
  right: String(l.content.right),
  logo_first_page_only: l.logoFirstPageOnly,
});

export const fromLayoutForm = (v: LayoutFormValues): Layout => ({
  logo: {
    x: Number(v.logo_x),
    y: Number(v.logo_y),
    maxHeight: Number(v.logo_max_height),
    maxWidth: Number(v.logo_max_width),
  },
  content: {
    top: Number(v.top),
    bottom: Number(v.bottom),
    left: Number(v.left),
    right: Number(v.right),
  },
  logoFirstPageOnly: v.logo_first_page_only,
});
