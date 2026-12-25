"use client";

import { Heart, Puzzle, Wallet } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CountUp } from "@/components/atoms/CountUp/CountUp";
import { Meeple } from "@/components/atoms/Meeple/Meeple";
import { GameArtworkLink } from "@/components/molecules/GameArtworkLink/GameArtworkLink";
import { WeightBar } from "@/components/molecules/WeightBar/WeightBar";
import type { HomeSummary } from "@/core";
import { useCurrencyFormatter } from "@/hooks/useCurrencyFormatter";
import { cn } from "@/utils/cn";
import { weightNumberFormat } from "@/utils/weightFormat";

/** Most figures drawn for the played games, however large the shelf is. */
const maxMeeples = 24;

/** Shared look of one row in the totals tile. */
const totalClass =
  "flex items-center gap-2.75 py-1.5 text-[0.9375rem] [&_svg]:size-4.75";

/** Library snapshot and the currency its spending is written in. */
type ShelfPulseProps = {
  currency: string;
  summary: HomeSummary;
};

/**
 * Three tiles under the home shelf: games played, the heaviest game, and totals.
 */
export function ShelfPulse({ currency, summary }: ShelfPulseProps): ReactNode {
  const format = useFormatter();
  const formatCurrency = useCurrencyFormatter(currency);
  const t = useTranslations("dashboard");
  const { baseGames, heaviestGame, playedBaseGames } = summary;
  const meeples = Math.min(baseGames, maxMeeples);
  const filled =
    baseGames > 0 ? Math.round((playedBaseGames / baseGames) * meeples) : 0;

  return (
    <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.25fr_1fr_1fr]">
      <section className="bg-card rounded-2xl p-4.5 md:col-span-2 xl:col-span-1">
        <h2 className="text-lg font-bold tracking-tight">
          <span className="text-primary mr-1.5 text-3xl tracking-tighter">
            <CountUp
              format={(value) => format.number(Math.round(value))}
              value={playedBaseGames}
            />
          </span>
          {t("playedOf", { total: baseGames })}
        </h2>
        <div aria-hidden="true" className="mt-3.5 flex flex-wrap gap-1.25">
          {Array.from({ length: meeples }, (_, index) => (
            <Meeple
              className={cn(
                "animate-pop size-7.25",
                index < filled ? "text-primary" : "text-muted-strong",
              )}
              key={`meeple-${index}`}
              style={{ animationDelay: `${index * 35}ms` }}
            />
          ))}
        </div>
      </section>

      {heaviestGame?.weight ? (
        <section className="group/card bg-card flex items-center gap-4.5 rounded-2xl p-3">
          <GameArtworkLink
            className="h-32 w-26 rounded-lg"
            game={heaviestGame}
          />
          <div className="min-w-0">
            <p className="text-muted-foreground">{t("heaviest")}</p>
            <h2 className="mt-0.5 mb-2 line-clamp-2 text-xl leading-tight font-bold tracking-tight wrap-anywhere">
              {heaviestGame.name}
            </h2>
            <p className="flex items-center gap-2.5 font-bold">
              <WeightBar weight={heaviestGame.weight} />
              {format.number(heaviestGame.weight, weightNumberFormat)}
            </p>
          </div>
        </section>
      ) : null}

      <section
        aria-label={t("glanceTitle")}
        className={cn(
          "bg-card grid content-between rounded-2xl p-4.5",
          heaviestGame?.weight ? undefined : "xl:col-span-2",
        )}
      >
        <p className={cn(totalClass, "[&_svg]:text-accent")}>
          <Wallet aria-hidden="true" />
          {t("spent")}
          <strong className="text-accent ml-auto text-xl tracking-tight">
            <CountUp format={formatCurrency} value={summary.totalSpent} />
          </strong>
        </p>
        <p className={cn(totalClass, "[&_svg]:text-primary")}>
          <Puzzle aria-hidden="true" />
          {t("expansions")}
          <strong className="ml-auto text-xl tracking-tight">
            {format.number(summary.expansions)}
          </strong>
        </p>
        <p className={cn(totalClass, "[&_svg]:text-primary")}>
          <Heart aria-hidden="true" />
          {t("shelves.favorites")}
          <strong className="ml-auto text-xl tracking-tight">
            {format.number(summary.favorites)}
          </strong>
        </p>
      </section>
    </div>
  );
}
