"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CollectionCost } from "@/components/atoms/CollectionCost/CollectionCost";
import { GameArtworkLink } from "@/components/molecules/GameArtworkLink/GameArtworkLink";
import { GameTitle } from "@/components/molecules/GameTitle/GameTitle";
import { GameToggle } from "@/components/molecules/GameToggle/GameToggle";
import { GameActionsMenu } from "@/components/organisms/GameActionsMenu/GameActionsMenu";
import type { LibraryGame } from "@/core";
import { useRemoveGame } from "@/hooks/useRemoveGame";
import { cn } from "@/utils/cn";

/** Game, currency, and permissions used by one expansion row. */
type ExpansionRowProps = {
  currency: string;
  game: LibraryGame;
  readOnly: boolean;
};

/**
 * Compact expansion line showing artwork, year, price, and its own actions.
 */
export function ExpansionRow({
  currency,
  game,
  readOnly,
}: ExpansionRowProps): ReactNode {
  const t = useTranslations("common");
  const { entryRef, isRemoved, remove } = useRemoveGame<HTMLDivElement>(game);
  return (
    <div
      className={cn(
        "flex items-center gap-3 py-1.5 pl-1 transition duration-280",
        isRemoved && "scale-94 opacity-0",
      )}
      inert={isRemoved}
      ref={entryRef}
    >
      <GameArtworkLink className="size-10.5" game={game} />
      <div className="min-w-0 flex-1">
        <GameTitle
          as="h3"
          className="text-sm leading-tight font-bold"
          name={game.name}
        />
        <p className="text-muted-foreground mt-0.5 flex flex-wrap gap-x-2.25 text-[0.8125rem]">
          <span>{game.yearPublished ?? t("yearUnknown")}</span>
          <CollectionCost currency={currency} game={game} />
        </p>
      </div>
      {readOnly ? null : (
        <div className="flex shrink-0">
          <GameToggle game={game} kind="favorite" />
          <GameToggle game={game} kind="played" />
          <GameActionsMenu currency={currency} game={game} onRemove={remove} />
        </div>
      )}
    </div>
  );
}
