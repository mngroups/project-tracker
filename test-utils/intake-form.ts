import type { FormSpec, IntakeLinkView } from "@/features/intake/schema";

/** A compact spec using every question type, shaped like the API's `form`. */
export const FORM: FormSpec = {
  id: "discovery-v1",
  title: "Flowkind Project Discovery",
  estimated_minutes: 12,
  steps: [
    {
      id: "basic",
      title: "Informasi dasar",
      questions: [
        {
          id: "business_name",
          label: "Nama bisnis/brand",
          type: "text",
          required: true,
          max_length: 150,
        },
        { id: "contact_name", label: "Nama PIC", type: "text", required: true },
        { id: "email", label: "Email", type: "email", required: true },
        {
          id: "whatsapp",
          label: "WhatsApp",
          type: "tel",
          required: true,
          help: "contoh: 0812 3456 7890",
        },
        { id: "job_title", label: "Jabatan (opsional)", type: "text", required: false },
        {
          id: "meeting_days",
          label: "Hari terbaik",
          type: "multi",
          required: true,
          options: [
            { value: "senin", label: "Senin" },
            { value: "selasa", label: "Selasa" },
          ],
        },
        {
          id: "how_found",
          label: "Dari mana mengenal kami (opsional)",
          type: "single",
          required: false,
          allow_other: true,
          options: [
            { value: "instagram", label: "Instagram" },
            { value: "google", label: "Google" },
          ],
        },
      ],
    },
    {
      id: "business",
      title: "Bisnis & tujuan",
      questions: [
        {
          id: "about_business",
          label: "Tentang bisnis",
          type: "textarea",
          required: true,
          max_length: 4000,
        },
        {
          id: "main_goals",
          label: "Tujuan utama",
          type: "multi",
          required: true,
          allow_other: true,
          options: [
            { value: "penjualan", label: "Meningkatkan penjualan" },
            { value: "brand", label: "Brand image" },
          ],
        },
      ],
    },
    {
      id: "needs",
      title: "Kebutuhan & arah brand",
      questions: [
        {
          id: "services",
          label: "Layanan",
          type: "multi",
          required: true,
          allow_other: true,
          options: [
            { value: "website", label: "Website/Platform digital" },
            { value: "mobile_app", label: "Mobile app" },
            { value: "branding", label: "Branding/Visual identity" },
            { value: "interior", label: "Interior/Physical space" },
          ],
        },
        {
          id: "service_priority",
          label: "Prioritas layanan",
          type: "priority_per_choice",
          required: false,
          priority_of: "services",
        },
        {
          id: "web_platform",
          label: "Platform",
          type: "single",
          required: true,
          show_if: { question: "services", values: ["website", "mobile_app"] },
          options: [
            { value: "web", label: "Web" },
            { value: "ios", label: "iOS" },
          ],
        },
        {
          id: "interior_city",
          label: "Kota/lokasi",
          type: "text",
          required: false,
          show_if: { question: "services", values: ["interior"] },
        },
      ],
    },
    {
      id: "assets",
      title: "Aset & konten",
      questions: [
        {
          id: "assets",
          label: "Aset yang sudah ada",
          type: "checklist_assets",
          required: false,
          options: [
            { value: "logo", label: "Logo" },
            { value: "guideline", label: "Brand guideline" },
          ],
        },
      ],
    },
    {
      id: "timeline",
      title: "Timeline & budget",
      questions: [
        { id: "target_launch", label: "Target launch", type: "date_or_flexible", required: true },
        {
          id: "budget",
          label: "Rentang budget",
          type: "single",
          required: false,
          options: [
            { value: "lt_25jt", label: "< Rp25 juta" },
            { value: "belum_tahu", label: "Belum tahu" },
          ],
        },
      ],
    },
  ],
};

export const VALID_ANSWERS = {
  business_name: "PT Sinar Dunia",
  contact_name: "Dewi",
  email: "dewi@sinar.test",
  whatsapp: "0812 3456 7890",
  meeting_days: ["senin"],
  about_business: "Distributor.",
  main_goals: ["penjualan"],
  services: ["website"],
  service_priority: { website: "wajib" },
  web_platform: "web",
  target_launch: { flexible: true },
};

export const makeView = (over: Partial<IntakeLinkView> = {}): IntakeLinkView => ({
  kind: "public",
  label: "Formulir umum",
  form: FORM,
  form_version: "discovery-v1",
  answers: {},
  status: null,
  files: [],
  ...over,
});

/** The v2 spec: FORM plus a bookable slot; day preferences are required unless a slot is picked. */
export const SLOT_FORM: FormSpec = {
  ...FORM,
  id: "discovery-v2",
  steps: FORM.steps.map((step, i) =>
    i === 0
      ? {
          ...step,
          questions: step.questions.flatMap((q) =>
            q.id === "meeting_days"
              ? [
                  {
                    id: "meeting_slot",
                    label: "Pilih jadwal sesi discovery",
                    type: "slot" as const,
                    required: false,
                  },
                  { ...q, required_unless: "meeting_slot" },
                ]
              : [q]
          ),
        }
      : step
  ),
};

export const SLOTS = {
  available: true,
  slot_minutes: 60,
  slots: ["2026-12-29T09:00:00+07:00", "2026-12-29T13:00:00+07:00", "2026-12-30T10:00:00+07:00"],
};
