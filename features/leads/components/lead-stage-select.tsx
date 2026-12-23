import { LEAD_STAGE_LABEL } from "../helpers/labels";
import { LEAD_STAGES, type LeadStage } from "../schema";

/** A native select: reliable on phones and keyboard friendly. */
export function LeadStageSelect({
  value,
  disabled,
  onChange,
}: {
  value: LeadStage;
  disabled?: boolean;
  onChange: (next: LeadStage) => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor="lead-stage" className="text-sm text-muted-foreground">
        Tahap
      </label>
      <select
        id="lead-stage"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as LeadStage)}
        className="min-h-11 min-w-0 rounded-lg border bg-card px-3 text-sm font-medium"
      >
        {LEAD_STAGES.map((s) => (
          <option key={s} value={s}>
            {LEAD_STAGE_LABEL[s]}
          </option>
        ))}
      </select>
    </div>
  );
}
