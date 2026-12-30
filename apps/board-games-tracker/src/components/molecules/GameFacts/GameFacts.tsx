"use client";

import { Brain, Clock3, type LucideIcon, Star, Users } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { LibraryGame } from "@/core";
import { useDurationFormatter } from "@/hooks/useDurationFormatter";
import { cn } from "@/utils/cn";
import { weightNumberFormat } from "@/utils/weightFormat";

/** One decimal, the precision BoardGameGeek scores are read at. */
const ratingFormat = { maximumFractionDigits: 1, minimumFractionDigits: 1 };

/** Game, the surface the facts sit on, and optional classes. */
type GameFactsProps = {
  className?: string;
  game: LibraryGame;
  tone?: "card" | "side";
};

/** One icon and value, and the sentence assistive technology reads for them. */
type GameFactProps = {
  children: ReactNode;
  icon: LucideIcon;
  iconClassName: string;
  label: string;
};

/**
 * Shows player count, playtime, BGG complexity, and the BGG community score.
 *
 * On a card the four sit in even columns, so they line up from card to card.
 * Complexity keeps every meaningful decimal BoardGameGeek publishes, because
 * the bands used elsewhere in the app are derived from that exact value.
 */
export function GameFacts({
  className,
  game,
  tone = "card",
}: GameFactsProps): ReactNode {
  const format = useFormatter();
  const formatDuration = useDurationFormatter();
  const t = useTranslations("game");
  const players =
    game.minPlayers === game.maxPlayers
      ? String(game.minPlayers)
      : `${game.minPlayers}–${game.maxPlayers}`;
  const duration = formatDuration(game.maxPlaytime);
  const iconColor = tone === "card" ? "text-primary" : "";

  return (
    <ul
      aria-label={t("facts")}
      className={cn(
        "font-semibold whitespace-nowrap",
        tone === "card"
          ? "grid grid-cols-[minmax(2.75rem,max-content)_minmax(3.5rem,max-content)_minmax(2.75rem,max-content)_max-content] justify-between gap-x-2 text-[0.8125rem] max-[21.25rem]:flex max-[21.25rem]:flex-wrap max-[21.25rem]:justify-start max-[21.25rem]:gap-y-1 md:text-sm"
          : "flex flex-wrap gap-x-4.5 gap-y-1.5",
        className,
      )}
    >
      <GameFact
        icon={Users}
        iconClassName={iconColor}
        label={t("playerCount", { count: players })}
      >
        {players}
      </GameFact>
      <GameFact
        icon={Clock3}
        iconClassName={iconColor}
        label={t("playtime", { duration })}
      >
        {duration}
      </GameFact>
      {game.weight === null ? null : (
        <GameFact
          icon={Brain}
          iconClassName={iconColor}
          label={t("weight", {
            weight: format.number(game.weight, weightNumberFormat),
          })}
        >
          {format.number(game.weight, weightNumberFormat)}
        </GameFact>
      )}
      {game.bggRating === null ? null : (
        <GameFact
          icon={Star}
          iconClassName={cn("fill-current", tone === "card" && "text-accent")}
          label={t("rating", {
            rating: format.number(game.bggRating, ratingFormat),
          })}
        >
          {format.number(game.bggRating, ratingFormat)}
        </GameFact>
      )}
    </ul>
  );
}

/**
 * Renders one fact as a plain icon followed by its value.
 */
function GameFact({
  children,
  icon: Icon,
  iconClassName,
  label,
}: GameFactProps): ReactNode {
  return (
    <li>
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className="flex items-center gap-1 leading-4.5 md:gap-1.25"
      >
        <Icon className={cn("size-3.75 shrink-0 md:size-4", iconClassName)} />
        {children}
      </span>
    </li>
  );
}
