import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Heading, optional caption, and visualization rendered inside a card. */
type ChartCardProps = {
  children: ReactNode;
  className?: string;
  compact?: boolean;
  hint?: string;
  title: string;
};

/**
 * Translucent chart frame with a softly tinted plotting area.
 *
 * @param root0 - Props.
 * @param root0.children - Content rendered inside the component.
 * @param root0.className - Optional classes merged with the component styles, typically a column span.
 * @param root0.compact - Whether the plotting area uses the shorter height suited to a handful of ranked rows.
 * @param root0.hint - Localized caption explaining how the chart counts its data.
 * @param root0.title - Localized heading displayed by the component.
 * @returns A titled card containing the supplied chart.
 */
export function ChartCard({
  children,
  className,
  compact = false,
  hint,
  title,
}: ChartCardProps): ReactNode {
  return (
    <section
      className={cn(
        "glass-panel min-w-0 overflow-hidden rounded-xl p-5 sm:p-7",
        className,
      )}
    >
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {hint ? (
        <p className="text-muted-foreground mt-1 text-xs leading-5">{hint}</p>
      ) : null}
      <div
        className={cn(
          "bg-muted/25 min-w-0 rounded-lg p-3 sm:p-4",
          compact ? "h-72" : "h-88",
          hint ? "mt-3" : "mt-5",
        )}
      >
        {children}
      </div>
    </section>
  );
}
