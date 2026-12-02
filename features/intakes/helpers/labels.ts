import { OTHER_TYPE } from "@/features/intake/schema";

/** `project_type` is a template id or `lainnya`; show the template's name when known. */
export function projectTypeLabel(
  type: string,
  templates: { id: string; name: string }[] | undefined
): string {
  if (type === OTHER_TYPE) return "Lainnya";
  return templates?.find((t) => t.id === type)?.name ?? (type || "-");
}
