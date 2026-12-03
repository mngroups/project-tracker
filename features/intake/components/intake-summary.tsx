import { formatBytes } from "@/features/project-detail/components/attachment-list";

import type { IntakeLinkView } from "../schema";
import { AnswersView } from "./answers-view";

/** Read-only view of a submitted form: the answers by step, then the uploaded files. */
export function IntakeSummary({ view }: { view: IntakeLinkView }) {
  return (
    <div className="space-y-4" data-testid="intake-summary">
      <AnswersView form={view.form} answers={view.answers} />
      {view.files.length > 0 && (
        <section className="space-y-2 rounded-2xl border bg-card p-5 md:p-6">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Lampiran
          </h2>
          <ul className="space-y-1 text-sm">
            {view.files.map((f) => (
              <li key={f.id} className="break-words">
                {f.file_name} ({formatBytes(f.size)})
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
