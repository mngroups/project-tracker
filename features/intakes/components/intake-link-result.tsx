"use client";

import { InfoNote } from "@mono/ui";
import { useState } from "react";

import { publicFormUrl } from "../helpers/share";
import type { LinkKind } from "../schema";
import { SecretValue, WhatsAppButton } from "./share-actions";

/** A freshly created link: its secret is shown here once, because the API keeps only a hash. */
export function IntakeLinkResult({ token, kind }: { token: string; kind: LinkKind }) {
  const [origin] = useState(() => window.location.origin);
  // The site's server sends leads with the code itself; there is no page to open.
  if (kind === "website") {
    return (
      <div className="min-w-0 space-y-3" data-testid="intake-link-result">
        <SecretValue label="Kode link website" value={token} />
        <p className="text-sm text-muted-foreground">
          Pasang kode ini di pengaturan server website, pada{" "}
          <code className="font-mono text-xs break-all">PROJECT_TRACKER_INTAKE_TOKEN</code>, lalu
          terbitkan ulang websitenya.
        </p>
        <InfoNote
          type="warning"
          description="Kode ini hanya ditampilkan sekali dan tidak bisa dilihat lagi setelah jendela ini ditutup. Salin sekarang."
        />
      </div>
    );
  }
  const url = publicFormUrl(origin, token);
  return (
    <div className="min-w-0 space-y-3" data-testid="intake-link-result">
      <SecretValue label="Link formulir" value={url} />
      <InfoNote
        type="warning"
        description="Link ini hanya ditampilkan sekali dan tidak bisa dilihat lagi setelah jendela ini ditutup. Salin atau kirim sekarang."
      />
      <div className="flex flex-wrap gap-2">
        <WhatsAppButton
          text={
            kind === "invite"
              ? `Halo, silakan isi formulir kebutuhan project Anda melalui link berikut (draf tersimpan otomatis): ${url}`
              : kind === "booking"
                ? `Halo, silakan isi data singkat dan pilih jadwal discovery melalui link berikut: ${url}`
                : `Halo, silakan ceritakan kebutuhan project Anda melalui formulir berikut: ${url}`
          }
        />
      </div>
    </div>
  );
}
