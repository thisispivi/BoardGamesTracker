import type { CollectionGame } from "@/core";

/** Covers fanned out in the home hero. */
export const homeShowcaseSize = 5;

/** Unplayed base games offered in the home rail. */
export const homeUnplayedSize = 12;

/** Latest collection additions listed on the home page. */
export const homeRecentSize = 5;

/** Wishlist covers previewed on the home page. */
export const homeWishlistPreviewSize = 4;

/**
 * Orders hero candidates the way the home page query does: favourites first,
 * then games with artwork, keeping the given newest-first order otherwise.
 *
 * @param games - Owned base games, newest first.
 * @returns The covers to show in the home hero.
 */
export function pickShowcase(games: CollectionGame[]): CollectionGame[] {
  return games
    .toSorted(
      (left, right) =>
        Number(right.favorite) - Number(left.favorite) ||
        Number(right.imageUrl !== null) - Number(left.imageUrl !== null),
    )
    .slice(0, homeShowcaseSize);
}

/**
 * Finds the most complex rated game, breaking ties by name as the home page
 * query does. Unrated games, stored with no or zero weight, never qualify.
 *
 * @param games - Owned base games.
 * @returns The heaviest rated game, or null when none is rated.
 */
export function pickHeaviestGame(
  games: CollectionGame[],
): CollectionGame | null {
  return (
    games
      .filter((game) => (game.weight ?? 0) > 0)
      .toSorted(
        (left, right) =>
          (right.weight ?? 0) - (left.weight ?? 0) ||
          left.name.localeCompare(right.name, "en"),
      )[0] ?? null
  );
}
