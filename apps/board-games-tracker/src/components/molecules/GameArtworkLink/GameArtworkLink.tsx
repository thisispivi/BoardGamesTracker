"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import type { LibraryGame } from "@/core";
import { getBggGameUrl } from "@/utils/bggGameUrl";
import { cn } from "@/utils/cn";

/** Artwork size and game used by the BoardGameGeek artwork link. */
type GameArtworkLinkProps = {
  className?: string;
  eager?: boolean;
  game: LibraryGame;
};

/**
 * Links the uncovered box art to its BoardGameGeek page.
 *
 * Nothing is drawn over the artwork, so the box stays readable at the small
 * sizes the library cards use; every action lives beside the image instead.
 *
 * @param root0 - Props.
 * @param root0.className - Optional classes merged with the artwork size.
 * @param root0.eager - Whether the artwork should load with high priority.
 * @param root0.game - Game record whose artwork and identity are linked.
 * @returns Linked artwork sized by the caller.
 */
export function GameArtworkLink({
  className,
  eager = false,
  game,
}: GameArtworkLinkProps): ReactNode {
  const t = useTranslations();
  return (
    <Tooltip content={t("game.openBgg")}>
      <a
        aria-label={t("game.openBggAria", { name: game.name })}
        className={cn("block shrink-0 self-start rounded-md", className)}
        href={getBggGameUrl(game.bggId)}
        rel="noopener noreferrer"
        target="_blank"
      >
        <GameArtwork
          className="aspect-auto size-full rounded-[inherit]"
          decorative
          eager={eager}
          imageClassName="transition-transform duration-500 group-hover/card:scale-106"
          imageUrl={game.imageUrl}
          name={game.name}
        />
      </a>
    </Tooltip>
  );
}
