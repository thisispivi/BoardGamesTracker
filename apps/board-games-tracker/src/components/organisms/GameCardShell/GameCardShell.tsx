"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useMemo } from "react";

import { GameArtworkLink } from "@/components/molecules/GameArtworkLink/GameArtworkLink";
import { GameFacts } from "@/components/molecules/GameFacts/GameFacts";
import { GameTitle } from "@/components/molecules/GameTitle/GameTitle";
import { TagRow } from "@/components/molecules/TagRow/TagRow";
import type { LibraryGame } from "@/core";
import { cn } from "@/utils/cn";
import { buildGameTags } from "@/utils/gameTags";

/** Cards whose covers load at once because they start above the fold. */
const eagerCards = 4;

/** Game, its controls, an optional footer, and its place in the grid. */
type GameCardShellProps = {
  actions?: ReactNode;
  children?: ReactNode;
  game: LibraryGame;
  index?: number;
  isRemoved?: boolean;
  meta?: ReactNode;
};

/**
 * Horizontal card layout shared by the collection and the wishlist.
 *
 * The artwork is deliberately thumbnail sized: the card is a scannable index
 * entry, and the facts, taxonomy, and actions are what a library is browsed by.
 */
export function GameCardShell({
  actions,
  children,
  game,
  index = 0,
  isRemoved = false,
  meta,
}: GameCardShellProps): ReactNode {
  const locale = useLocale();
  const t = useTranslations("common");
  const tags = useMemo(() => buildGameTags(game, locale), [game, locale]);

  return (
    <article
      className={cn(
        "group/card bg-card animate-rise hover:shadow-lift min-w-0 rounded-xl p-2.5 transition duration-280",
        isRemoved && "scale-94 opacity-0",
      )}
      inert={isRemoved}
      style={{ animationDelay: `${Math.min(index, 12) * 28}ms` }}
    >
      <div className="flex gap-3 min-[24rem]:gap-3.5">
        <GameArtworkLink
          className="h-28 w-22 min-[24rem]:h-31 min-[24rem]:w-26"
          eager={index < eagerCards}
          game={game}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1 pt-0.75">
              <GameTitle
                className="text-base leading-tight font-bold"
                name={game.name}
              />
              <p className="text-muted-foreground mt-0.5 flex flex-wrap gap-x-2.25">
                <span>{game.yearPublished ?? t("yearUnknown")}</span>
                {meta}
              </p>
            </div>
            {actions ? (
              <div className="-mt-1.25 -mr-1.25 flex shrink-0 md:-mt-0.5 md:-mr-0.5">
                {actions}
              </div>
            ) : null}
          </div>
          <TagRow className="mt-1.75" tags={tags} />
          <GameFacts className="mt-auto pt-3 pr-1 pb-1" game={game} />
        </div>
      </div>
      {children}
    </article>
  );
}
