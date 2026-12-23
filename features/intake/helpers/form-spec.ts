import { type Answers, type FormSpec, type FormStep, OTHER_VALUE, type Question } from "../schema";
import { slotLabel } from "./slots";

const PHONE = /^\+?[0-9][0-9\s-]{7,29}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isHttpUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

export const asString = (v: unknown): string => (typeof v === "string" ? v : "");
export const asStrings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/**
 * A question with `show_if` is visible when the referenced answer contains any listed value.
 * `slotsOn` says the calendar offers slots: the slot question shows, and the questions a slot
 * answers (`required_unless`, i.e. day/time preferences) hide.
 */
export function isVisible(q: Question, answers: Answers, slotsOn = false): boolean {
  if (q.type === "slot") return slotsOn;
  if (q.required_unless && slotsOn) return false;
  if (!q.show_if) return true;
  const value = answers[q.show_if.question];
  const picked = Array.isArray(value) ? asStrings(value) : [asString(value)];
  return picked.some((v) => q.show_if?.values.includes(v));
}

export const visibleQuestions = (step: FormStep, answers: Answers, slotsOn = false): Question[] =>
  step.questions.filter((q) => isVisible(q, answers, slotsOn));

/** The options of a question including the reserved "Lainnya" chip when it allows other. */
export const optionsOf = (q: Question): { value: string; label: string }[] => [
  ...(q.options ?? []),
  ...(q.allow_other ? [{ value: OTHER_VALUE, label: "Lainnya" }] : []),
];

export const optionLabel = (q: Question, value: string): string =>
  optionsOf(q).find((o) => o.value === value)?.label ?? value;

/** Picked values of a single/multi question. */
export const pickedOf = (q: Question, answers: Answers): string[] =>
  q.type === "multi" ? asStrings(answers[q.id]) : [asString(answers[q.id])].filter(Boolean);

/** Client-side check of one question; the API stays the authority. Returns a message or "". */
export function questionError(q: Question, answers: Answers, slotsOn = false): string {
  const v = answers[q.id];
  const required = "Wajib diisi";
  // `required_unless`: waived only while the slot picker is on and a slot is picked.
  const isRequired =
    q.required && !(slotsOn && q.required_unless && asString(answers[q.required_unless]));
  switch (q.type) {
    case "text":
    case "textarea":
    case "email":
    case "tel": {
      const text = asString(v).trim();
      if (!text) return isRequired ? required : "";
      if (q.max_length && text.length > q.max_length) return `Maksimal ${q.max_length} karakter`;
      if (q.type === "email" && !EMAIL.test(text)) return "Email tidak valid";
      if (q.type === "tel" && !PHONE.test(text)) return "Nomor tidak valid";
      return "";
    }
    case "single":
    case "multi": {
      const picked = pickedOf(q, answers);
      if (picked.length === 0) return isRequired ? required : "";
      if (picked.includes(OTHER_VALUE) && !asString(answers[`${q.id}_other`]).trim()) {
        return "Tulis pilihan Lainnya";
      }
      return "";
    }
    case "slot":
      return asString(v) ? "" : "Pilih jadwal";
    case "date_or_flexible": {
      const d = asRecord(v);
      if (d.flexible === true || asString(d.date)) return "";
      return q.required ? "Pilih tanggal atau Fleksibel" : "";
    }
    case "checklist_assets": {
      const bad = Object.values(asRecord(v)).some((a) => {
        const link = asString(asRecord(a).link).trim();
        return link !== "" && !isHttpUrl(link);
      });
      return bad ? "Tautan harus diawali http:// atau https://" : "";
    }
    case "priority_per_choice": {
      const chosen = asStrings(answers[q.priority_of ?? ""]);
      const prio = asRecord(v);
      return chosen.some((c) => prio[c] !== "wajib" && prio[c] !== "pelengkap")
        ? "Tandai setiap layanan sebagai Wajib atau Pelengkap"
        : "";
    }
  }
}

/** Errors of the visible questions of a step, keyed by question id. */
export function stepErrors(
  step: FormStep,
  answers: Answers,
  slotsOn = false
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const q of visibleQuestions(step, answers, slotsOn)) {
    const message = questionError(q, answers, slotsOn);
    if (message) out[q.id] = message;
  }
  return out;
}

/** Index of the first step with a client-side error, or -1. */
export const firstInvalidStep = (form: FormSpec, answers: Answers, slotsOn = false): number =>
  form.steps.findIndex((s) => Object.keys(stepErrors(s, answers, slotsOn)).length > 0);

