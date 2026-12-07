"use client";

import { useCan } from "@mono/auth/react";
import { useModalParam, useModalToggle } from "@mono/hooks/next";
import { Button, Skeleton, TableEmptyState } from "@mono/ui";
import { AlertTriangle, Settings2 } from "lucide-react";

import { useBillingMutations, useProjectBilling } from "../hooks/use-billing";
import { SCHEME_LABEL } from "../schema";
import { BillingEmptyState } from "./billing-empty-state";
import { BILLING_SETUP_MODAL, BillingSetupModal } from "./billing-setup-form";
import { BillingSummaryTiles } from "./billing-summary-tiles";
import { InvoiceList } from "./invoice-list";
import { INVOICE_MODAL, InvoiceModal } from "./invoice-modal";
import { TermsTable } from "./terms-table";

type ProjectRef = { id: string; milestones: readonly { id: string; title: string }[] };

export function BillingTab({ project }: { project: ProjectRef }) {
  const canManage = useCan("project.billing:manage");
  const { data, isLoading, refetch } = useProjectBilling(project.id);
  const { draftInvoice } = useBillingMutations(project.id);
  const { openModal } = useModalParam([INVOICE_MODAL] as const);
  const openInvoice = (invoiceId: string) => openModal(INVOICE_MODAL, invoiceId);
  const [, setSetupOpen] = useModalToggle(BILLING_SETUP_MODAL);

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid="billing-loading">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }
  if (!data) {
    return (
      <div className="space-y-3 rounded-xl border bg-card p-5 text-center">
        <TableEmptyState message="Gagal memuat pembayaran" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  }

  const hasScheme = data.contract_value !== null || data.terms.length > 0;
  const openSetup = () => setSetupOpen(true);

  return (
    <div className="min-w-0 space-y-6">
      {!hasScheme && data.invoices.length === 0 ? (
        <BillingEmptyState onSetup={canManage ? openSetup : undefined} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {data.payment_scheme ? SCHEME_LABEL[data.payment_scheme] : "Tanpa skema"}
              {data.ppn_enabled && " · PPN 11%"}
            </p>
            {canManage && (
              <Button variant="outline" className="min-h-10" onClick={openSetup}>
                <Settings2 />
                Ubah skema
              </Button>
            )}
          </div>
          <BillingSummaryTiles totals={data.totals} />
          {canManage && !data.sum_matches && data.payment_scheme !== "retainer" && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              Total termin belum sama dengan nilai kontrak
            </div>
          )}
          {data.terms.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold">Termin pembayaran</h2>
              <TermsTable
                terms={data.terms}
                milestones={project.milestones}
                canManage={canManage}
                onOpenInvoice={openInvoice}
                onDraft={(termId) =>
                  draftInvoice.mutate(termId, { onSuccess: (inv) => openInvoice(inv.id) })
                }
                draftingId={draftInvoice.isPending ? (draftInvoice.variables ?? null) : null}
              />
            </section>
          )}
          <section className="space-y-3">
            <h2 className="text-base font-semibold">Invoice</h2>
            <InvoiceList invoices={data.invoices} onOpen={openInvoice} />
          </section>
        </>
      )}
      <InvoiceModal projectId={project.id} />
      {canManage && (
        <BillingSetupModal projectId={project.id} milestones={project.milestones} billing={data} />
      )}
    </div>
  );
}
