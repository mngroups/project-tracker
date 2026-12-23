import { SERVICE_LABEL } from "@/features/intakes/helpers/labels";
import type { LeadSource, LeadStage } from "../schema";

export const LEAD_STAGE_LABEL: Record<LeadStage, string> = {
  new: "Baru",
  contacted: "Dihubungi",
  discovery_scheduled: "Discovery dijadwalkan",
  discovery_done: "Discovery selesai",
  proposal: "Penawaran",
  won: "Jadi project",
  lost: "Batal",
};

export const LEAD_SOURCE_LABEL: Record<LeadSource, string> = {
  website: "Website",
  instagram: "Instagram",
  referral: "Referral",
  event: "Event",
  whatsapp: "WhatsApp",
  threads: "Threads",
  tiktok: "TikTok",
  komunitas: "Komunitas",
  lainnya: "Lainnya",
};

export const LEAD_PLATFORM_LABEL = { omza: "Omza", shopify: "Shopify" } as const;

/** Same service options as the intake form. */
export const SERVICE_OPTIONS = Object.entries(SERVICE_LABEL).map(([value, label]) => ({
  value,
  label,
}));
