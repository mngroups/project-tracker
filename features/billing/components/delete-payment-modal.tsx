"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingTextarea, Form } from "@mono/ui";
import { useForm } from "react-hook-form";
import { z } from "zod";

const formSchema = z.object({
  reason: z.string().trim().min(1, "Alasan wajib diisi").max(300, "Maksimal 300 karakter"),
});

type Props = {
  pending: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
};

/** Removing an online payment keeps the row, so it needs a reason. Mounted only while open. */
export function DeletePaymentModal({ pending, onClose, onConfirm }: Props) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: { reason: "" },
  });
  const submit = form.handleSubmit((v) => onConfirm(v.reason));

  return (
    <DynamicModal
      open
      onOpenChange={onClose}
      title="Hapus pembayaran Midtrans?"
      description="Pembayaran ditandai dihapus dan tidak dihitung lagi. Uangnya tidak dikembalikan otomatis."
      variant="danger"
      confirmLabel="Hapus"
      loading={pending}
      onConfirm={submit}
      testId="delete-payment-modal"
    >
      <Form {...form}>
        <form onSubmit={submit}>
          <FloatingTextarea
            control={form.control}
            name="reason"
            label="Alasan"
            aria-label="Alasan"
            maxLength={300}
          />
        </form>
      </Form>
    </DynamicModal>
  );
}
