"use client";

import { DynamicModal, InfoNote, Skeleton, StatusLabel } from "@mono/ui";
import { useState } from "react";

import { formatProjectDay } from "@/features/projects/helpers/format-date";

import { useIntakeLinks, useRotatePublicLink } from "../hooks/use-intakes";
import { IntakeLinkResult } from "./intake-link-result";
import { DoneButton } from "./share-actions";

/** Status of the org's single public link; rotating it invalidates the old one. */
export function PublicLinkModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const links = useIntakeLinks(open);
  const rotate = useRotatePublicLink();
  const [confirming, setConfirming] = useState(false);
  const created = rotate.data;
  const pub = links.data?.public;

  const close = () => {
    setConfirming(false);
    rotate.reset();
    onClose();
  };

  let body: React.ReactNode;
  if (created) {
    body = <IntakeLinkResult token={created.token} kind="public" />;
  } else if (links.isLoading) {
    body = <Skeleton className="h-16 w-full" data-testid="public-link-skeleton" />;
  } else {
    body = (
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusLabel tone={pub?.active ? "success" : "default"}>
            {pub?.active ? "Aktif" : "Belum ada link aktif"}
          </StatusLabel>
          {pub?.created_at && (
            <span className="text-sm text-muted-foreground">
              Dibuat {formatProjectDay(pub.created_at)}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Siapa pun yang memegang link publik bisa mengirim kebutuhan project. Link tidak bisa
          dilihat lagi setelah dibuat; buat link baru bila perlu membagikannya lagi.
        </p>
        {confirming && (
          <InfoNote
            type="warning"
            description="Link lama tidak berlaku lagi setelah link baru dibuat. Lanjutkan?"
          />
        )}
      </div>
    );
  }

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Link publik"
      confirmLabel={confirming ? "Ya, buat link baru" : "Buat link baru"}
      cancelLabel="Tutup"
      footer={created ? <DoneButton onClick={close} /> : undefined}
      variant={confirming && !created ? "danger" : "default"}
      onConfirm={() => {
        if (!pub?.active || confirming) rotate.mutate();
        else setConfirming(true);
      }}
      confirmDisabled={links.isLoading || links.isError}
      loading={rotate.isPending}
      testId="public-link-modal"
    >
      {body}
    </DynamicModal>
  );
}
