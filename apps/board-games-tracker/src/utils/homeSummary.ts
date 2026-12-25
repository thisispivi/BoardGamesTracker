import type { LibraryGame } from "@/core";

/** Games standing on each shelf of the home page. */
export const homeShelfSize = 7;

/**
 * Finds the most complex rated game, breaking ties by name as the home page
 * query does. Unrated games, stored with no or zero weight, never qualify.
 *
 * @param games - Owned base games.
 * @returns The heaviest rated game, or null when none is rated.
 */
export function pickHeaviestGame(games: LibraryGame[]): LibraryGame | null {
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
