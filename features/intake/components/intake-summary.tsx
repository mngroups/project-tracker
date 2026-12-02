import { CAPTION } from "@/components/section-title";
import { formatBytes } from "@/features/project-detail/components/attachment-list";
import { formatProjectDate } from "@/features/projects/helpers/format-date";
import { BUDGET_LABEL, type IntakeLinkView, OTHER_TYPE } from "../schema";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <dt className={CAPTION}>{label}</dt>
      <dd className="break-words whitespace-pre-line">{value || "-"}</dd>
    </div>
  );
}

/** Read-only view of a submitted invite form (public form, after the team has it). */
export function IntakeSummary({ view }: { view: IntakeLinkView }) {
  const i = view.intake;
  if (!i) return null;
  const type =
    i.project_type === OTHER_TYPE
      ? "Lainnya"
      : (view.templates.find((t) => t.id === i.project_type)?.name ?? i.project_type);
  return (
    <dl
      className="grid min-w-0 gap-4 rounded-3xl border bg-card p-4 md:grid-cols-2 md:p-8"
      data-testid="intake-summary"
    >
      <Field label="Perusahaan" value={i.company_name} />
      <Field
        label="Nama kontak"
        value={[i.contact_name, i.contact_title].filter(Boolean).join(", ")}
      />
      <Field label="Email" value={i.contact_email} />
      <Field label="WhatsApp" value={i.contact_phone} />
      <Field label="Judul project" value={i.project_title} />
      <Field label="Jenis project" value={type} />
      <div className="md:col-span-2">
        <Field label="Tujuan" value={i.goals} />
      </div>
      <div className="md:col-span-2">
        <Field label="Ruang lingkup" value={i.scope} />
      </div>
      <Field label="Pengguna sasaran" value={i.target_users} />
      <Field label="Referensi" value={i.references} />
      <Field label="Target selesai" value={formatProjectDate(i.target_date)} />
      <Field
        label="Perkiraan anggaran"
        value={i.budget_range ? BUDGET_LABEL[i.budget_range] : ""}
      />
      {view.files.length > 0 && (
        <div className="md:col-span-2">
          <Field
            label="Lampiran"
            value={view.files.map((f) => `${f.file_name} (${formatBytes(f.size)})`).join("\n")}
          />
        </div>
      )}
    </dl>
  );
}
