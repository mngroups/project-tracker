"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  Form,
  PageHeader,
  Skeleton,
} from "@mono/ui";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { BANKS, bankChoice, OTHER_BANK } from "../banks";

import { useBillingProfile, useSaveBillingProfile } from "../hooks/use-billing";
import { type BillingProfile, billingProfileFormSchema } from "../schema";

/** `bank_choice` is the list's pick (or "Bank lain"); only `bank_name` is saved. */
const formSchema = billingProfileFormSchema.extend({ bank_choice: z.string() });
type Values = z.infer<typeof formSchema>;

const BANK_OPTIONS = [...BANKS, OTHER_BANK].map((b) => ({ value: b, label: b }));

const EMPTY: Values = {
  issuer_name: "",
  issuer_address: "",
  issuer_npwp: "",
  issuer_phone: "",
  issuer_email: "",
  bank_name: "",
  bank_choice: "",
  bank_account: "",
  bank_holder: "",
  invoice_prefix: "INV",
  default_due_days: "14",
  footer_note: "",
};

const toValues = (p: BillingProfile): Values => ({
  ...p,
  bank_choice: bankChoice(p.bank_name),
  issuer_npwp: p.issuer_npwp ?? "",
  issuer_phone: p.issuer_phone ?? "",
  issuer_email: p.issuer_email ?? "",
  default_due_days: String(p.default_due_days),
});

const orNull = (s: string) => s.trim() || null;
const toBody = (v: Values): BillingProfile => ({
  issuer_name: v.issuer_name.trim(),
  issuer_address: v.issuer_address.trim(),
  issuer_npwp: orNull(v.issuer_npwp),
  issuer_phone: orNull(v.issuer_phone),
  issuer_email: orNull(v.issuer_email),
  bank_name: v.bank_name.trim(),
  bank_account: v.bank_account.trim(),
  bank_holder: v.bank_holder.trim(),
  invoice_prefix: v.invoice_prefix.trim(),
  default_due_days: Number(v.default_due_days),
  footer_note: v.footer_note.trim(),
});

const SECTION = "space-y-3 rounded-2xl border bg-card p-4 md:p-6";
const HEADING = "text-base font-semibold";

/** Pengaturan → Profil penagihan: who issues the invoices and where clients pay. */
export function BillingProfilePage() {
  const { data, isLoading } = useBillingProfile();
  const save = useSaveBillingProfile();
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  useEffect(() => {
    if (data) form.reset(toValues(data));
  }, [data, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(toBody(values), {
      onSuccess: (saved) => form.reset(toValues(saved ?? toBody(values))),
    })
  );
  const { isDirty, isValid } = form.formState;
  const bankPick = form.watch("bank_choice");

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-6">
      <PageHeader
        title="Profil penagihan"
        subtitle="Data penerbit dan rekening yang tercetak di invoice"
        linkComponent={Link}
      />
      {isLoading ? (
        <div className="space-y-4" data-testid="profile-loading">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={submit} className="space-y-6">
            <section className={SECTION} aria-labelledby="profile-issuer">
              <h2 id="profile-issuer" className={HEADING}>
                Penerbit
              </h2>
              <FloatingInput control={form.control} name="issuer_name" label="Nama penerbit" />
              <FloatingTextarea control={form.control} name="issuer_address" label="Alamat" />
              <div className="grid gap-3 md:grid-cols-3">
                <FloatingInput control={form.control} name="issuer_npwp" label="NPWP" />
                <FloatingInput
                  control={form.control}
                  name="issuer_phone"
                  label="Telepon"
                  inputMode="tel"
                />
                <FloatingInput
                  control={form.control}
                  name="issuer_email"
                  label="Email"
                  type="email"
                />
              </div>
            </section>
            <section className={SECTION} aria-labelledby="profile-bank">
              <h2 id="profile-bank" className={HEADING}>
                Rekening pembayaran
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                <FloatingSelect
                  control={form.control}
                  name="bank_choice"
                  label="Bank"
                  searchable
                  searchPlaceholder="Cari bank"
                  options={BANK_OPTIONS}
                  onOptionSelect={({ value }) =>
                    // A listed bank is its own name; "Bank lain" starts a blank name to type.
                    form.setValue("bank_name", value === OTHER_BANK ? "" : value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                />
                {bankPick === OTHER_BANK && (
                  <FloatingInput control={form.control} name="bank_name" label="Nama bank" />
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <FloatingInput
                  control={form.control}
                  name="bank_account"
                  label="Nomor rekening"
                  inputMode="numeric"
                />
                <FloatingInput control={form.control} name="bank_holder" label="Atas nama" />
              </div>
            </section>
            <section className={SECTION} aria-labelledby="profile-invoice">
              <h2 id="profile-invoice" className={HEADING}>
                Invoice
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                <FloatingInput
                  control={form.control}
                  name="invoice_prefix"
                  label="Prefix nomor"
                  placeholder="INV"
                />
                <FloatingInput
                  control={form.control}
                  name="default_due_days"
                  label="Jatuh tempo (hari)"
                  inputMode="numeric"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Nomor invoice: {form.watch("invoice_prefix") || "INV"}/2026/12/0001
              </p>
              <FloatingTextarea
                control={form.control}
                name="footer_note"
                label="Catatan kaki invoice"
              />
            </section>
            {/* A plain row: the page-surface sticky footer sits under this app's floating bottom nav. */}
            <div className="flex justify-end gap-3 pt-2 max-md:[&>button]:w-full">
              <Button
                type="submit"
                className="min-h-10"
                disabled={save.isPending || !isDirty || !isValid}
              >
                {save.isPending && <Loader2 className="animate-spin" />}
                Simpan
              </Button>
            </div>
          </form>
        </Form>
      )}
    </div>
  );
}
