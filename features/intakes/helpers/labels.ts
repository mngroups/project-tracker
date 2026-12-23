import type { IntakeSummary, LinkKind } from "../schema";

export const SERVICE_LABEL: Record<string, string> = {
  website: "Website",
  mobile_app: "Mobile app",
  branding: "Branding",
  interior: "Interior",
  lainnya: "Lainnya",
};

/** "Website, Branding" for the list; unknown values are shown as they are. */
export const servicesLabel = (services: string[]): string =>
  services.map((s) => SERVICE_LABEL[s] ?? s).join(", ") || "-";

/** Where a prospect came from. */
export const LINK_KIND_LABEL: Record<LinkKind, string> = {
  public: "Link publik",
  invite: "Undangan",
  website: "Website",
  booking: "Link booking",
};

/** What to call a prospect: the company is optional, and only invites have a label. */
export const intakeName = (
  i: Pick<IntakeSummary, "company_name" | "link_label" | "contact_name">
): string => i.company_name || i.link_label || i.contact_name || "-";
