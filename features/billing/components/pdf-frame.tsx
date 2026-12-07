"use client";

import { Skeleton } from "@mono/ui";
import { cn } from "@mono/utils";
import { useEffect, useState } from "react";

/**
 * Shows a PDF route inside the page. The route is fetched and framed as a blob: every page
 * answers `X-Frame-Options: DENY`, and a blob URL is the one way to frame it without
 * loosening that for the whole app.
 */
/** Tall enough for a page even in a short window; the modal scrolls past it there. */
const FRAME = "h-[75dvh] min-h-[28rem] w-full rounded-xl";

export function PdfFrame({ src, title }: { src: string; title: string }) {
  const [state, setState] = useState<{ url: string } | { error: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    setState(null);
    (async () => {
      try {
        const res = await fetch(src, { signal: controller.signal });
        if (!res.ok) {
          setState({ error: (await res.text()) || "Gagal memuat PDF" });
          return;
        }
        url = URL.createObjectURL(await res.blob());
        setState({ url });
      } catch {
        if (!controller.signal.aborted) setState({ error: "Gagal memuat PDF" });
      }
    })();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [src]);

  if (state === null) return <Skeleton className={FRAME} />;
  if ("error" in state) {
    return (
      <p role="status" className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
        {state.error}
      </p>
    );
  }
  return (
    // Fit the whole page: by default the viewer fits the width, and a wide frame then shows
    // only the letterhead.
    <iframe title={title} src={`${state.url}#view=Fit`} className={cn(FRAME, "border bg-white")} />
  );
}
