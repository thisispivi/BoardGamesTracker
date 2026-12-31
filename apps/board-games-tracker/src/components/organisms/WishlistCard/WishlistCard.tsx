"use client";

import { ShoppingBag, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { IconButton } from "@/components/atoms/IconButton/IconButton";
import { GameCardShell } from "@/components/organisms/GameCardShell/GameCardShell";
import { PurchaseDialog } from "@/components/organisms/PurchaseDialog/PurchaseDialog";
import type { LibraryGame } from "@/core";
import { useRemoveGame } from "@/hooks/useRemoveGame";

/** Wishlist game, currency, and its place in the grid. */
type WishlistCardProps = {
  currency: string;
  game: LibraryGame;
  index?: number;
};

/**
 * Wishlist card matching the collection card, with purchase and removal actions.
 */
export function WishlistCard({
  currency,
  game,
  index = 0,
}: WishlistCardProps): ReactNode {
  const t = useTranslations("wishlist");
  const { entryRef, isRemoved, remove } = useRemoveGame(game);

  return (
    <GameCardShell
      actions={
        <>
          <PurchaseDialog
            currency={currency}
            game={game}
            trigger={
              <IconButton
                hint={t("move")}
                label={t("purchaseTitle", { name: game.name })}
              >
                <ShoppingBag aria-hidden="true" />
              </IconButton>
            }
          />
          <IconButton
            hint={t("remove")}
            label={t("removeName", { name: game.name })}
            onClick={remove}
            tone="danger"
          >
            <Trash2 aria-hidden="true" />
          </IconButton>
        </>
      }
      game={game}
      index={index}
      isRemoved={isRemoved}
      ref={entryRef}
    />
  );
}
