"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CollectionCost } from "@/components/atoms/CollectionCost/CollectionCost";
import { FavoriteControl } from "@/components/molecules/FavoriteControl/FavoriteControl";
import { GameArtworkLink } from "@/components/molecules/GameArtworkLink/GameArtworkLink";
import { GameTitle } from "@/components/molecules/GameTitle/GameTitle";
import { PlayedControl } from "@/components/molecules/PlayedControl/PlayedControl";
import { GameActionsMenu } from "@/components/organisms/GameActionsMenu/GameActionsMenu";
import type { CollectionGame } from "@/core";

/** Game, currency, and permissions used by one expansion row. */
type ExpansionRowProps = {
  currency: string;
  game: CollectionGame;
  readOnly: boolean;
};

/**
 * Compact expansion line showing artwork, year, price, and its own actions.
 *
 * @param root0 - Props.
 * @param root0.currency - ISO currency code used to format monetary values.
 * @param root0.game - Expansion record displayed or changed by the component.
 * @param root0.readOnly - Whether mutation controls must be omitted.
 * @returns The rendered expansion row.
 */
export function ExpansionRow({
  currency,
  game,
  readOnly,
}: ExpansionRowProps): ReactNode {
  const t = useTranslations();
  return (
    <div className="hover:bg-card flex items-center gap-2.5 rounded-lg p-1 transition">
      <GameArtworkLink className="w-10 sm:w-11" game={game} />
      <div className="min-w-0 flex-1">
        <GameTitle as="p" className="text-xs font-semibold" name={game.name} />
        <p className="text-muted-foreground mt-0.5 flex items-center gap-1 truncate text-[0.6875rem]">
          <span>{game.yearPublished ?? t("common.yearUnknown")}</span>
          <CollectionCost currency={currency} game={game} />
        </p>
      </div>
      {readOnly ? null : (
        <div className="flex shrink-0 items-center">
          <FavoriteControl game={game} />
          <PlayedControl game={game} />
          <GameActionsMenu currency={currency} game={game} />
        </div>
      )}
    </div>
  );
}
