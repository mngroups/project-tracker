"use client";

import { InfoNote } from "@mono/ui";
import { useState } from "react";

import { publicFormUrl } from "../helpers/share";
import { CopyButton, SecretValue, WhatsAppButton } from "./share-actions";

/** A freshly created link: the full URL is shown here once, because the API keeps only a hash. */
export function IntakeLinkResult({ token, kind }: { token: string; kind: "public" | "invite" }) {
  const [origin] = useState(() => window.location.origin);
  const url = publicFormUrl(origin, token);
  return (
    <div className="min-w-0 space-y-3" data-testid="intake-link-result">
      <SecretValue label="Link formulir" value={url} />
      <InfoNote
        type="warning"
        description="Link ini hanya ditampilkan sekali dan tidak bisa dilihat lagi setelah jendela ini ditutup. Salin atau kirim sekarang."
      />
      <div className="flex flex-wrap gap-2">
        <CopyButton value={url} label="Salin link" />
        <WhatsAppButton
          text={
            kind === "invite"
              ? `Halo, silakan isi formulir kebutuhan project Anda melalui link berikut (draf tersimpan otomatis): ${url}`
              : `Halo, silakan ceritakan kebutuhan project Anda melalui formulir berikut: ${url}`
          }
        />
      </div>
    </div>
  );
}
