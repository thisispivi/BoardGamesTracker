"use client";

import { Dices, type LucideIcon, Puzzle, Wallet } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CountUp } from "@/components/atoms/CountUp/CountUp";
import { Meeple } from "@/components/atoms/Meeple/Meeple";
import type { HomeSummary } from "@/core";
import { useCurrencyFormatter } from "@/hooks/useCurrencyFormatter";
import { cn } from "@/utils/cn";

/** Most figures drawn for the played games, however large the shelf is. */
const maxMeeples = 24;

/** Fewest and most figures in one row, so that they fill the tile without growing huge. */
const meeplesPerRow = { fewest: 6, most: 12 };

/** Library snapshot and the currency its spending is written in. */
type ShelfPulseProps = {
  currency: string;
  summary: HomeSummary;
};

/**
 * Three tiles under the home shelf: games played, what is owned, and money spent.
 */
export function ShelfPulse({ currency, summary }: ShelfPulseProps): ReactNode {
  const format = useFormatter();
  const formatCurrency = useCurrencyFormatter(currency);
  const t = useTranslations("dashboard");
  const { baseGames, expansions, playedBaseGames, totalSpent } = summary;
  const meeples = Math.min(baseGames, maxMeeples);
  const filled =
    baseGames > 0 ? Math.round((playedBaseGames / baseGames) * meeples) : 0;
  const perRow = Math.min(
    meeplesPerRow.most,
    Math.max(meeplesPerRow.fewest, Math.ceil(meeples / 2)),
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
    <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.25fr_1fr_1fr]">
      <section className="bg-card rounded-2xl p-4.5 md:col-span-2 md:p-5.5 xl:col-span-1">
        <h2 className="text-lg font-bold tracking-tight">
          <span className="text-primary mr-1.5 text-3xl tracking-tighter">
            <CountUp format={formatCount} value={playedBaseGames} />
          </span>
          {t("playedOf", { total: baseGames })}
        </h2>
        <div
          aria-hidden="true"
          className="mt-3.5 grid gap-[1.4%]"
          style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: meeples }, (_, index) => (
            <Meeple
              className={cn(
                "animate-pop h-auto w-full",
                index < filled ? "text-primary" : "text-muted-strong",
              )}
              key={`meeple-${index}`}
              style={{ animationDelay: `${index * 35}ms` }}
            />
          ))}
        </div>
      </section>

      <div
        aria-label={t("glanceTitle")}
        className="grid gap-3 *:min-w-0 md:contents"
        role="group"
      >
        <dl className="bg-card grid grid-cols-2 items-center gap-3 rounded-2xl p-4.5 md:p-5.5">
          <Figure icon={Dices} label={t("games")}>
            <CountUp format={formatCount} value={baseGames} />
          </Figure>
          <Figure icon={Puzzle} label={t("expansions")}>
            <CountUp format={formatCount} value={expansions} />
          </Figure>
        </dl>
        <dl className="bg-card grid items-center rounded-2xl p-4.5 md:p-5.5">
          <Figure icon={Wallet} isAccent label={t("spent")}>
            <CountUp format={formatCurrency} value={totalSpent} />
          </Figure>
        </dl>
      </div>
    </div>
  );
}

/** One figure, what it counts, and its color. */
type FigureProps = {
  children: ReactNode;
  icon: LucideIcon;
  isAccent?: boolean;
  label: string;
};

/**
 * Large figure under its icon and name.
 */
function Figure({
  children,
  icon: Icon,
  isAccent = false,
  label,
}: FigureProps): ReactNode {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <Icon
          aria-hidden="true"
          className={cn("size-5", isAccent ? "text-accent" : "text-primary")}
        />
        {label}
      </dt>
      <dd
        className={cn(
          "mt-1 text-[1.75rem] leading-tight font-bold tracking-tighter md:text-4xl",
          isAccent ? "text-accent" : "text-primary",
        )}
      >
        {children}
      </dd>
    </div>
  );
}
