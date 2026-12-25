"use client";

import { useFormatter, useTranslations } from "next-intl";
import { type ReactNode, useMemo } from "react";

import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import type { ComplexityDatum, LibraryGame } from "@/core";
import { useElementWidth } from "@/hooks/useElementWidth";
import { layoutSwarm, positionOnSwarm } from "@/utils/chartLayout";
import { cn } from "@/utils/cn";
import { weightNumberFormat } from "@/utils/weightFormat";

/** Wait before the last cover drops in, in milliseconds, shared evenly by all of them. */
const maxDropDelay = 900;

/** Shade of each complexity band, lightest first. */
const bandClasses = [
  "bg-[color-mix(in_srgb,var(--primary)_16%,var(--card))] rounded-l-lg",
  "bg-[color-mix(in_srgb,var(--primary)_34%,var(--card))]",
  "text-primary-foreground bg-[color-mix(in_srgb,var(--primary)_80%,var(--card))]",
  "text-primary-foreground bg-primary rounded-r-lg",
];

/** Rated games, how many each band holds, and the average complexity. */
type WeightSwarmProps = {
  average: number;
  bands: ComplexityDatum[];
  games: LibraryGame[];
};

/**
 * Every rated game as its cover, placed from the easiest to the hardest.
 */
export function WeightSwarm({
  average,
  bands,
  games,
}: WeightSwarmProps): ReactNode {
  const format = useFormatter();
  const t = useTranslations("stats");
  const [ref, width] = useElementWidth();
  const rated = useMemo(
    () =>
      games
        .flatMap((game) =>
          game.weight ? [{ ...game, weight: game.weight }] : [],
        )
        .toSorted((left, right) => left.weight - right.weight),
    [games],
  );
  const { bandShares, height, size, spots } = useMemo(
    () =>
      layoutSwarm(
        rated.map(({ weight }) => weight),
        width,
      ),
    [rated, width],
  );
  const averagePosition = Math.min(
    92,
    Math.max(8, positionOnSwarm(average, bandShares) * 100),
  );

  return (
    <>
      <div className="min-h-40" ref={ref}>
        {width === 0 ? null : (
          <ul className="relative" style={{ height }}>
            {rated.map((game, index) => {
              const label = `${game.name}, ${format.number(game.weight, weightNumberFormat)}`;
              return (
                <Tooltip content={label} key={game.id}>
                  <li
                    className="animate-drop group/spot absolute hover:z-10"
                    style={{
                      animationDelay: `${(index / rated.length) * maxDropDelay}ms`,
                      height: size,
                      width: size,
                      ...spots[index],
                    }}
                  >
                    <GameArtwork
                      className="ease-spring size-full rounded-[min(22%,0.375rem)] transition-transform duration-280 group-hover/spot:scale-135"
                      imageUrl={game.imageUrl}
                      name={game.name}
                      sizes="84px"
                    />
                  </li>
                </Tooltip>
              );
            })}
          </ul>
        )}
      </div>
      <ul
        className="mt-1.5 grid gap-0.75 font-semibold"
        style={{
          gridTemplateColumns: bandShares
            .map((share) => `minmax(0, ${share}fr)`)
            .join(" "),
        }}
      >
        {bands.map(({ key, value }, index) => (
          <li
            className={cn(
              "@container min-w-0 px-2 py-2 text-[0.8125rem] leading-tight md:text-sm",
              bandClasses[index],
            )}
            key={key}
          >
            <span className="flex flex-col justify-between gap-x-1.5 @min-[7rem]:flex-row @min-[7rem]:px-1">
              {t(`complexity.${key}`)}
              <strong className="font-bold">{value}</strong>
            </span>
          </li>
        ))}
      </ul>
      <div className="relative mt-1 h-7">
        <p
          className="text-accent before:border-b-accent absolute grid -translate-x-1/2 justify-items-center text-[0.8125rem] font-semibold whitespace-nowrap before:border-x-6 before:border-b-6 before:border-x-transparent"
          style={{ left: `${averagePosition}%` }}
        >
          {t("average", {
            weight: format.number(average, weightNumberFormat),
          })}
        </p>
      </div>
    </>
  );
}
