import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@mono/ui";

import { LEAD_STAGE_LABEL } from "../helpers/labels";
import { LEAD_STAGES, type LeadStage } from "../schema";

/** The lead's stage. Controlled: choosing Batal leaves the value until the lost reason is saved. */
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
    <Select value={value} disabled={disabled} onValueChange={(v) => onChange(v as LeadStage)}>
      <SelectTrigger aria-label="Tahap" className="min-h-11 w-full bg-card md:w-56">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LEAD_STAGES.map((s) => (
          <SelectItem key={s} value={s}>
            {LEAD_STAGE_LABEL[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
