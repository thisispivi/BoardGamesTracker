"use client";

import type { ReactNode } from "react";
import type { AxisDomainItem } from "recharts";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartGrid } from "@/components/atoms/ChartGrid/ChartGrid";
import { EmptyChart } from "@/components/atoms/EmptyChart/EmptyChart";
import { RankingTick } from "@/components/atoms/RankingTick/RankingTick";
import { ChartTooltip } from "@/components/molecules/ChartTooltip/ChartTooltip";
import type { CountDatum } from "@/core";
import { axisTick, rankingLabelWidth, tooltipCursor } from "@/utils/chartTheme";

/** Value axis starting at zero and ending just past the largest value. */
const zeroBasedDomain: readonly [AxisDomainItem, AxisDomainItem] = [0, "auto"];

/** Ranked data and chart settings rendered by a horizontal bar chart. */
type RankingChartProps = {
  color: string;
  data: CountDatum[];
  domain?: readonly [AxisDomainItem, AxisDomainItem];
  tickFormatter: (value: number) => string;
  valueFormatter: (value: number | string) => string;
};

/**
 * Ranked horizontal bars suited to long taxonomy labels and game names.
 *
 * Labels start at the left edge of the plotting area rather than hugging the
 * bars, so the whole gutter is available to a long name instead of being padded
 * away whenever a short one sits above it. Every row is labelled: left to its
 * own spacing rule the axis drops every other name once the rows are close
 * together, which leaves half the ranking unreadable.
 *
 * @param root0 - Props.
 * @param root0.color - Fill painted on every bar of the chart.
 * @param root0.data - Labeled values drawn in their given order.
 * @param root0.domain - Value-axis bounds, from zero to just past the largest value unless a fixed scale applies.
 * @param root0.tickFormatter - Function that formats a value-axis tick.
 * @param root0.valueFormatter - Function that formats a value for the tooltip.
 * @returns A horizontal ranking chart, or its localized empty state.
 */
export function RankingChart({
  color,
  data,
  domain = zeroBasedDomain,
  tickFormatter,
  valueFormatter,
}: RankingChartProps): ReactNode {
  if (data.length === 0) {
    return <EmptyChart />;
  }

  return (
    <ResponsiveContainer height="100%" width="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 12 }}>
        <ChartGrid />
        <XAxis
          allowDecimals={false}
          axisLine={false}
          domain={domain}
          tick={axisTick}
          tickFormatter={tickFormatter}
          tickLine={false}
          type="number"
        />
        <YAxis
          axisLine={false}
          dataKey="name"
          interval={0}
          tick={<RankingTick />}
          tickLine={false}
          type="category"
          width={rankingLabelWidth}
        />
        <Tooltip
          content={<ChartTooltip valueFormatter={valueFormatter} />}
          cursor={tooltipCursor}
          isAnimationActive={false}
        />
        <Bar
          dataKey="value"
          fill={color}
          maxBarSize={22}
          radius={[0, 8, 8, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
