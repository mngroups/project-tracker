"use client";

import { InfoNote } from "@mono/ui";
import { useState } from "react";

import { clientLoginMessage } from "../helpers/share";
import type { MemberGrant } from "../schema";
import { CopyButton, SecretValue, WhatsAppButton } from "./share-actions";

/**
 * What the PM sees after granting a client access: the one-time temporary password for a
 * new account (shown once, never again) or a note that an existing account was reused.
 */
export function ClientGrantBlock({
  grant,
  phone,
}: {
  grant: MemberGrant;
  /** The client's WhatsApp number when known; otherwise WhatsApp asks who to send it to. */
  phone?: string | null;
}) {
  const [origin] = useState(() => window.location.origin);
  const loginUrl = `${origin}/login`;

  if (grant.created && grant.temporary_password) {
    return (
      <div className="min-w-0 space-y-3" data-testid="client-grant-created">
        <SecretValue label="Email" value={grant.email} />
        <SecretValue label="Password sementara" value={grant.temporary_password} />
        <InfoNote
          type="warning"
          description="Password ini hanya ditampilkan sekali. Salin atau kirim sekarang, lalu klien akan diminta menggantinya saat login pertama."
        />
        <WhatsAppButton
          phone={phone}
          text={clientLoginMessage({
            name: grant.name,
            origin,
            email: grant.email,
            password: grant.temporary_password,
          })}
        />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3" data-testid="client-grant-existing">
      <InfoNote
        type="info"
        description="Klien sudah punya akun — ia bisa login dengan akun yang ada."
      />
      <SecretValue label="Email" value={grant.email} />
      <div className="flex flex-wrap gap-2">
        <CopyButton value={loginUrl} label="Salin link login" />
        <WhatsAppButton
          phone={phone}
          text={`Halo${grant.name ? ` ${grant.name}` : ""}, Anda sudah bisa memantau project melalui akun yang ada. Login di ${loginUrl}`}
        />
      </div>
    </div>
  );
}
