"use client";

import { Skeleton } from "@mono/ui";
import { useEffect, useState } from "react";

import type { LetterheadLayout } from "../schema";

export const PREVIEW_PATH = "/pengaturan/template-dokumen/preview";
const DEBOUNCE_MS = 600;

/** A sample invoice on the saved template with the layout being edited, refreshed as it changes. */
export function LetterheadPreview({ layout }: { layout: LetterheadLayout | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const body = layout ? JSON.stringify({ layout, s3_key: null }) : null;

  useEffect(() => {
    if (!body) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(PREVIEW_PATH, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
          signal: controller.signal,
        });
        if (!res.ok) {
          setError((await res.text()) || "Gagal memuat pratinjau");
          return;
        }
        const next = URL.createObjectURL(await res.blob());
        setError(null);
        setUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return next;
        });
      } catch {
        // A superseded request is aborted on purpose: only a real failure is shown.
        if (!controller.signal.aborted) setError("Gagal memuat pratinjau");
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [body]);

  if (error) {
    return (
      <p role="status" className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
        {error}
      </p>
    );
  }
  if (!url) return <Skeleton className="aspect-[210/297] w-full rounded-xl" />;
  return (
    <iframe
      title="Pratinjau PDF"
      src={url}
      className="aspect-[210/297] w-full rounded-xl border bg-white"
    />
  );
}
