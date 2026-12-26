"use client";

import { useCan } from "@mono/auth/react";
import { useModalParam } from "@mono/hooks/next";
import { Button, DynamicModal, Skeleton, StatusLabel, Switch } from "@mono/ui";
import { FilePreviewer } from "@mono/ui/file-previewer";
import { Ban, CreditCard, Download, Eye, Plus } from "lucide-react";
import { useState } from "react";

import { formatProjectDate } from "@/features/projects/helpers/format-date";

import { formatRupiah } from "../helpers/money";
import { useInvoice, useInvoiceMutations } from "../hooks/use-billing";
import {
  INVOICE_STATUS_LABEL,
  INVOICE_STATUS_TONE,
  type InvoiceDetail,
  type InvoiceUpdateBody,
} from "../schema";
import { InvoiceItemsEditor } from "./invoice-items-editor";
import { invoicePdfHref } from "./invoice-list";
import { InvoiceTotals } from "./invoice-totals";
import { PayLinkActions } from "./pay-link-actions";
import { PaymentForm } from "./payment-form";
import { PaymentList } from "./payment-list";

export const INVOICE_MODAL = "invoice";
const MODES = [INVOICE_MODAL] as const;

function ReadOnlyInvoice({ invoice }: { invoice: InvoiceDetail }) {
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">Tanggal terbit</dt>
          <dd>{formatProjectDate(invoice.issue_date)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Jatuh tempo</dt>
          <dd>{formatProjectDate(invoice.due_date)}</dd>
        </div>
      </dl>
      <ul className="divide-y rounded-xl border text-sm" aria-label="Rincian">
        {invoice.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3 p-3">
            <span className="min-w-0 break-words">
              {item.description}
              {item.qty > 1 && (
                <span className="text-muted-foreground">
                  {" "}
                  · {item.qty} × {formatRupiah(item.unit_price)}
                </span>
              )}
            </span>
            <span className="shrink-0 tabular-nums">{formatRupiah(item.amount)}</span>
          </li>
        ))}
      </ul>
      <InvoiceTotals totals={invoice} ppnEnabled={invoice.ppn_enabled} />
      {invoice.settled > 0 && (
        <p className="text-sm">
          Sudah dibayar{" "}
          <span className="font-semibold tabular-nums">{formatRupiah(invoice.settled)}</span>
        </p>
      )}
      {invoice.notes && <p className="text-sm break-words whitespace-pre-line">{invoice.notes}</p>}
    </div>
  );
}

