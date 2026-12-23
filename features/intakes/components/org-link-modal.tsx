"use client";

import { DynamicModal, InfoNote, Skeleton, StatusLabel } from "@mono/ui";
import { useState } from "react";

import { formatProjectDay } from "@/features/projects/helpers/format-date";

import { publicFormUrl } from "../helpers/share";
import { useIntakeLinks, useRotateOrgLink } from "../hooks/use-intakes";
import type { OrgLinkKind } from "../schema";
import { NOT_COPYABLE_COPY } from "./active-links-modal";
import { IntakeLinkResult } from "./intake-link-result";
import { DoneButton, SecretValue } from "./share-actions";

const COPY: Record<
  OrgLinkKind,
  { title: string; description: string; warning: string; create: string; replace: string }
> = {
  public: {
    title: "Link publik",
    description:
      "Siapa pun yang memegang link publik bisa mengirim kebutuhan project. Link aktif selalu bisa disalin lagi dari menu Link aktif.",
    warning: "Link lama tidak berlaku lagi setelah link baru dibuat. Lanjutkan?",
    create: "Buat link baru",
    replace: "Buat link baru",
  },
  booking: {
    title: "Link booking Omza/Shopify",
    description:
      "Bagikan link ini ke calon client Omza/Shopify (bio Instagram, WhatsApp). Mereka mengisi data singkat lalu memilih jadwal discovery; calon client langsung tercatat.",
    warning: "Link lama tidak berlaku lagi setelah link baru dibuat. Lanjutkan?",
    create: "Buat link booking",
    replace: "Ganti link booking",
  },
  website: {
    title: "Link website",
    description:
      "Menghubungkan formulir di website perusahaan ke Calon project. Cukup dipasang sekali, dan tetap berlaku walau link publik diganti.",
    warning:
      "Formulir di website berhenti mengirim data sampai kode yang baru dipasang di sana. Lanjutkan?",
    create: "Buat link website",
    replace: "Ganti link website",
  },
};

/** Status of the org's single link of this kind; replacing it invalidates the old one. */
export function OrgLinkModal({
  kind,
  open,
  onClose,
}: {
  kind: OrgLinkKind;
  open: boolean;
  onClose: () => void;
}) {
  const links = useIntakeLinks(open);
  const rotate = useRotateOrgLink(kind);
  const [confirming, setConfirming] = useState(false);
  const copy = COPY[kind];
  const created = rotate.data;
  const link = links.data?.[kind];
  const action = link?.active ? copy.replace : copy.create;

  const close = () => {
    setConfirming(false);
    rotate.reset();
    onClose();
  };

  let body: React.ReactNode;
  if (created) {
    body = <IntakeLinkResult token={created.token} kind={kind} />;
  } else if (links.isLoading) {
    body = <Skeleton className="h-16 w-full" data-testid={`${kind}-link-skeleton`} />;
  } else {
    body = (
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusLabel tone={link?.active ? "success" : "default"}>
            {link?.active ? "Aktif" : "Belum ada link aktif"}
          </StatusLabel>
          {link?.created_at && (
            <span className="text-sm text-muted-foreground">
              Dibuat {formatProjectDay(link.created_at)}
            </span>
          )}
        </div>
        {link?.active && link.token && (
          <SecretValue
            label={kind === "website" ? "Kode link website" : "Link formulir"}
            value={
              kind === "website" ? link.token : publicFormUrl(window.location.origin, link.token)
            }
          />
        )}
        {link?.active && !link.token && (
          <p className="text-sm text-muted-foreground">{NOT_COPYABLE_COPY}</p>
        )}
        <p className="text-sm text-muted-foreground">{copy.description}</p>
        {confirming && <InfoNote type="warning" description={copy.warning} />}
      </div>
    );
  }

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title={copy.title}
      confirmLabel={confirming ? `Ya, ${action.charAt(0).toLowerCase()}${action.slice(1)}` : action}
      cancelLabel="Tutup"
      footer={created ? <DoneButton onClick={close} /> : undefined}
      variant={confirming && !created ? "danger" : "default"}
      onConfirm={() => {
        if (!link?.active || confirming) rotate.mutate();
        else setConfirming(true);
      }}
      confirmDisabled={links.isLoading || links.isError}
      loading={rotate.isPending}
      testId={`${kind}-link-modal`}
    >
      {body}
    </DynamicModal>
  );
}
