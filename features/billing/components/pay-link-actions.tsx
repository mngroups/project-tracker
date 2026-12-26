"use client";

import { Button, DynamicModal } from "@mono/ui";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { CopyButton } from "@/features/intakes/components/share-actions";

type Props = {
  payUrl: string;
  rotating: boolean;
  onRotate: (done: () => void) => void;
};

/** Staff: copy the client's pay link, or replace it so the old one stops working. */
export function PayLinkActions({ payUrl, rotating, onRotate }: Props) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton value={payUrl} label="Salin link bayar" />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="min-h-10"
        onClick={() => setConfirming(true)}
      >
        <RefreshCw />
        Buat ulang link
      </Button>
      <DynamicModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Buat ulang link bayar?"
        description="Link lama langsung tidak berlaku. Kirim link yang baru ke klien."
        confirmLabel="Buat ulang link"
        loading={rotating}
        onConfirm={() => onRotate(() => setConfirming(false))}
        testId="pay-link-rotate-confirm"
      />
    </div>
  );
}
