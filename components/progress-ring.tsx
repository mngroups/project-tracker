"use client";

import { cn } from "@mono/utils";
import { useEffect, useState } from "react";

const SIZES = {
  sm: { box: 44, stroke: 5, text: "text-[11px]", frame: "" },
  md: { box: 64, stroke: 6, text: "text-sm", frame: "" },
  lg: { box: 96, stroke: 8, text: "text-xl", frame: "" },
  /** 64px on phones, 96px from `md`: the SVG scales with its frame. */
  hero: { box: 96, stroke: 9, text: "text-base md:text-xl", frame: "size-16 md:size-24" },
} as const;

/**
 * Circular progress with the percent in the middle. The arc grows from 0 on mount
 * (CSS transition), so a page of rings reads as "alive" without a chart library.
 */
export function ProgressRing({
  value,
  size = "md",
  label = "Progres",
  className,
}: {
  value: number;
  size?: keyof typeof SIZES;
  label?: string;
  className?: string;
}) {
  const percent = Math.min(100, Math.max(0, Math.round(value)));
  const { box, stroke, text, frame } = SIZES[size];
  const r = (box - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(percent));
    return () => cancelAnimationFrame(frame);
  }, [percent]);

  return (
    <div
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("relative inline-grid shrink-0 place-items-center", frame, className)}
      style={frame ? undefined : { width: box, height: box }}
    >
      <svg viewBox={`0 0 ${box} ${box}`} className="size-full -rotate-90" aria-hidden>
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-muted"
        />
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
          className={cn(
            "transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none",
            percent === 100 ? "stroke-emerald-500" : "stroke-primary"
          )}
        />
      </svg>
      <span className={cn("absolute font-semibold tabular-nums", text)}>{percent}%</span>
    </div>
  );
}
