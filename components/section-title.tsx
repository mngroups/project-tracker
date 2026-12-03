import { cn } from "@mono/utils";
import type { ReactNode } from "react";

/** Small uppercase caption above a section. */
export const CAPTION = "text-xs font-semibold tracking-wider text-muted-foreground uppercase";

export function SectionTitle({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2 id={id} className={cn(CAPTION, className)}>
      {children}
    </h2>
  );
}
