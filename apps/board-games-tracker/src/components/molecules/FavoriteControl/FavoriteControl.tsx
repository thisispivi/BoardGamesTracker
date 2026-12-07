"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import type { CollectionGame } from "@/core";
import { toggleFavoriteAction } from "@/server/actions/collection";
import { cn } from "@/utils/cn";

/** Game record used by the optimistic favorite control. */
type FavoriteControlProps = { game: CollectionGame };

/**
 * Favorite toggle placed beside the card actions rather than over the artwork.
 *
 * @returns A favorite toggle for the game.
 */
export function FavoriteControl({ game }: FavoriteControlProps): ReactNode {
  const t = useTranslations();
  const label = game.favorite
    ? t("game.removeFavorite")
    : t("game.addFavorite");
  return (
    <form action={toggleFavoriteAction}>
      <input name="itemId" type="hidden" value={game.id} />
      <input name="favorite" type="hidden" value={String(!game.favorite)} />
      <Tooltip content={label}>
        <button
          aria-label={label}
          aria-pressed={game.favorite}
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full transition",
            game.favorite
              ? "text-accent hover:bg-accent/10"
              : "text-muted-foreground hover:bg-muted hover:text-accent",
          )}
          type="submit"
        >
          <Heart className={cn("size-4", game.favorite && "fill-current")} />
        </button>
      </Tooltip>
    </form>
  );
}
