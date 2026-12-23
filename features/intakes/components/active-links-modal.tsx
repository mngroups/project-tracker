"use client";

import { Button, DynamicModal, Skeleton, StatusLabel } from "@mono/ui";
import { useState } from "react";

import { formatProjectDay } from "@/features/projects/helpers/format-date";

import { publicFormUrl } from "../helpers/share";
import { useIntakeLinks } from "../hooks/use-intakes";
import type { OrgLinkKind } from "../schema";
import { DoneButton, SecretValue } from "./share-actions";

const ROWS: { kind: OrgLinkKind; title: string; hint: string; valueLabel: string }[] = [
  {
    kind: "public",
    title: "Link discovery publik",
    hint: "Formulir discovery lengkap untuk project umum.",
    valueLabel: "Link discovery",
  },
  {
    kind: "booking",
    title: "Link booking Omza/Shopify",
    hint: "Data singkat dan pilih jadwal discovery.",
    valueLabel: "Link booking",
  },
  {
    kind: "website",
    title: "Kode link website",
    hint: "Dipasang di server website perusahaan.",
    valueLabel: "Kode website",
  },
];

export const NOT_COPYABLE_COPY =
  "Link ini dibuat sebelum bisa disalin ulang. Ganti sekali, setelah itu selalu bisa disalin dari sini.";

/** Every live org link in one place, ready to copy; "Ganti"/"Buat" opens that link's modal. */
export function ActiveLinksModal({
  open,
  onClose,
  onManage,
}: {
  open: boolean;
  onClose: () => void;
  onManage: (kind: OrgLinkKind) => void;
}) {
  const links = useIntakeLinks(open);
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Link aktif"
      footer={<DoneButton label="Tutup" onClick={onClose} />}
      testId="active-links-modal"
    >
      {links.isLoading ? (
        <div className="space-y-3" data-testid="active-links-skeleton">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : (
        <ul className="min-w-0 space-y-3">
          {ROWS.map((row) => {
            const link = links.data?.[row.kind];
            const value =
              link?.token &&
              (row.kind === "website" ? link.token : publicFormUrl(origin, link.token));
            return (
              <li
                key={row.kind}
                className="min-w-0 space-y-3 rounded-xl border p-4"
                data-testid={`active-link-${row.kind}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium">{row.title}</p>
                    <p className="text-xs text-muted-foreground">{row.hint}</p>
                  </div>
                  <StatusLabel tone={link?.active ? "success" : "default"}>
                    {link?.active ? "Aktif" : "Belum ada"}
                  </StatusLabel>
                </div>
                {value && <SecretValue label={row.valueLabel} value={value} />}
                {link?.active && !link.token && (
                  <p className="text-sm text-muted-foreground">{NOT_COPYABLE_COPY}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    {link?.created_at ? `Dibuat ${formatProjectDay(link.created_at)}` : ""}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-9"
                    onClick={() => onManage(row.kind)}
                    aria-label={`${link?.active ? "Ganti" : "Buat"} ${row.title}`}
                  >
                    {link?.active ? "Ganti" : "Buat"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DynamicModal>
  );
}
