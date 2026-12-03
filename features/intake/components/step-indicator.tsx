import { cn } from "@mono/utils";
import { Check } from "lucide-react";

/** Numbered steps with connectors on desktop; "Langkah n dari N" plus a bar on phones. */
export function StepIndicator({
  titles,
  current,
}: {
  titles: readonly string[];
  /** Zero-based. */
  current: number;
}) {
  return (
    <nav aria-label="Langkah pengisian" className="min-w-0">
      <div className="space-y-2 md:hidden">
        <p className="text-sm font-medium">
          <span className="text-primary">
            Langkah {current + 1} dari {titles.length}
          </span>
          <span className="text-muted-foreground"> · {titles[current]}</span>
        </p>
        <div className="flex gap-1.5" aria-hidden>
          {titles.map((title, i) => (
            <span
              key={title}
              className={cn("h-1.5 flex-1 rounded-full", i <= current ? "bg-primary" : "bg-muted")}
            />
          ))}
        </div>
      </div>
      <ol className="hidden items-center md:flex">
        {titles.map((title, i) => (
          <li
            key={title}
            aria-current={i === current ? "step" : undefined}
            className={cn("flex items-center", i < titles.length - 1 && "flex-1")}
          >
            <span className="flex items-center gap-3">
              <span
                className={cn(
                  "inline-flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold",
                  i < current && "border-primary bg-primary text-primary-foreground",
                  i === current && "border-primary bg-primary/10 text-primary",
                  i > current && "bg-card text-muted-foreground"
                )}
              >
                {i < current ? <Check className="size-4" aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-sm font-medium whitespace-nowrap",
                  i === current ? "text-foreground" : "sr-only"
                )}
              >
                {title}
              </span>
            </span>
            {i < titles.length - 1 && (
              <span
                aria-hidden
                className={cn("mx-4 h-px flex-1", i < current ? "bg-primary" : "bg-border")}
              />
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
