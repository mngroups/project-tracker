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
