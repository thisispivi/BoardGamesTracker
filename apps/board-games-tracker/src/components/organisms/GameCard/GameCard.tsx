"use client";

import { ChevronDown, Puzzle } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useId, useState } from "react";

import { CollectionCost } from "@/components/atoms/CollectionCost/CollectionCost";
import { Fold } from "@/components/atoms/Fold/Fold";
import { GameToggle } from "@/components/molecules/GameToggle/GameToggle";
import { ExpansionRow } from "@/components/organisms/ExpansionRow/ExpansionRow";
import { GameActionsMenu } from "@/components/organisms/GameActionsMenu/GameActionsMenu";
import { GameCardShell } from "@/components/organisms/GameCardShell/GameCardShell";
import type { LibraryGame } from "@/core";
import { useRemoveGame } from "@/hooks/useRemoveGame";
import { cn } from "@/utils/cn";

/** Game data, related expansions, and permissions shown by a card. */
type GameCardProps = {
  currency: string;
  expansions?: LibraryGame[];
  expansionsOpen?: boolean;
  game: LibraryGame;
  index?: number;
  readOnly?: boolean;
};

/**
 * Collection card with its owner controls and the expansions folded under it.
 */
export function GameCard({
  currency,
  expansions = [],
  expansionsOpen = false,
  game,
  index = 0,
  readOnly = false,
}: GameCardProps): ReactNode {
  const t = useTranslations("collection");
  const [isOpen, setIsOpen] = useState(expansionsOpen);
  const { entryRef, isRemoved, remove } = useRemoveGame(game);
  const panelId = useId();

  return (
    <GameCardShell
      actions={
        readOnly ? null : (
          <>
            <GameToggle game={game} kind="favorite" />
            <GameToggle game={game} kind="played" />
            <GameActionsMenu
              currency={currency}
              game={game}
              onRemove={remove}
            />
          </>
        )
      }
      game={game}
      index={index}
      isRemoved={isRemoved}
      meta={<CollectionCost currency={currency} game={game} />}
      ref={entryRef}
    >
      {expansions.length > 0 ? (
        <>
          <button
            aria-controls={panelId}
            aria-expanded={isOpen}
            className="text-primary hover:bg-muted mt-2 flex h-9 w-full items-center gap-2 rounded-md px-1.5 text-[0.8125rem] font-semibold transition-colors"
            onClick={() => setIsOpen(!isOpen)}
            type="button"
          >
            <Puzzle aria-hidden="true" className="size-4.75" />
            {t("expansionCount", { count: expansions.length })}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "ml-auto size-4.75 transition-transform duration-280",
                isOpen && "rotate-180",
              )}
            />
          </button>
          <Fold id={panelId} open={isOpen}>
            <div className="max-h-42 overflow-y-auto overscroll-contain">
              {expansions.map((expansion) => (
                <ExpansionRow
                  currency={currency}
                  game={expansion}
                  key={expansion.id}
                  readOnly={readOnly}
                />
              ))}
            </div>
          </Fold>
        </>
      ) : null}
    </GameCardShell>
  );
}
