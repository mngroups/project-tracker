"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  FloatingInput,
  FloatingTextarea,
  Form,
  FormDatePicker,
  StickyFormFooter,
} from "@mono/ui";
import { Eye, Loader2, Plus, Send, Trash2 } from "lucide-react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import {
  draftSubtotal,
  type InvoiceDraftFormValues,
  invoiceDraftFormSchema,
  rupiahDigits,
} from "../helpers/forms";
import { computeTotals, parseRupiahInput } from "../helpers/money";
import type { InvoiceDetail, InvoiceUpdateBody } from "../schema";
import { InvoiceTotals } from "./invoice-totals";

const toValues = (invoice: InvoiceDetail): InvoiceDraftFormValues => ({
  items: invoice.items.map((i) => ({
    description: i.description,
    qty: String(i.qty),
    unit_price: rupiahDigits(i.unit_price),
  })),
  notes: invoice.notes,
  issue_date: invoice.issue_date ?? "",
  due_date: invoice.due_date ?? "",
});

export const toUpdateBody = (v: InvoiceDraftFormValues): InvoiceUpdateBody => ({
  items: v.items.map((i) => ({
    description: i.description.trim(),
    qty: Number(i.qty),
    unit_price: parseRupiahInput(i.unit_price) ?? 0,
  })),
  notes: v.notes.trim(),
  issue_date: v.issue_date || null,
  due_date: v.due_date || null,
});

type Props = {
  invoice: InvoiceDetail;
  saving: boolean;
  onSave: (body: InvoiceUpdateBody) => void;
  /** Issue, saving pending edits first when there are any. */
  onIssue: (pending: InvoiceUpdateBody | null) => void;
  /** Preview the PDF, saving pending edits first when there are any. */
  onPreview: (pending: InvoiceUpdateBody | null) => void;
};

/** Editable draft: rows, notes and dates, with totals that follow every keystroke. */
export function InvoiceItemsEditor({ invoice, saving, onSave, onIssue, onPreview }: Props) {
  const form = useForm<InvoiceDraftFormValues>({
    resolver: zodResolver(invoiceDraftFormSchema),
    mode: "onChange",
    defaultValues: toValues(invoice),
  });
  const rows = useFieldArray({ control: form.control, name: "items" });
  const items = useWatch({ control: form.control, name: "items" });
  const totals = computeTotals(draftSubtotal(items ?? []), invoice.ppn_enabled);
  const { isDirty, isValid } = form.formState;

  const issue = form.handleSubmit((values) => onIssue(isDirty ? toUpdateBody(values) : null));
  const preview = form.handleSubmit((values) => onPreview(isDirty ? toUpdateBody(values) : null));

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => onSave(toUpdateBody(values)))}
        className="space-y-4"
      >
        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold">Rincian</legend>
          {rows.fields.map((field, index) => (
            <div
              key={field.id}
              className="grid gap-2 rounded-xl border p-3 md:grid-cols-[1fr_5rem_10rem_auto]"
            >
              <FloatingInput
                control={form.control}
                name={`items.${index}.description`}
                label="Deskripsi"
                aria-label={`Deskripsi ${index + 1}`}
              />
              <FloatingInput
                control={form.control}
                name={`items.${index}.qty`}
                label="Jumlah"
                aria-label={`Jumlah ${index + 1}`}
                inputMode="numeric"
              />
              <FloatingInput
                control={form.control}
                name={`items.${index}.unit_price`}
                label="Harga satuan"
                aria-label={`Harga satuan ${index + 1}`}
                inputMode="numeric"
                prefix="Rp"
              />
              <Button
                type="button"
                variant="ghost"
                className="min-h-10 justify-self-end"
                disabled={rows.fields.length === 1}
                onClick={() => rows.remove(index)}
                aria-label={`Hapus baris ${index + 1}`}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => rows.append({ description: "", qty: "1", unit_price: "" })}
          >
            <Plus />
            Tambah baris
          </Button>
        </fieldset>
        <InvoiceTotals totals={totals} ppnEnabled={invoice.ppn_enabled} />
        <div className="grid gap-3 md:grid-cols-2">
          <FormDatePicker
            control={form.control}
            name="issue_date"
            label="Tanggal terbit"
            placeholder="Saat diterbitkan"
            testId="invoice-issue-date"
          />
          <FormDatePicker
            control={form.control}
            name="due_date"
            label="Jatuh tempo"
            placeholder="Otomatis dari profil"
            testId="invoice-due-date"
          />
        </div>
        <FloatingTextarea control={form.control} name="notes" label="Catatan" />
        <StickyFormFooter surface="modal" className="flex flex-wrap justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            className="min-h-10"
            disabled={saving || !isValid}
            onClick={preview}
          >
            <Eye />
            Pratinjau PDF
          </Button>
          <Button
            type="submit"
            variant="outline"
            className="min-h-10"
            disabled={saving || !isDirty || !isValid}
          >
            {saving && <Loader2 className="animate-spin" />}
            Simpan
          </Button>
          <Button type="button" className="min-h-10" disabled={saving || !isValid} onClick={issue}>
            <Send />
            Terbitkan
          </Button>
        </StickyFormFooter>
      </form>
    </Form>
  );
}
