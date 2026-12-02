"use client";

import { Button } from "@mono/ui";
import { Check, Copy, MessageCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { toast } from "@/lib/toast";

import { whatsappLink } from "../helpers/share";

/** "Salin": copies `value` to the clipboard and flips to "Tersalin" for a moment. */
export function CopyButton({ value, label = "Salin" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="min-h-10"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          timer.current = setTimeout(() => setCopied(false), 2000);
        } catch {
          toast.error("Gagal menyalin, salin secara manual");
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Tersalin" : label}
    </Button>
  );
}

export function WhatsAppButton({ phone, text }: { phone?: string | null; text: string }) {
  return (
    <Button asChild variant="outline" size="sm" className="min-h-10">
      <a href={whatsappLink(phone, text)} target="_blank" rel="noreferrer">
        <MessageCircle />
        Kirim via WhatsApp
      </a>
    </Button>
  );
}

/** A value in a monospace box that never overflows, with its own copy button. */
export function SecretValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <code
          data-testid={`secret-${label.toLowerCase().replace(/\s+/g, "-")}`}
          className="min-w-0 flex-1 rounded-lg border bg-muted/50 px-3 py-2 font-mono text-sm break-all"
        >
          {value}
        </code>
        <CopyButton value={value} />
      </div>
    </div>
  );
}

/** Single full-width-on-phone footer button for result steps (replaces Batal + confirm). */
export function DoneButton({
  onClick,
  label = "Selesai",
}: {
  onClick: () => void;
  label?: string;
}) {
  return (
    <Button type="button" className="min-h-11 w-full md:w-auto" onClick={onClick}>
      {label}
    </Button>
  );
}
