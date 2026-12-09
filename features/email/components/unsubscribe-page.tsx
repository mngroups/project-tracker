"use client";

import { Button, Skeleton } from "@mono/ui";
import { MailCheck, MailX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { CAPTION } from "@/components/section-title";
import { APP_NAME } from "@/lib/app-config";

import { setWeeklySummaryAction } from "../actions/email.actions";
import {
  BAD_LINK_COPY,
  type EmailPreference,
  RESUBSCRIBED_COPY,
  UNSUBSCRIBED_COPY,
} from "../schema";

type State =
  | { kind: "loading" }
  | { kind: "done"; pref: EmailPreference; undone: boolean }
  | { kind: "error"; message: string };

type Result = Awaited<ReturnType<typeof setWeeklySummaryAction>>;
const messageOf = (res: Extract<Result, { ok: false }>) => res.error.message || BAD_LINK_COPY;

/**
 * Opening the link from a weekly summary email stops the summary right away; "Batalkan" turns it
 * back on. No login: the token in the link names the org and address.
 */
export function UnsubscribePage({ token }: { token: string }) {
  const [state, setState] = useState<State>(
    token ? { kind: "loading" } : { kind: "error", message: BAD_LINK_COPY }
  );
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    void setWeeklySummaryAction(token, false).then((res) =>
      setState(
        res.ok
          ? { kind: "done", pref: res.data, undone: false }
          : { kind: "error", message: messageOf(res) }
      )
    );
  }, [token]);

  async function undo() {
    setBusy(true);
    const res = await setWeeklySummaryAction(token, true);
    setBusy(false);
    setState(
      res.ok
        ? { kind: "done", pref: res.data, undone: true }
        : { kind: "error", message: messageOf(res) }
    );
  }

  return (
    <main className="flex min-h-dvh items-start justify-center bg-muted/30 px-4 pt-16 pb-[calc(2rem+var(--safe-bottom))] md:items-center md:pt-0">
      <div className="w-full max-w-md space-y-4 rounded-3xl border bg-card p-6 text-center md:p-8">
        <p className={CAPTION}>{APP_NAME}</p>
        {state.kind === "loading" && (
          <div data-testid="unsubscribe-loading" className="space-y-3">
            <Skeleton className="mx-auto size-10 rounded-full" />
            <Skeleton className="mx-auto h-6 w-3/4" />
            <Skeleton className="mx-auto h-4 w-1/2" />
          </div>
        )}
        {state.kind === "error" && (
          <div role="alert" className="space-y-2">
            <MailX className="mx-auto size-10 text-destructive" aria-hidden />
            <h1 className="text-lg font-semibold">{state.message}</h1>
            <p className="text-sm text-muted-foreground">
              Buka lagi tautan dari email terbaru Anda.
            </p>
          </div>
        )}
        {state.kind === "done" && (
          <div role="status" className="space-y-3">
            <MailCheck className="mx-auto size-10 text-primary" aria-hidden />
            <h1 className="text-lg font-semibold">
              {state.undone ? RESUBSCRIBED_COPY : UNSUBSCRIBED_COPY}
            </h1>
            <p className="text-sm break-words text-muted-foreground">{state.pref.email}</p>
            {!state.undone && (
              <>
                <p className="text-sm text-muted-foreground">
                  Email penting seperti persetujuan milestone dan invoice tetap dikirim.
                </p>
                <Button
                  variant="outline"
                  onClick={undo}
                  disabled={busy}
                  className="w-full md:w-auto"
                >
                  Batalkan
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
