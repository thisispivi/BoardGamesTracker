"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { CollectionGame } from "@/core";
import { moneyNumberFormat } from "@/utils/currency";

/** Game and currency used to display the recorded purchase cost. */
type CollectionCostProps = {
  currency: string;
  game: CollectionGame;
};

/**
 * Renders a recorded price or the gifted label without implying a zero price.
 *
 * @param root0 - Props.
 * @param root0.currency - ISO currency code used to format monetary values.
 * @param root0.game - Game record displayed or changed by the component.
 * @returns The formatted purchase cost, or null when no price was recorded.
 */
export function CollectionCost({
  currency,
  game,
}: CollectionCostProps): ReactNode {
  const format = useFormatter();
  const t = useTranslations();
  if (!game.gifted && game.moneySpent <= 0) return null;

  return (
    <>
      <span aria-hidden="true">·</span>
      <span className="text-foreground font-semibold">
        {game.gifted
          ? t("game.gifted")
          : format.number(game.moneySpent, moneyNumberFormat(currency))}
      </span>
    </>
  );
}
