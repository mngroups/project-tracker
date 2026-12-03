"use client";

import { Button } from "@mono/ui";
import { BellRing, ClipboardCheck, MessageCircle, X } from "lucide-react";
import { useEffect, useState } from "react";

const STEPS = [
  {
    icon: BellRing,
    title: "Pantau kabar terbaru",
    body: "Beranda merangkum progres dan catatan PM dari setiap project Anda.",
  },
  {
    icon: ClipboardCheck,
    title: "Setujui hasil kerja",
    body: "Milestone yang menunggu persetujuan muncul di “Perlu tindakan Anda”.",
  },
  {
    icon: MessageCircle,
    title: "Hubungi PM",
    body: "Ada pertanyaan? Buka project, lalu pilih “Hubungi PM”.",
  },
] as const;

const storageKey = (userId: string | null) => `pt-welcome-dismissed:${userId ?? "anon"}`;

/**
 * First-visit welcome for a client: what the portal is, what to do first, who to contact.
 * Dismissal is a per-browser convenience in localStorage; it renders hidden until read.
 */
export function WelcomeCard({ userId }: { userId: string | null }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try {
      setVisible(localStorage.getItem(storageKey(userId)) !== "1");
    } catch {
      setVisible(true);
    }
  }, [userId]);

  if (!visible) return null;
  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(storageKey(userId), "1");
    } catch {
      // Private mode: the card simply shows again next visit.
    }
  };

  return (
    <section
      aria-labelledby="welcome-title"
      className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs md:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="welcome-title" className="text-lg font-semibold">
            Selamat datang di Project Tracker 👋
          </h2>
          <p className="text-muted-foreground">
            Di sini Anda bisa mengikuti perkembangan project tanpa perlu bertanya.
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label="Tutup sambutan"
          onClick={dismiss}
        >
          <X />
        </Button>
      </div>
      <ol className="mt-5 grid gap-3 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-3 rounded-xl bg-muted/50 p-4">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <step.icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-semibold">
                {i + 1}. {step.title}
              </p>
              <p className="text-sm text-muted-foreground">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <Button className="mt-5 max-md:w-full" onClick={dismiss}>
        Mengerti
      </Button>
    </section>
  );
}
