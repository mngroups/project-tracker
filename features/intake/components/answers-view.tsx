import { cn } from "@mono/utils";

import { CAPTION } from "@/components/section-title";
import { formatProjectDate } from "@/features/projects/helpers/format-date";

import { answerParts, isHttpUrl, visibleQuestions } from "../helpers/form-spec";
import { type Answers, type FormSpec, SLOT_ID } from "../schema";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Read-only render of an intake's answers, grouped by the form's steps. Only visible
 * questions that have an answer are shown, so conditional answers appear only when present.
 * Asset links are clickable only when they are http(s) URLs.
 */
export function AnswersView({
  form,
  answers,
  className,
}: {
  form: FormSpec;
  answers: Answers;
  className?: string;
}) {
  // A booked slot answers the day/time preferences, so they stay hidden next to it.
  const slotPicked = typeof answers[SLOT_ID] === "string" && answers[SLOT_ID] !== "";
  const all = form.steps.flatMap((s) => s.questions);
  const steps = form.steps
    .map((step) => ({
      step,
      rows: visibleQuestions(step, answers, slotPicked)
        .map((q) => ({ q, parts: answerParts(q, answers, all) }))
        .filter(({ parts }) => parts.chips.length || parts.text || parts.assets.length),
    }))
    .filter(({ rows }) => rows.length > 0);

  return (
    <div className={cn("grid min-w-0 gap-4", className)} data-testid="intake-answers">
      {steps.map(({ step, rows }) => (
        <section
          key={step.id}
          aria-label={step.title}
          className="min-w-0 space-y-4 rounded-2xl border bg-card p-5 md:p-6"
        >
          <h2 className={CAPTION}>{step.title}</h2>
          <dl className="grid min-w-0 gap-4 md:grid-cols-2">
            {rows.map(({ q, parts }) => {
              const wide = q.type !== "text" && q.type !== "email" && q.type !== "tel";
              return (
                <div key={q.id} className={cn("min-w-0 space-y-1", wide && "md:col-span-2")}>
                  <dt className="text-xs text-muted-foreground">
                    {q.label.replace(/\s*\(opsional\)\s*$/i, "")}
                  </dt>
                  <dd className="min-w-0 break-words whitespace-pre-line">
                    {parts.chips.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5">
                        {parts.chips.map((chip) => (
                          <li
                            key={chip}
                            className="rounded-full border bg-primary/10 px-3 py-1 text-sm"
                          >
                            {chip}
                          </li>
                        ))}
                      </ul>
                    )}
                    {parts.assets.length > 0 && (
                      <ul className="space-y-1">
                        {parts.assets.map((a) => (
                          <li key={a.label} className="min-w-0">
                            <span className="font-medium">{a.label}</span>
                            {a.link &&
                              (isHttpUrl(a.link) ? (
                                <>
                                  {": "}
                                  <a
                                    href={a.link}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="break-all text-primary hover:underline"
                                  >
                                    {a.link}
                                  </a>
                                </>
                              ) : (
                                <span className="break-all text-muted-foreground">: {a.link}</span>
                              ))}
                          </li>
                        ))}
                      </ul>
                    )}
                    {parts.text &&
                      (DATE.test(parts.text) ? formatProjectDate(parts.text) : parts.text)}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </div>
  );
}
