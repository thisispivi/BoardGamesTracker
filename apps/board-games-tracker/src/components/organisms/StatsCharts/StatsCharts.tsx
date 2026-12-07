"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { AxisDomainItem } from "recharts";
import {
  Area,
  AreaChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartGrid } from "@/components/atoms/ChartGrid/ChartGrid";
import { ComplexitySlice } from "@/components/atoms/ComplexitySlice/ComplexitySlice";
import { EmptyChart } from "@/components/atoms/EmptyChart/EmptyChart";
import { ChartCard } from "@/components/molecules/ChartCard/ChartCard";
import { ChartTooltip } from "@/components/molecules/ChartTooltip/ChartTooltip";
import { ColumnChart } from "@/components/organisms/ColumnChart/ColumnChart";
import { RankingChart } from "@/components/organisms/RankingChart/RankingChart";
import type {
  ComplexityDatum,
  CountDatum,
  DecadeDatum,
  PlayerCountDatum,
  PlaytimeDatum,
  PriceBand,
  PriceBandDatum,
} from "@/core";
import { priceBandBounds, priceBands } from "@/core";
import { useCurrencyFormatter } from "@/hooks/useCurrencyFormatter";
import { axisTick, chartColors } from "@/utils/chartTheme";
import { moneyNumberFormat } from "@/utils/currency";
import { getTaxonomyLabel } from "@/utils/gameTaxonomy";
import { weightNumberFormat } from "@/utils/weightFormat";

/** Slice colors of the complexity ring, in ascending complexity order. */
const complexityColors = [
  chartColors.emerald,
  chartColors.sky,
  chartColors.indigo,
  chartColors.rose,
];

/** Value axis spanning BoardGameGeek's complete weight scale. */
const weightDomain: readonly [AxisDomainItem, AxisDomainItem] = [0, 5];

/** Aggregated collection statistics rendered across the chart dashboard. */
type StatsChartsProps = {
  categories: CountDatum[];
  complexity: ComplexityDatum[];
  currency: string;
  decades: DecadeDatum[];
  easiestGames: CountDatum[];
  hardestGames: CountDatum[];
  mechanics: CountDatum[];
  mostExpensive: CountDatum[];
  playerCounts: PlayerCountDatum[];
  playtime: PlaytimeDatum[];
  prices: PriceBandDatum[];
};

/**
 * Responsive, accessible visual summaries for collection statistics.
 *
 * @param root0 - Props.
 * @param root0.categories - BoardGameGeek categories associated with the games.
 * @param root0.complexity - Complexity distribution rendered by the charts.
 * @param root0.currency - ISO currency code used to format monetary values.
 * @param root0.decades - Publication counts per decade, in chronological order.
 * @param root0.easiestGames - Lightest rated base games, lightest first.
 * @param root0.hardestGames - Heaviest rated base games, heaviest first.
 * @param root0.mechanics - BoardGameGeek mechanics associated with the games.
 * @param root0.mostExpensive - Highest-cost games included in the ranking.
 * @param root0.playerCounts - Base games playable at each exact table size.
 * @param root0.playtime - Base games grouped by declared session length.
 * @param root0.prices - Priced games grouped into spend brackets.
 * @returns The rendered stats charts.
 */
