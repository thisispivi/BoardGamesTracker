"use client";

import type { ReactNode } from "react";

import { CountUp } from "@/components/atoms/CountUp/CountUp";
import { InfoHint } from "@/components/atoms/InfoHint/InfoHint";
import { cn } from "@/utils/cn";

/** One large figure, how to write it, and what it counts. */
type StatFigure = {
  format: (value: number) => string;
  hint?: string;
  label: string;
  suffix?: string;
  value: number;
};

/** Figures of one view and their color. */
type StatFiguresProps = {
  figures: StatFigure[];
  tone?: "accent" | "primary";
};

/**
 * Row of large figures that count up when the view opens.
 */
export function StatFigures({
  figures,
  tone = "primary",
}: StatFiguresProps): ReactNode {
  return (
    <dl className="mb-5.5 grid grid-cols-2 gap-x-3 gap-y-4 xl:grid-cols-4">
      {figures.map((figure) => (
        <div className="flex min-w-0 flex-col-reverse" key={figure.label}>
          <dt className="text-muted-foreground text-[0.9375rem] leading-tight">
            {figure.label}
            {figure.hint === undefined ? null : (
              <span className="ml-1.5 inline-block">
                <InfoHint>{figure.hint}</InfoHint>
              </span>
            )}
          </dt>
          <dd
            className={cn(
              "text-[1.75rem] leading-tight font-bold tracking-tighter md:text-4xl",
              tone === "accent" ? "text-accent" : "text-primary",
            )}
          >
            <CountUp format={figure.format} value={figure.value} />
            {figure.suffix === undefined ? null : (
              <span className="ml-1.5 text-lg font-semibold tracking-normal">
                {figure.suffix}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
