"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { EmptyChart } from "@/components/atoms/EmptyChart/EmptyChart";
import { ChartCard } from "@/components/molecules/ChartCard/ChartCard";
import { ColumnChart } from "@/components/molecules/ColumnChart/ColumnChart";
import { PriceRanking } from "@/components/molecules/PriceRanking/PriceRanking";
import { StatFigures } from "@/components/molecules/StatFigures/StatFigures";
import {
  type CollectionStats,
  type PriceBand,
  priceBandBounds,
  priceBands,
} from "@/core";
import { useCurrencyFormatter } from "@/hooks/useCurrencyFormatter";
import { moneyNumberFormat } from "@/utils/currency";

/** Derived figures and the currency they are written in. */
type MoneyStatsProps = {
  currency: string;
  stats: CollectionStats;
};

/**
 * What the collection cost: totals, the dearest purchases, and price brackets.
 */
export function MoneyStats({ currency, stats }: MoneyStatsProps): ReactNode {
  const format = useFormatter();
  const formatCurrency = useCurrencyFormatter(currency);
  const t = useTranslations("stats");

  /**
   * Names one spend bracket by its bounds in the user's own currency.
   *
   * @param band - Bracket key, ordered from cheapest to dearest.
   * @returns The localized bracket label.
   */
  function formatPriceBand(band: PriceBand): string {
    const previousBand = priceBands[priceBands.indexOf(band) - 1];
    const lower =
      previousBand === undefined ? 0 : priceBandBounds[previousBand];
    const upper = priceBandBounds[band];
    const from = format.number(lower ?? 0, moneyNumberFormat(currency, 0));
    if (upper === null) return t("price.over", { value: from });
    const to = format.number(upper, moneyNumberFormat(currency, 0));
    return lower === 0
      ? t("price.upTo", { value: to })
      : t("price.between", { from, to });
  }

  return (
    <>
      <StatFigures
        figures={[
          {
            format: formatCurrency,
            label: t("totalValue"),
            value: stats.totalSpent,
          },
          {
            format: formatCurrency,
            hint: t("hints.averagePrice"),
            label: t("averagePrice"),
            value: stats.averageSpent,
          },
          {
            format: formatCurrency,
            hint: t("hints.medianPrice"),
            label: t("medianPrice"),
            value: stats.medianSpent,
          },
          {
            format: (value) => format.number(Math.round(value)),
            hint: t("hints.pricedCoverage"),
            label: t("pricedCoverage"),
            suffix: t("outOf", { total: stats.totalItems }),
            value: stats.pricedItems,
          },
        ]}
        tone="accent"
      />
      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          hint={t("hints.expensive")}
          title={t("expensiveChart")}
        >
          {stats.mostExpensive.length > 0 ? (
            <PriceRanking
              formatPrice={formatCurrency}
              purchases={stats.mostExpensive}
            />
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
        <ChartCard hint={t("hints.prices")} title={t("priceChart")}>
          {stats.prices.some(({ value }) => value > 0) ? (
            <ColumnChart
              columns={stats.prices.map(({ key, value }) => {
                const label = formatPriceBand(key);
                return {
                  description: `${label}: ${t("gamesCount", { count: value })}`,
                  label,
                  value,
                };
              })}
              tone="accent"
            />
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
      </div>
    </>
  );
}
