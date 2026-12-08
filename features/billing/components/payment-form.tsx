"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingInput, Form, FormDatePicker } from "@mono/ui";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import {
  jakartaToday,
  type PaymentFormValues,
  paymentFormSchema,
  rupiahDigits,
} from "../helpers/forms";
import { parseRupiahInput } from "../helpers/money";
import type { PaymentBody } from "../schema";

type Props = {
  subtotal: number;
  pending: boolean;
  onSubmit: (body: PaymentBody) => void;
  onCancel: () => void;
};

/** One payment as the bank shows it: what arrived, plus PPh 23 the client withheld. */
export function PaymentForm({ subtotal, pending, onSubmit, onCancel }: Props) {
  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    mode: "onChange",
    defaultValues: {
      paid_on: jakartaToday(),
      amount_received: "",
      pph23_withheld: "",
      reference: "",
    },
  });

  const submit = form.handleSubmit((v) =>
    onSubmit({
      paid_on: v.paid_on,
      amount_received: parseRupiahInput(v.amount_received) ?? 0,
      pph23_withheld: parseRupiahInput(v.pph23_withheld) ?? 0,
      reference: v.reference.trim(),
    })
  );

  return (
    <Form {...form}>
      <form
        onSubmit={submit}
        className="space-y-3 rounded-xl border p-3"
        aria-label="Catat pembayaran"
      >
        <FormDatePicker
          control={form.control}
          name="paid_on"
          label="Tanggal bayar"
          testId="payment-date"
        />
        <FloatingInput
          control={form.control}
          name="amount_received"
          label="Diterima"
          aria-label="Diterima"
          inputMode="numeric"
          prefix="Rp"
        />
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <FloatingInput
              control={form.control}
              name="pph23_withheld"
              label="PPh 23 dipotong"
              aria-label="PPh 23 dipotong"
              inputMode="numeric"
              prefix="Rp"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-10 shrink-0"
            onClick={() =>
              form.setValue("pph23_withheld", rupiahDigits(Math.floor((subtotal * 2) / 100)), {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            Hitung 2%
          </Button>
        </div>
        <FloatingInput
          control={form.control}
          name="reference"
          label="Referensi"
          aria-label="Referensi"
        />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={onCancel}
            disabled={pending}
          >
            Batal
          </Button>
          <Button type="submit" className="min-h-10" disabled={pending || !form.formState.isValid}>
            {pending && <Loader2 className="animate-spin" />}
            Simpan pembayaran
          </Button>
        </div>
      </form>
    </Form>
  );
}
