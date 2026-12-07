"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartGrid } from "@/components/atoms/ChartGrid/ChartGrid";
import { ChartTooltip } from "@/components/molecules/ChartTooltip/ChartTooltip";
import type { CountDatum } from "@/core";
import { axisTick, tooltipCursor } from "@/utils/chartTheme";

/** Short-labelled data rendered as vertical columns. */
type ColumnChartProps = {
  color: string;
  data: CountDatum[];
  valueFormatter: (value: number | string) => string;
};

/**
 * Vertical columns suited to short ordered labels such as table sizes.
 *
 * @param root0 - Props.
 * @param root0.color - Fill painted on every column of the chart.
 * @param root0.data - Labeled counts drawn in their natural order.
 * @param root0.valueFormatter - Function that formats a value for the tooltip.
 * @returns A vertical column chart.
 */
export function ColumnChart({
  color,
  data,
  valueFormatter,
}: ColumnChartProps): ReactNode {
  return (
    <ResponsiveContainer height="100%" width="100%">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <ChartGrid horizontal />
        <XAxis
          axisLine={false}
          dataKey="name"
          interval={0}
          tick={axisTick}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          axisLine={false}
          tick={axisTick}
          tickLine={false}
          width={32}
        />
        <Tooltip
          content={<ChartTooltip valueFormatter={valueFormatter} />}
          cursor={tooltipCursor}
          isAnimationActive={false}
        />
        <Bar
          dataKey="value"
          fill={color}
          maxBarSize={46}
          radius={[8, 8, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