export function StatsCharts({
  categories,
  complexity,
  currency,
  decades,
  easiestGames,
  hardestGames,
  mechanics,
  mostExpensive,
  playerCounts,
  playtime,
  prices,
}: StatsChartsProps): ReactNode {
  const format = useFormatter();
  const locale = useLocale();
  const t = useTranslations();

  const formatCurrency = useCurrencyFormatter(currency);

  /**
   * Formats a chart count as a plain localized number for an axis tick.
   *
   * @param value - Count reported by the axis.
   * @returns The localized number.
   */
  function formatCount(value: number): string {
    return format.number(value);
  }

  /**
   * Describes a chart count as a pluralized number of games.
   *
   * @param value - Count reported by the hovered chart datum.
   * @returns The localized game count.
   */
  function formatGameCount(value: number | string): string {
    return t("stats.gamesCount", { count: Number(value) });
  }

  /**
   * Formats a BGG complexity value on its one-to-five scale.
   *
   * @param value - Numeric complexity reported by the chart.
   * @returns A localized weight label.
   */
  function formatWeight(value: number | string): string {
    return t("stats.weightValue", {
      value: format.number(Number(value), weightNumberFormat),
    });
  }

  /**
   * Formats a bracket bound as a round figure in the user's own currency.
   *
   * @param value - Bracket bound, always a whole amount.
   * @returns The localized amount without decimals.
   */
  function formatPriceBound(value: number): string {
    return format.number(value, moneyNumberFormat(currency, 0));
  }

  /**
   * Names one spend bracket by its bounds in the user's own currency.
   *
   * @param band - Bracket key, ordered from cheapest to dearest.
   * @returns The localized bracket label.
   */
  function formatPriceBand(band: PriceBand): string {
    const previousBand = priceBands[priceBands.indexOf(band) - 1];
    const lower =
      previousBand === undefined ? null : priceBandBounds[previousBand];
    const upper = priceBandBounds[band];
    if (upper === null) {
      return t("stats.price.over", { value: formatPriceBound(lower ?? 0) });
    }
    if (lower === null) {
      return t("stats.price.upTo", { value: formatPriceBound(upper) });
    }
    return t("stats.price.between", {
      from: formatPriceBound(lower),
      to: formatPriceBound(upper),
    });
  }

  const complexityData = complexity.map((datum, index) => ({
    fill: complexityColor(index),
    name: t(`stats.complexity.${datum.key}`),
    value: datum.value,
  }));
  const categoryData = categories.map((datum) => ({
    ...datum,
    name: getTaxonomyLabel(datum.name, "category", locale),
  }));
  const mechanicData = mechanics.map((datum) => ({
    ...datum,
    name: getTaxonomyLabel(datum.name, "mechanic", locale),
  }));
  const playerData = playerCounts.map((datum, index) => ({
    name:
      index === playerCounts.length - 1
        ? t("stats.playersOpen", { count: datum.players })
        : String(datum.players),
    value: datum.value,
  }));
  const playtimeData = playtime.map((datum) => ({
    name: t(`stats.playtime.${datum.key}`),
    value: datum.value,
  }));
  const decadeData = decades.map((datum) => ({
    name: t("stats.decade", { decade: String(datum.decade) }),
    value: datum.value,
  }));
  const priceData = prices.map((datum) => ({
    name: formatPriceBand(datum.key),
    value: datum.value,
  }));

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard compact title={t("stats.expensiveChart")}>
        <RankingChart
          color={chartColors.amber}
          data={mostExpensive}
          tickFormatter={formatCurrency}
          valueFormatter={(value) => formatCurrency(Number(value))}
        />
      </ChartCard>

      <ChartCard compact title={t("stats.complexityChart")}>
        {complexityData.some((datum) => datum.value > 0) ? (
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1">
              <ResponsiveContainer height="100%" width="100%">
                <PieChart>
                  <Pie
                    cornerRadius={10}
                    data={complexityData}
                    dataKey="value"
                    innerRadius="52%"
                    minAngle={6}
                    nameKey="name"
                    outerRadius="82%"
                    paddingAngle={5}
                    shape={ComplexitySlice}
                    stroke="none"
                  />
                  <Tooltip
                    content={<ChartTooltip valueFormatter={formatGameCount} />}
                    isAnimationActive={false}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="flex shrink-0 flex-wrap justify-center gap-x-5 gap-y-2 px-2 pt-2 pb-1">
              {complexityData.map((datum) => (
                <li
                  className="text-foreground/75 flex items-center gap-2 text-xs"
                  key={datum.name}
                >
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: datum.fill }}
                  />
                  {datum.name}
                  <strong className="text-foreground tabular-nums">
                    {datum.value}
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <EmptyChart />
        )}
      </ChartCard>

      <ChartCard
        compact
        hint={t("stats.easiestHint")}
        title={t("stats.easiestChart")}
      >
        <RankingChart
          color={chartColors.emerald}
          data={easiestGames}
          domain={weightDomain}
          tickFormatter={formatCount}
          valueFormatter={formatWeight}
        />
      </ChartCard>

      <ChartCard
        compact
        hint={t("stats.hardestHint")}
        title={t("stats.hardestChart")}
      >
        <RankingChart
          color={chartColors.rose}
          data={hardestGames}
          domain={weightDomain}
          tickFormatter={formatCount}
          valueFormatter={formatWeight}
        />
      </ChartCard>

      <ChartCard compact title={t("stats.categoriesChart")}>
        <RankingChart
          color={chartColors.indigo}
          data={categoryData}
          tickFormatter={formatCount}
          valueFormatter={formatGameCount}
        />
      </ChartCard>

      <ChartCard compact title={t("stats.mechanicsChart")}>
        <RankingChart
          color={chartColors.rose}
          data={mechanicData}
          tickFormatter={formatCount}
          valueFormatter={formatGameCount}
        />
      </ChartCard>

      <ChartCard hint={t("stats.playersHint")} title={t("stats.playersChart")}>
        {playerData.some((datum) => datum.value > 0) ? (
          <ColumnChart
            color={chartColors.emerald}
            data={playerData}
            valueFormatter={formatGameCount}
          />
        ) : (
          <EmptyChart />
        )}
      </ChartCard>

      <ChartCard title={t("stats.playtimeChart")}>
        {playtimeData.some((datum) => datum.value > 0) ? (
          <ColumnChart
            color={chartColors.sky}
            data={playtimeData}
            valueFormatter={formatGameCount}
          />
        ) : (
          <EmptyChart />
        )}
      </ChartCard>

      <ChartCard title={t("stats.decadesChart")}>
        {decadeData.length ? (
          <ResponsiveContainer height="100%" width="100%">
            <AreaChart
              data={decadeData}
              margin={{ left: 0, right: 12, top: 8 }}
            >
              <defs>
                <linearGradient id="decade-area" x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={chartColors.indigo}
                    stopOpacity={0.5}
                  />
                  <stop
                    offset="100%"
                    stopColor={chartColors.indigo}
                    stopOpacity={0.04}
                  />
                </linearGradient>
              </defs>
              <ChartGrid horizontal />
              <XAxis
                axisLine={false}
                dataKey="name"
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
                content={<ChartTooltip valueFormatter={formatGameCount} />}
                cursor={{ stroke: "var(--border)" }}
                isAnimationActive={false}
              />
              <Area
                activeDot={{ r: 5, strokeWidth: 0 }}
                dataKey="value"
                dot={{ fill: chartColors.indigo, r: 3, strokeWidth: 0 }}
                fill="url(#decade-area)"
                stroke={chartColors.indigo}
                strokeWidth={2}
                type="monotone"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart />
        )}
      </ChartCard>

      <ChartCard hint={t("stats.priceHint")} title={t("stats.priceChart")}>
        {priceData.some((datum) => datum.value > 0) ? (
          <ColumnChart
            color={chartColors.amber}
            data={priceData}
            valueFormatter={formatGameCount}
          />
        ) : (
          <EmptyChart />
        )}
      </ChartCard>
    </div>
  );
}

/**
 * Picks a complexity slice color, cycling once the palette is exhausted.
 *
 * @param index - Position of the band within the ring.
 * @returns A CSS color usable as a fill.
 */
function complexityColor(index: number): string {
  return (
    complexityColors[index % complexityColors.length] ?? chartColors.emerald
  );
}
