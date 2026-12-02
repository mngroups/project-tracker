"use client";

import { useIsMobile } from "@mono/hooks";
import { Button, DynamicModal, Popover, PopoverContent, PopoverTrigger } from "@mono/ui";
import { Clock, Mail, MessageCircle } from "lucide-react";
import { useState } from "react";

import { NameAvatar } from "@/components/name-avatar";
import type { Project } from "@/features/projects/schema";

type Contact = { name: string; email: string | null; phone: string | null; projectName: string };

function ContactBody({ name, email, phone, projectName }: Contact) {
  const subject = encodeURIComponent(`Pertanyaan tentang ${projectName}`);
  const text = encodeURIComponent(`Halo ${name}, saya ingin bertanya tentang ${projectName}.`);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl bg-muted/50 p-3">
        <NameAvatar name={name} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">{name}</p>
          <p className="text-sm text-muted-foreground">Project Manager · {projectName}</p>
        </div>
      </div>
      <div className="grid gap-2">
        {phone && (
          <Button
            asChild
            size="lg"
            className="h-12 justify-center bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <a href={`https://wa.me/${phone}?text=${text}`} target="_blank" rel="noreferrer">
              <MessageCircle />
              Chat lewat WhatsApp
            </a>
          </Button>
        )}
        {email && (
          <Button asChild size="lg" variant="outline" className="h-12 justify-center">
            <a href={`mailto:${email}?subject=${subject}`}>
              <Mail />
              <span className="truncate">Kirim email ke {email}</span>
            </a>
          </Button>
        )}
      </div>
      <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Clock className="size-4 shrink-0" aria-hidden />
        Biasanya membalas dalam 1 hari kerja
      </p>
    </div>
  );
}

/**
 * "Hubungi PM": WhatsApp and email plus a response-time expectation. A popover on desktop,
 * a bottom sheet with full-width buttons on phones.
 */
export function ContactPm({ project }: { project: Project }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const { pm_name: name, pm_email: email = null, pm_phone: phone = null } = project;
  if (!name || (!email && !phone)) return null;
  const contact = { name, email, phone, projectName: project.name };

  const trigger = (
    <Button
      className="shrink-0 shadow-sm max-md:h-9 max-md:px-3"
      data-testid="contact-pm"
      onClick={isMobile ? () => setOpen(true) : undefined}
    >
      <MessageCircle />
      <span>
        Hubungi<span className="max-md:hidden"> PM</span>
      </span>
    </Button>
  );

  if (isMobile) {
    return (
      <>
        {trigger}
        <DynamicModal
          open={open}
          onOpenChange={setOpen}
          title="Hubungi Project Manager"
          footer={null}
          testId="contact-pm-sheet"
        >
          <div className="pb-[calc(1rem+var(--safe-bottom))]">
            <ContactBody {...contact} />
          </div>
        </DynamicModal>
      </>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-4">
        <ContactBody {...contact} />
      </PopoverContent>
    </Popover>
  );
}
