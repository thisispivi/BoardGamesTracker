"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { LibraryGame } from "@/core";
import { moneyNumberFormat } from "@/utils/currency";

/** Recorded cost of one game and the currency it was recorded in. */
type CollectionCostProps = {
  currency: string;
  game: LibraryGame;
};

/**
 * Renders a recorded price or the gifted label without implying a zero price.
 */
export function CollectionCost({
  currency,
  game,
}: CollectionCostProps): ReactNode {
  const format = useFormatter();
  const t = useTranslations();
  if (!game.gifted && game.moneySpent <= 0) return null;

  return (
    <span className="text-foreground font-semibold">
      {game.gifted
        ? t("game.gifted")
        : format.number(game.moneySpent, moneyNumberFormat(currency))}
    </span>
  );
}
