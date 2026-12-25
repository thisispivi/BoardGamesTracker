"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { LibraryFacetGame, NumberRange } from "@/core";
import { cn } from "@/utils/cn";
import {
  isFullRange,
  largestTable,
  pickTableSize,
  playerRangeBounds,
} from "@/utils/libraryFilters";

/** Games being filtered and the chosen number of players. */
type PlayerCountFieldProps = {
  games: LibraryFacetGame[];
  onValueChange: (value: NumberRange) => void;
  value: NumberRange;
};

/**
 * Picks how many are playing: one tap for a table size, two for a range.
 *
 * The bar above each size shows how many games fit it.
 */
export function PlayerCountField({
  games,
  onValueChange,
  value,
}: PlayerCountFieldProps): ReactNode {
  const t = useTranslations("libraryFilters");
  const isAny = isFullRange(value, playerRangeBounds);
  const sizes = Array.from({ length: largestTable }, (_, index) => {
    const size = index + 1;
    return {
      count: games.filter(
        (game) =>
          game.minPlayers <=
            (size === largestTable ? playerRangeBounds.max : size) &&
          game.maxPlayers >= size,
      ).length,
      size,
    };
  });
  const most = Math.max(...sizes.map(({ count }) => count), 1);

  return (
    <div className="grid grid-cols-8 gap-1.25">
      {sizes.map(({ count, size }) => {
        const isChosen = !isAny && size >= value.min && size <= value.max;
        const label = size === largestTable ? `${size}+` : String(size);
        return (
          <button
            aria-label={t("tableSize", { count, size: label })}
            aria-pressed={isChosen}
            className="group grid gap-1.25 rounded-lg font-bold"
            key={size}
            onClick={() => onValueChange(pickTableSize(value, size))}
            type="button"
          >
            <span aria-hidden="true" className="flex h-9 items-end">
              <span
                className={cn(
                  "w-full rounded-t-[0.3125rem] rounded-b-[0.125rem] transition-colors duration-280",
                  isChosen ? "bg-primary" : "bg-muted-strong",
                )}
                style={{ height: `${Math.max(12, (count / most) * 100)}%` }}
              />
            </span>
            <span
              className={cn(
                "grid h-10 place-items-center rounded-lg transition duration-280 group-active:scale-94",
                isChosen
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted group-hover:bg-muted-strong",
              )}
            >
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