/** One invoice: the team edits a draft, issues it and records payments; clients only read. */
export function InvoiceModal({ projectId: knownProjectId }: { projectId?: string }) {
  const { modal, closeModal } = useModalParam(MODES);
  const id = modal?.target ?? null;
  const canManage = useCan("project.billing:manage");
  const { data: invoice, isLoading } = useInvoice(id);
  // The org-wide pages have no project of their own; the invoice names it.
  const projectId = knownProjectId ?? invoice?.project_id ?? "";
  const m = useInvoiceMutations(projectId, id ?? "");
  const [paying, setPaying] = useState(false);
  /** Cache-buster of the open preview; null while closed. */
  const [preview, setPreview] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<
    null | { kind: "issue"; pending: InvoiceUpdateBody | null } | { kind: "void" }
  >(null);

  const close = () => {
    setPaying(false);
    setPreview(null);
    closeModal();
  };

  const openPreview = async (pending: InvoiceUpdateBody | null) => {
    if (pending) await m.update.mutateAsync(pending);
    setPreview(Date.now());
  };

  const issue = async (pending: InvoiceUpdateBody | null) => {
    if (pending) await m.update.mutateAsync(pending);
    await m.issue.mutateAsync(pending?.issue_date ?? invoice?.issue_date ?? undefined);
    setConfirm(null);
    close();
  };

  const isDraft = invoice?.status === "draft";
  const editable = canManage && isDraft;
  /** The client's own "pay now"; staff copy the link instead. */
  const canPay = !canManage && !!invoice?.pay_url;
  const live = !!invoice && invoice.status !== "draft" && invoice.status !== "void";
  // A payment can still arrive after a void; staff must be able to see and remove it.
  const showPayments =
    canManage && (live || (invoice?.status === "void" && invoice.payments.length > 0));
  // A deleted online payment stays listed but counts for nothing.
  const hasPayments = invoice?.payments.some((p) => !p.deleted) ?? false;

  return (
    <>
      <DynamicModal
        open={!!modal && confirm === null && preview === null}
        onOpenChange={close}
        title={invoice?.number ?? "Draft invoice"}
        description={invoice ? INVOICE_STATUS_LABEL[invoice.status] : undefined}
        testId="invoice-modal"
      >
        {isLoading || !invoice ? (
          <div className="space-y-3" data-testid="invoice-loading">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : editable ? (
          <InvoiceItemsEditor
            key={invoice.id}
            invoice={invoice}
            saving={m.update.isPending || m.issue.isPending}
            onSave={(body) => m.update.mutate(body)}
            onIssue={(pending) => setConfirm({ kind: "issue", pending })}
            onPreview={(pending) => openPreview(pending).catch(() => undefined)}
          />
        ) : (
          <div className="space-y-5">
            <StatusLabel tone={INVOICE_STATUS_TONE[invoice.status]}>
              {INVOICE_STATUS_LABEL[invoice.status]}
            </StatusLabel>
            <ReadOnlyInvoice invoice={invoice} />
            {canManage && invoice.pay_url && (
              <PayLinkActions
                payUrl={invoice.pay_url}
                rotating={m.rotatePayLink.isPending}
                onRotate={(done) => m.rotatePayLink.mutate(undefined, { onSuccess: done })}
              />
            )}
            {canManage && live && !hasPayments && (
              <label className="flex min-h-10 items-center gap-3 text-sm">
                <Switch
                  checked={invoice.pph23_enabled}
                  disabled={m.setPph23.isPending}
                  onCheckedChange={(on) => m.setPph23.mutate(on)}
                />
                PPh 23 dipotong klien (2% × subtotal)
              </label>
            )}
            {showPayments && (
              <section className="space-y-3" aria-labelledby="invoice-payments">
                <h3 id="invoice-payments" className="text-sm font-semibold">
                  Pembayaran
                </h3>
                <PaymentList
                  projectId={projectId}
                  invoiceId={invoice.id}
                  payments={invoice.payments}
                  removingId={
                    m.removePayment.isPending
                      ? (m.removePayment.variables?.paymentId ?? null)
                      : null
                  }
                  onRemove={(paymentId, reason, done) =>
                    m.removePayment.mutate({ paymentId, reason }, { onSuccess: done })
                  }
                />
                {!live ? null : paying ? (
                  <PaymentForm
                    subtotal={invoice.subtotal}
                    pending={m.addPayment.isPending}
                    onCancel={() => setPaying(false)}
                    onSubmit={(body) =>
                      m.addPayment.mutate(body, { onSuccess: () => setPaying(false) })
                    }
                  />
                ) : (
                  invoice.status !== "paid" && (
                    <Button variant="outline" className="min-h-10" onClick={() => setPaying(true)}>
                      <Plus />
                      Catat pembayaran
                    </Button>
                  )
                )}
              </section>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {canManage && live && (
                <div className="mr-auto space-y-1">
                  <Button
                    variant="ghost"
                    className="min-h-10 text-destructive"
                    disabled={hasPayments}
                    onClick={() => setConfirm({ kind: "void" })}
                  >
                    <Ban />
                    Batalkan invoice
                  </Button>
                  {hasPayments && (
                    <p className="text-xs text-muted-foreground">
                      Hapus pembayaran dulu untuk membatalkan invoice.
                    </p>
                  )}
                </div>
              )}
              {invoice.status !== "void" && (
                <Button
                  variant="outline"
                  className="min-h-10"
                  onClick={() => setPreview(Date.now())}
                >
                  <Eye />
                  Pratinjau
                </Button>
              )}
              {invoice.status !== "void" && (
                <Button asChild className="min-h-10" variant={canPay ? "outline" : "default"}>
                  <a href={invoicePdfHref(invoice.id)} target="_blank" rel="noopener">
                    <Download />
                    Unduh PDF
                  </a>
                </Button>
              )}
              {canPay && (
                <Button asChild className="min-h-10">
                  <a href={invoice.pay_url ?? undefined} target="_blank" rel="noopener">
                    <CreditCard />
                    Bayar online
                  </a>
                </Button>
              )}
            </div>
          </div>
        )}
      </DynamicModal>
      {id && (
        <FilePreviewer
          open={!!modal && preview !== null}
          onOpenChange={(open) => !open && setPreview(null)}
          title="Pratinjau PDF"
          files={[
            {
              id,
              name: `${invoice?.number?.replaceAll("/", "-") ?? "Draft invoice"}.pdf`,
              url: `${invoicePdfHref(id)}?v=${preview}`,
              mimeType: "application/pdf",
            },
          ]}
        />
      )}
      <DynamicModal
        open={confirm?.kind === "issue"}
        onOpenChange={() => setConfirm(null)}
        title="Terbitkan invoice?"
        description="Nomor invoice diberikan dan nilainya dikunci. Klien dapat melihat dan mengunduhnya."
        confirmLabel="Terbitkan"
        loading={m.update.isPending || m.issue.isPending}
        onConfirm={() => {
          if (confirm?.kind === "issue") issue(confirm.pending).catch(() => setConfirm(null));
        }}
        testId="invoice-issue-confirm"
      />
      <DynamicModal
        open={confirm?.kind === "void"}
        onOpenChange={() => setConfirm(null)}
        title="Batalkan invoice?"
        description="Invoice ditandai batal dan termin kembali terjadwal. Nomornya tidak dipakai ulang."
        variant="danger"
        confirmLabel="Batalkan invoice"
        loading={m.voidInvoice.isPending}
        onConfirm={() =>
          m.voidInvoice.mutate(undefined, {
            onSuccess: () => {
              setConfirm(null);
              close();
            },
            onError: () => setConfirm(null),
          })
        }
        testId="invoice-void-confirm"
      />
    </>
  );
}