export type ServerFieldError = {
  id: string;
  message: string;
  /** For `answers.assets.<key>.link`: the checklist item whose link input is at fault. */
  assetKey?: string;
};

/**
 * Field errors of a 422 (`data.issues[].path` = `["answers", "<id>"]`, `"<id>_other"` or
 * `["answers", "assets", "<key>", "link"]`) mapped to question ids. Unknown paths are skipped.
 */
export function serverFieldErrors(error: unknown, ids: string[]): ServerFieldError[] {
  const data = (error as { data?: { issues?: unknown } } | null)?.data;
  if (!Array.isArray(data?.issues)) return [];
  const out: ServerFieldError[] = [];
  for (const issue of data.issues as { path?: unknown; message?: unknown }[]) {
    const [root, key, item, leaf] = Array.isArray(issue.path) ? issue.path.map(String) : [];
    if (root !== "answers" || !key || typeof issue.message !== "string") continue;
    const id = ids.includes(key) ? key : key.endsWith("_other") ? key.slice(0, -6) : "";
    if (!ids.includes(id) || out.some((e) => e.id === id)) continue;
    out.push({
      id,
      message: issue.message,
      ...(leaf === "link" && item ? { assetKey: item } : {}),
    });
  }
  return out;
}

/** Remaining minutes after `current` (zero-based) steps, rounded up, at least 1. */
export const remainingMinutes = (form: FormSpec, current: number): number =>
  Math.max(
    1,
    Math.ceil((form.estimated_minutes * (form.steps.length - current)) / form.steps.length)
  );

/** The values to show for an answered question; empty when unanswered. */
export function answerParts(
  q: Question,
  answers: Answers,
  all: Question[] = []
): { chips: string[]; text: string; assets: { label: string; link: string }[] } {
  const v = answers[q.id];
  const empty = { chips: [], text: "", assets: [] };
  switch (q.type) {
    case "single":
    case "multi": {
      const picked = pickedOf(q, answers);
      const other = asString(answers[`${q.id}_other`]).trim();
      const chips = picked.map((p) =>
        p === OTHER_VALUE && other ? `Lainnya: ${other}` : optionLabel(q, p)
      );
      return { ...empty, chips };
    }
    case "priority_per_choice": {
      const prio = asRecord(v);
      const labels = { wajib: "Wajib", pelengkap: "Pelengkap" } as const;
      const src = all.find((x) => x.id === q.priority_of);
      return {
        ...empty,
        chips: Object.entries(prio).map(([k, p]) => {
          const name = src ? optionLabel(src, k) : k;
          return `${name}: ${labels[p as keyof typeof labels] ?? asString(p)}`;
        }),
      };
    }
    case "checklist_assets":
      return {
        ...empty,
        assets: Object.entries(asRecord(v)).map(([k, a]) => ({
          label: optionLabel(q, k),
          link: asString(asRecord(a).link).trim(),
        })),
      };
    case "slot":
      return { ...empty, text: asString(v) ? slotLabel(asString(v)) : "" };
    case "date_or_flexible": {
      const d = asRecord(v);
      return { ...empty, text: d.flexible === true ? "Fleksibel" : asString(d.date) };
    }
    default:
      return { ...empty, text: asString(v) };
  }
}

/** The answers to send on submit: only visible questions, with stale companions removed. */
export function cleanAnswers(form: FormSpec, answers: Answers, slotsOn = false): Answers {
  const out: Answers = {};
  for (const step of form.steps) {
    for (const q of visibleQuestions(step, answers, slotsOn)) {
      const v = answers[q.id];
      if (v === undefined) continue;
      if (q.type === "priority_per_choice") {
        const chosen = asStrings(answers[q.priority_of ?? ""]);
        out[q.id] = Object.fromEntries(
          Object.entries(asRecord(v)).filter(([k]) => chosen.includes(k))
        );
      } else if (q.type === "date_or_flexible") {
        const d = asRecord(v);
        out[q.id] =
          d.flexible === true ? { flexible: true } : { flexible: false, date: asString(d.date) };
      } else {
        out[q.id] = v;
      }
      if (q.allow_other && pickedOf(q, answers).includes(OTHER_VALUE)) {
        out[`${q.id}_other`] = asString(answers[`${q.id}_other`]).trim();
      }
    }
  }
  return out;
}
