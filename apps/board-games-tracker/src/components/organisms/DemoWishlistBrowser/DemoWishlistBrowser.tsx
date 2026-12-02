"use client";

import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";
import { GameCardShell } from "@/components/organisms/GameCardShell/GameCardShell";
import { LibraryControls } from "@/components/organisms/LibraryControls/LibraryControls";
import type { CollectionGame } from "@/core";
import {
  createLibraryFilters,
  filterAndSortLibraryGames,
} from "@/utils/libraryFilters";

/** Fictional wishlist browsed by the static demo. */
type DemoWishlistBrowserProps = {
  games: CollectionGame[];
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
      <LibraryControls filters={filters} games={games} onChange={setFilters} />
      {filtered.length > 0 ? (
        <div className="grid items-start gap-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((game, index) => (
            <GameCardShell eager={index < 3} game={game} key={game.id} />
          ))}
        </div>
      ) : (
        <EmptyState description={t("wishlist.noMatches")} icon={Search} />
      )}
    </>
  );
}
