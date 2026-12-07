"use client";

import type { ReactNode } from "react";
import { CartesianGrid } from "recharts";

/** Which axis a Cartesian grid draws lines along. */
type ChartGridProps = {
  horizontal?: boolean;
};

/**
 * Quiet grid lines that respect both application themes.
 *
 * @param root0 - Props.
 * @param root0.horizontal - Whether lines run across the value axis of a column chart instead of a bar chart.
 * @returns Theme-aware Cartesian grid lines.
 */
export function ChartGrid({ horizontal = false }: ChartGridProps): ReactNode {
  return (
    <CartesianGrid
      horizontal={horizontal}
      opacity={0.75}
      stroke="var(--border)"
      strokeDasharray="4 5"
      vertical={!horizontal}
    />
  );
}
