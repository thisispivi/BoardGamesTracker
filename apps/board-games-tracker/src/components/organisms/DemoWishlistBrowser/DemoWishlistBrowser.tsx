"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { LibraryGrid } from "@/components/atoms/LibraryGrid/LibraryGrid";
import { NoMatches } from "@/components/molecules/NoMatches/NoMatches";
import { GameCardShell } from "@/components/organisms/GameCardShell/GameCardShell";
import { LibraryControls } from "@/components/organisms/LibraryControls/LibraryControls";
import type { LibraryGame } from "@/core";
import {
  createLibraryFilters,
  filterAndSortLibraryGames,
} from "@/utils/libraryFilters";

/** Fictional wishlist browsed by the static demo. */
type DemoWishlistBrowserProps = {
  games: LibraryGame[];
};

/**
 * Browses the fictional wishlist with the product's filters and card layout.
 *
 * It renders the same card as `WishlistCard` without the purchase and removal
 * actions, which would call server actions the static export cannot serve.
 *
 * @param root0 - Wishlist displayed by the browser.
 * @param root0.games - Complete example wishlist.
 * @returns A searchable, filterable wishlist without account mutation controls.
 */
export function DemoWishlistBrowser({
  games,
}: DemoWishlistBrowserProps): ReactNode {
  const [filters, setFilters] = useState(createLibraryFilters);
  const locale = useLocale();
  const t = useTranslations();
  const filtered = filterAndSortLibraryGames(games, filters, locale);

  return (
    <>
      <LibraryControls
        filters={filters}
        games={games}
        onChange={setFilters}
        resultCount={filtered.length}
        title={t("wishlist.title")}
        total={games.length}
      />
      {filtered.length > 0 ? (
        <LibraryGrid>
          {filtered.map((game, index) => (
            <GameCardShell game={game} index={index} key={game.id} />
          ))}
        </LibraryGrid>
      ) : (
        <NoMatches onReset={() => setFilters(createLibraryFilters())} />
      )}
    </>
  );
}
