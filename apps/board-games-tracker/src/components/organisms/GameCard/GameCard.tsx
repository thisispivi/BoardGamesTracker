"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CollectionCost } from "@/components/atoms/CollectionCost/CollectionCost";
import { FavoriteControl } from "@/components/molecules/FavoriteControl/FavoriteControl";
import { PlayedControl } from "@/components/molecules/PlayedControl/PlayedControl";
import { ExpansionRow } from "@/components/organisms/ExpansionRow/ExpansionRow";
import { GameActionsMenu } from "@/components/organisms/GameActionsMenu/GameActionsMenu";
import { GameCardShell } from "@/components/organisms/GameCardShell/GameCardShell";
import type { CollectionGame } from "@/core";

/** Game data, related expansions, and permissions shown by a card. */
type GameCardProps = {
  compact?: boolean;
  currency: string;
  eager?: boolean;
  expansions?: CollectionGame[];
  game: CollectionGame;
  readOnly?: boolean;
};

/**
 * Collection card with its owner controls and the expansions grouped under it.
 *
 * @param root0 - Props.
 * @param root0.compact - Whether to render the single-line expansion presentation.
 * @param root0.currency - ISO currency code used to format monetary values.
 * @param root0.eager - Whether the artwork should load with high priority.
 * @param root0.expansions - Expansion entries associated with the base game.
 * @param root0.game - Game record displayed or changed by the component.
 * @param root0.readOnly - Whether mutation controls must be omitted.
 * @returns The rendered game card.
 */
export function GameCard({
  compact = false,
  currency,
  eager = false,
  expansions = [],
  game,
  readOnly = false,
}: GameCardProps): ReactNode {
  const t = useTranslations();

  if (compact) {
    return (
      <article className="bg-card shadow-soft hover:border-accent/40 rounded-xl border p-1.5 transition-colors duration-200">
        <ExpansionRow currency={currency} game={game} readOnly={readOnly} />
      </article>
    );
  }

  return (
    <GameCardShell
      actions={
        readOnly ? null : (
          <>
            <FavoriteControl game={game} />
            <PlayedControl game={game} />
            <GameActionsMenu currency={currency} game={game} />
          </>
        )
      }
      eager={eager}
      game={game}
      meta={<CollectionCost currency={currency} game={game} />}
    >
      {expansions.length > 0 ? (
        <section className="bg-muted/40 border-t px-2 py-2 sm:px-3">
          <div className="text-muted-foreground flex items-center justify-between gap-2 px-1 pb-1 text-[0.6875rem] font-bold tracking-wide uppercase">
            <span>{t("game.expansions")}</span>
            <span className="tabular-nums">{expansions.length}</span>
          </div>
          <div className="max-h-40 space-y-0.5 overflow-y-auto overscroll-contain pr-0.5">
            {expansions.map((expansion) => (
              <ExpansionRow
                currency={currency}
                game={expansion}
                key={expansion.id}
                readOnly={readOnly}
              />
            ))}
          </div>
        </section>
      ) : null}
    </GameCardShell>
  );
}
