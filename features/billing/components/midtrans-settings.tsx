"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, DynamicModal, FloatingInput, Form, Skeleton, StatusLabel } from "@mono/ui";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { SecretValue } from "@/features/intakes/components/share-actions";

import { usePaymentGateway, usePaymentGatewayMutations } from "../hooks/use-billing";
import {
  type PaymentGateway,
  type PaymentGatewayFormValues,
  paymentGatewayFormSchema,
} from "../schema";

const SECTION = "space-y-4 rounded-2xl border bg-card p-4 md:p-6";

function GatewayPanel({ gateway }: { gateway: PaymentGateway }) {
  const { save, disconnect } = usePaymentGatewayMutations();
  const [confirming, setConfirming] = useState(false);
  const form = useForm<PaymentGatewayFormValues>({
    resolver: zodResolver(paymentGatewayFormSchema),
    mode: "onChange",
    defaultValues: { server_key: "", signature_key: "", client_key: gateway.client_key ?? "" },
  });

  const submit = form.handleSubmit((values) =>
    save.mutate(values, {
      // The secrets are write-only: nothing typed stays on screen (or in the mutation cache).
      onSuccess: (saved) => {
        form.reset({ server_key: "", signature_key: "", client_key: saved.client_key ?? "" });
        save.reset();
      },
    })
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusLabel tone={gateway.connected ? "success" : "default"}>
            {gateway.connected ? "Terhubung" : "Belum terhubung"}
          </StatusLabel>
          {gateway.mode && (
            <StatusLabel tone={gateway.mode === "sandbox" ? "warning" : "info"}>
              {gateway.mode === "sandbox" ? "Mode uji" : "Produksi"}
            </StatusLabel>
          )}
        </div>
        {gateway.connected && (
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => setConfirming(true)}
          >
            Putuskan
          </Button>
        )}
      </div>
      {gateway.mode === "sandbox" && (
        <p role="note" className="rounded-xl border bg-muted/40 p-3 text-sm">
          MODE UJI — tidak ada uang sungguhan
        </p>
      )}
      {gateway.webhook_url && <SecretValue label="Webhook URL" value={gateway.webhook_url} />}
      <Form {...form}>
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Ketiga kunci ada di dashboard Midtrans, menu Settings → Access Keys. Server Key dan
            Signature Key tidak ditampilkan lagi setelah disimpan
            {gateway.connected && "; isi ulang ketiganya untuk mengganti"}.
          </p>
          <FloatingInput
            control={form.control}
            name="server_key"
            label="Server Key"
            aria-label="Server Key"
            type="password"
            autoComplete="new-password"
          />
          <FloatingInput
            control={form.control}
            name="signature_key"
            label="Signature Key"
            aria-label="Signature Key"
            type="password"
            autoComplete="new-password"
          />
          <FloatingInput
            control={form.control}
            name="client_key"
            label="Client Key"
            aria-label="Client Key"
            autoComplete="off"
          />
          <div className="flex justify-end max-md:[&>button]:w-full">
            <Button
              type="submit"
              className="min-h-10"
              disabled={save.isPending || !form.formState.isValid}
            >
              {save.isPending && <Loader2 className="animate-spin" />}
              {gateway.connected ? "Ganti kunci" : "Hubungkan"}
            </Button>
          </div>
        </form>
      </Form>
      <DynamicModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Putuskan Midtrans?"
        description="Klien tidak bisa lagi membayar online lewat link invoice sampai akun dihubungkan kembali."
        variant="danger"
        confirmLabel="Putuskan"
        loading={disconnect.isPending}
        onConfirm={() => disconnect.mutate(undefined, { onSuccess: () => setConfirming(false) })}
        testId="gateway-disconnect-confirm"
      />
    </>
  );
}

/** Pengaturan → Penagihan: the org's own Midtrans account for online invoice payments. */
export function MidtransSettings() {
  const { data, isLoading, refetch } = usePaymentGateway();

  return (
    <section
      className={`mx-auto w-full max-w-3xl min-w-0 ${SECTION}`}
      aria-labelledby="midtrans-settings"
    >
      <h2 id="midtrans-settings" className="text-base font-semibold">
        Pembayaran online (Midtrans)
      </h2>
      {isLoading ? (
        <div data-testid="gateway-loading">
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : !data ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Gagal memuat pengaturan Midtrans.</p>
          <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : !data.enabled ? (
        <p className="text-sm">Pembayaran online belum diaktifkan</p>
      ) : (
        <GatewayPanel
          // A connect or disconnect starts the form over.
          key={data.connected ? "on" : "off"}
          gateway={data}
        />
      )}
    </section>
  );
}
