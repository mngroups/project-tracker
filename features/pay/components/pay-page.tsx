"use client";

import { Button, Skeleton, StatusLabel } from "@mono/ui";
import { cn } from "@mono/utils";
import { Clock, FileDown } from "lucide-react";
import { useState } from "react";

import { CAPTION } from "@/components/section-title";
import { formatRupiah } from "@/features/billing/helpers/money";
import { intakeErrorCopy, isLinkDead } from "@/features/intake/helpers/error-copy";
import { formatProjectDate } from "@/features/projects/helpers/format-date";

import { usePay } from "../hooks/use-pay";
import { type PayView, payPdfUrl } from "../schema";

export { POLL_EVERY_MS, POLL_FOR_MS } from "../hooks/use-pay";

export const SANDBOX_COPY = "MODE UJI — tidak ada uang sungguhan";
export const WAITING_COPY = "Menunggu konfirmasi pembayaran";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-muted/30 px-4 pt-6 pb-[calc(2rem+var(--safe-bottom))] md:py-12">
      <div className="mx-auto w-full max-w-lg min-w-0 space-y-4">{children}</div>
    </main>
  );
}

/** The org's logo, or its name when it has none (the logo URL may answer 404). */
function OrgBrand({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const [broken, setBroken] = useState(false);
  if (!logoUrl || broken) return <p className="text-lg font-semibold break-words">{name}</p>;
  return (
    // biome-ignore lint/performance/noImgElement: cross-origin logo from the auth portal; next/image would need a remotePatterns entry per deployment.
    <img
      src={logoUrl}
      alt={name}
      onError={() => setBroken(true)}
      className="h-10 w-auto max-w-48 object-contain"
    />
  );
}

/** `wrap` is for bank details, whose values can be long; money values stay on one line. */
function Row({ label, value, wrap }: { label: string; value: string; wrap?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={cn("text-muted-foreground", wrap ? "shrink-0" : "min-w-0 break-words")}>
        {label}
      </dt>
      <dd className={cn("text-right tabular-nums", wrap ? "min-w-0 break-words" : "shrink-0")}>
        {value}
      </dd>
    </div>
  );
}

function Amounts({ view }: { view: PayView }) {
  return (
    <dl className="space-y-2 text-sm">
      <Row label="Total" value={formatRupiah(view.total)} />
      {view.settled > 0 && <Row label="Sudah dibayar" value={formatRupiah(-view.settled)} />}
      {view.state !== "void" && (
        <>
          {view.pph23.enabled && view.pph23.amount > 0 && (
            <Row
              label={`PPh 23 (2% × ${formatRupiah(view.pph23.base)})`}
              value={formatRupiah(-view.pph23.amount)}
            />
          )}
          {view.state !== "paid" && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-t pt-3">
              <dt className="font-medium">Jumlah yang harus dibayar</dt>
              <dd className="text-2xl font-bold tabular-nums">{formatRupiah(view.amount_due)}</dd>
            </div>
          )}
        </>
      )}
    </dl>
  );
}

function BankDetails({ view }: { view: PayView }) {
  return (
    <div className="space-y-3 rounded-2xl border bg-muted/40 p-4 text-sm">
      <p>
        Pembayaran online tidak tersedia untuk invoice ini.{" "}
        {view.bank ? "Silakan transfer ke rekening berikut atau" : "Silakan"} hubungi{" "}
        {view.org_name}.
      </p>
      {view.bank && (
        <dl className="space-y-1">
          <Row label="Bank" value={view.bank.name} wrap />
          <Row label="Nomor rekening" value={view.bank.account} wrap />
          <Row label="Atas nama" value={view.bank.holder} wrap />
        </dl>
      )}
    </div>
  );
}

function Invoice({ token }: { token: string }) {
  const {
    view: { data, isLoading, error, refetch },
    checkout,
    waiting,
  } = usePay(token);

  if (isLoading) {
    return (
      <div data-testid="pay-skeleton" className="space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    );
  }
  // A failed re-read keeps the invoice already on screen.
  if (!data) {
    return (
      <div role="status" className="space-y-3 rounded-3xl border bg-card p-8 text-center">
        <h1 className="text-xl font-semibold">{intakeErrorCopy(error)}</h1>
        {!isLinkDead(error) && (
          <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
            Coba lagi
          </Button>
        )}
      </div>
    );
  }

  const payable = data.state === "payable";
  return (
    <>
      {data.sandbox && (
        <p
          role="status"
          className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-center text-sm font-semibold text-amber-700 dark:text-amber-300"
        >
          {SANDBOX_COPY}
        </p>
      )}
      <OrgBrand name={data.org_name} logoUrl={data.logo_url} />
      <section className="space-y-5 rounded-3xl border bg-card p-5 md:p-8">
        <header className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={CAPTION}>Invoice</p>
            {data.state === "paid" && <StatusLabel tone="success">Lunas</StatusLabel>}
            {data.state === "void" && <StatusLabel tone="danger">Dibatalkan</StatusLabel>}
          </div>
          <h1 className="text-xl font-bold break-words md:text-2xl">{data.invoice_number}</h1>
          <p className="break-words text-muted-foreground">{data.project_name}</p>
        </header>
        <dl className="space-y-2 text-sm">
          <Row label="Tanggal terbit" value={formatProjectDate(data.issue_date)} />
          <Row label="Jatuh tempo" value={formatProjectDate(data.due_date)} />
        </dl>
        <Amounts view={data} />
        {data.state === "unavailable" && <BankDetails view={data} />}
        {waiting && (
          <p role="status" className="flex items-center justify-center gap-2 text-sm">
            <Clock className="size-4 shrink-0" aria-hidden />
            {WAITING_COPY}
          </p>
        )}
        {checkout.error && (
          <p role="alert" className="text-center text-sm text-destructive">
            {intakeErrorCopy(checkout.error)}
          </p>
        )}
        {payable && (
          <Button
            className="h-12 w-full text-base"
            disabled={checkout.isPending}
            onClick={() => checkout.mutate()}
          >
            Bayar
          </Button>
        )}
        <Button asChild variant="outline" className="min-h-10 w-full">
          {/* A route handler, so a plain link: never prefetched. */}
          <a href={payPdfUrl(token)} target="_blank" rel="noreferrer">
            <FileDown className="size-4" aria-hidden />
            Unduh invoice (PDF)
          </a>
        </Button>
      </section>
    </>
  );
}

export function PayPage({ token }: { token: string }) {
  return (
    <Shell>
      <Invoice token={token} />
    </Shell>
  );
}
