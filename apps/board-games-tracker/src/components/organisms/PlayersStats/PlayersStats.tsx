"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { EmptyChart } from "@/components/atoms/EmptyChart/EmptyChart";
import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { Meeple } from "@/components/atoms/Meeple/Meeple";
import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import { ChartCard } from "@/components/molecules/ChartCard/ChartCard";
import { ColumnChart } from "@/components/molecules/ColumnChart/ColumnChart";
import { SessionDonut } from "@/components/molecules/SessionDonut/SessionDonut";
import type { CollectionStats, LibraryGame } from "@/core";

/** Table size shown first. */
const defaultTable = 4;

/** Most covers listed under the chart before the rest becomes a number. */
const maxCovers = 48;

/** Owned games and the figures derived from them. */
type PlayersStatsProps = {
  collection: LibraryGame[];
  stats: CollectionStats;
};

/**
 * Which games fit each table size, and how long a session takes.
 */
export function PlayersStats({
  collection,
  stats,
}: PlayersStatsProps): ReactNode {
  const t = useTranslations("stats");
  const [players, setPlayers] = useState(defaultTable);
  const largest = stats.playerCounts.at(-1)?.players ?? defaultTable;
  const fitting = collection.filter(
    (game) =>
      !game.isExpansion &&
      game.minPlayers > 0 &&
      (game.minPlayers <= players || players === largest) &&
      game.maxPlayers >= players,
  );

  /**
   * Writes a table size, where the largest also covers any above it.
   *
   * @param size - Table size.
   * @returns The size as shown on the chart.
   */
  function sizeLabel(size: number): string {
    return size === largest ? t("playersOpen", { count: size }) : String(size);
  }

  return (
    <div className="grid gap-3 xl:grid-cols-3">
      <ChartCard
        className="xl:col-span-2"
        hint={t("hints.players")}
        title={t("fittingGames", {
          count: fitting.length,
          players,
          size: sizeLabel(players),
        })}
      >
        {stats.playerCounts.some(({ value }) => value > 0) ? (
          <>
            <div className="flex h-62.5">
              <ColumnChart
                columns={stats.playerCounts.map((datum) => ({
                  description: t("fittingGames", {
                    count: datum.value,
                    players: datum.players,
                    size: sizeLabel(datum.players),
                  }),
                  label: sizeLabel(datum.players),
                  value: datum.value,
                }))}
                icon={<Meeple className="text-muted-foreground" />}
                onSelect={(index) =>
                  setPlayers(stats.playerCounts[index]?.players ?? defaultTable)
                }
                selected={stats.playerCounts.findIndex(
                  (datum) => datum.players === players,
                )}
              />
            </div>
            <ul
              className="mt-4 flex min-h-28 flex-wrap content-start items-center gap-1.75"
              key={players}
            >
              {fitting.slice(0, maxCovers).map((game, index) => (
                <Tooltip content={game.name} key={game.id}>
                  <li
                    className="animate-pop"
                    style={{ animationDelay: `${index * 18}ms` }}
                  >
                    <GameArtwork
                      className="ease-spring aspect-auto h-13 w-11.5 rounded-md transition-transform duration-280 hover:scale-118"
                      imageUrl={game.imageUrl}
                      name={game.name}
                      sizes="56px"
                    />
                  </li>
                </Tooltip>
              ))}
              {fitting.length > maxCovers ? (
                <li className="text-primary px-1.5 font-bold">
                  +{fitting.length - maxCovers}
                </li>
              ) : null}
            </ul>
          </>
        ) : (
          <EmptyChart />
        )}
      </ChartCard>
      <ChartCard hint={t("hints.playtime")} title={t("playtimeChart")}>
        {stats.averagePlaytime === null ? (
          <EmptyChart />
        ) : (
          <SessionDonut
            average={stats.averagePlaytime}
            bands={stats.playtime}
          />
        )}
      </ChartCard>
    </div>
  );
}
