"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { type ReactNode, useMemo, useState } from "react";

import { EmptyChart } from "@/components/atoms/EmptyChart/EmptyChart";
import { Segmented } from "@/components/atoms/Segmented/Segmented";
import { BubbleChart } from "@/components/molecules/BubbleChart/BubbleChart";
import { ChartCard } from "@/components/molecules/ChartCard/ChartCard";
import { ColumnChart } from "@/components/molecules/ColumnChart/ColumnChart";
import { StatFigures } from "@/components/molecules/StatFigures/StatFigures";
import { WeightSwarm } from "@/components/molecules/WeightSwarm/WeightSwarm";
import type { CollectionStats, LibraryGame } from "@/core";
import { getTaxonomyLabel } from "@/utils/gameTaxonomy";

/** Owned games and the figures derived from them. */
type GamesStatsProps = {
  collection: LibraryGame[];
  stats: CollectionStats;
};

/**
 * What the collection is made of: counts, complexity, themes, and age.
 */
export function GamesStats({ collection, stats }: GamesStatsProps): ReactNode {
  const format = useFormatter();
  const locale = useLocale();
  const t = useTranslations("stats");
  const [taxonomy, setTaxonomy] = useState<"category" | "mechanic">("category");
  const taxonomyData = useMemo(
    () =>
      (taxonomy === "category" ? stats.categories : stats.mechanics).map(
        (datum) => ({
          ...datum,
          name: getTaxonomyLabel(datum.name, taxonomy, locale),
        }),
      ),
    [locale, stats, taxonomy],
  );

  /**
   * Writes a counted figure as a whole number.
   *
   * @param value - Figure at any moment of the count.
   * @returns The localized number.
   */
  function formatCount(value: number): string {
    return format.number(Math.round(value));
  }

  return (
    <>
      <StatFigures
        figures={[
          {
            format: formatCount,
            hint: t("hints.totalItems"),
            label: t("totalItems"),
            value: stats.totalItems,
          },
          {
            format: formatCount,
            label: t("baseGames"),
            value: stats.baseGames,
          },
          {
            format: formatCount,
            label: t("expansions"),
            value: stats.expansions,
          },
          {
            format: formatCount,
            label: t("playedGames"),
            suffix: t("outOf", { total: stats.baseGames }),
            value: stats.playedBaseGames,
          },
        ]}
      />
      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-3"
          hint={t("hints.complexity")}
          title={t("complexityChart")}
        >
          {stats.averageWeight === null ? (
            <EmptyChart />
          ) : (
            <WeightSwarm
              average={stats.averageWeight}
              bands={stats.complexity}
              games={collection}
            />
          )}
        </ChartCard>
        <ChartCard
          action={
            <Segmented
              className="max-md:w-full"
              label={t("taxonomyChart")}
              onValueChange={setTaxonomy}
              options={[
                { label: t("categories"), value: "category" },
                { label: t("mechanics"), value: "mechanic" },
              ]}
              value={taxonomy}
            />
          }
          className="xl:col-span-2"
          hint={t("hints.taxonomy")}
          title={t("taxonomyChart")}
        >
          {taxonomyData.length > 0 ? (
            <BubbleChart data={taxonomyData} key={taxonomy} />
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
        <ChartCard hint={t("hints.decades")} title={t("decadesChart")}>
          {stats.decades.length > 0 ? (
            <ColumnChart
              columns={stats.decades.map(({ decade, value }) => {
                const label = t("decade", { decade: String(decade) });
                return {
                  description: `${label}: ${t("gamesCount", { count: value })}`,
                  label,
                  value,
                };
              })}
            />
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
      </div>
    </>
  );
}
