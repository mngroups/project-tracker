import { Button } from "@mono/ui";
import { ReceiptText, Settings2 } from "lucide-react";

export function BillingEmptyState({ onSetup }: { onSetup?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-10 text-center">
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <ReceiptText className="size-5" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="font-semibold">Belum ada skema pembayaran</p>
        <p className="text-sm text-muted-foreground">
          {onSetup
            ? "Tentukan nilai kontrak dan termin agar invoice dibuat otomatis."
            : "Tagihan project ini akan tampil di sini."}
        </p>
      </div>
      {onSetup && (
        <Button className="min-h-10" onClick={onSetup}>
          <Settings2 />
          Atur pembayaran
        </Button>
      )}
    </div>
  );
}
