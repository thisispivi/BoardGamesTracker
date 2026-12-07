"use client";

import type { ReactNode } from "react";

/** Recharts tooltip datum normalized for the shared tooltip renderer. */
type TooltipEntry = {
  color?: string;
  fill?: string;
  payload?: { name?: string };
  value?: number | string;
};

/** Active Recharts payload and optional value formatter for a tooltip. */
type ChartTooltipProps = {
  active?: boolean;
  label?: number | string;
  payload?: readonly TooltipEntry[];
  valueFormatter?: (value: number | string) => string;
};

/**
 * Theme-aware tooltip shared by every chart on the page.
 *
 * @param root0 - Props.
 * @param root0.active - Whether the tooltip is currently visible.
 * @param root0.label - Localized label displayed by the control.
 * @param root0.payload - Chart entries supplied for the active data point.
 * @param root0.valueFormatter - Function that formats a numeric tooltip value.
 * @returns A formatted tooltip for the active chart datum, or null when inactive.
 */
export function ChartTooltip({
  active,
  label,
  payload,
  valueFormatter = String,
}: ChartTooltipProps): ReactNode {
  const entry = payload?.[0];
  if (!active || entry?.value === undefined) return null;
  const name = entry.payload?.name ?? label;

  return (
    <div className="bg-card/95 min-w-36 rounded-lg border p-3 shadow-2xl backdrop-blur-md">
      {name !== undefined ? (
        <p className="text-foreground/80 max-w-56 text-xs leading-4">{name}</p>
      ) : null}
      <div className="mt-1.5 flex items-center gap-2">
        <span
          className="size-2.5 rounded-full"
          style={{ background: entry.color ?? entry.fill ?? "var(--primary)" }}
        />
        <p className="font-display text-base font-bold tabular-nums">
          {valueFormatter(entry.value)}
        </p>
      </div>
    </div>
  );
}
