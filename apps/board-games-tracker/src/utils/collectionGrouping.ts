import Fuse from "fuse.js";

import type { LibraryGame } from "@/core";
import { normalizeSearchText } from "@/utils/search";

/** A base game and the owned expansions displayed beneath it. */
type CollectionGroup = {
  base: LibraryGame;
  expansions: LibraryGame[];
};

/**
 * Title comparisons one grouping may spend.
 *
 * One takes 20 to 170 microseconds on the server's only thread, so this holds a
 * grouping to about two seconds at worst.
 */
const maxFuzzyComparisons = 10_000;

/** Collection groups and expansions without an owned, resolvable parent. */
type GroupedCollection = {
  groups: CollectionGroup[];
  ungrouped: LibraryGame[];
};

/**
 * Measures shared normalized title tokens for cautious expansion matching.
 *
 * @param left - First collection group in the comparison.
 * @param right - Second collection group in the comparison.
 * @returns The proportion of normalized search tokens shared by both names.
 */
function tokenOverlap(left: string, right: string): number {
  const leftTokens = new Set(left.split(" "));
  const rightTokens = new Set(right.split(" "));
  const shared = [...leftTokens].filter((token) => rightTokens.has(token));
  return (
    shared.length / Math.max(1, Math.min(leftTokens.size, rightTokens.size))
  );
}

/**
 * Finds the base game whose whole title starts an expansion's title.
 *
 * @param expansionName - Normalized expansion title.
 * @param baseByName - Base games keyed by normalized title.
 * @returns The base game with the longest such title, when there is one.
 */
function longestTitlePrefix(
  expansionName: string,
  baseByName: ReadonlyMap<string, LibraryGame>,
): LibraryGame | undefined {
  for (
    let end = expansionName.lastIndexOf(" ");
    end > 0;
    end = expansionName.lastIndexOf(" ", end - 1)
  ) {
    const base = baseByName.get(expansionName.slice(0, end));
    if (base) return base;
  }
  return undefined;
}

/**
 * Associates expansions with an owned base game using BGG links before title matching.
 *
 * Approximate title matching compares every base game, so it runs last and only
 * within a fixed budget; expansions left over stay ungrouped.
 *
 * @param games - The candidate games.
 * @returns Base-game groups and collection entries without a resolvable parent.
 */
export function groupCollection(games: LibraryGame[]): GroupedCollection {
  const baseGames = games.filter((game) => !game.isExpansion);
  const expansions = games.filter((game) => game.isExpansion);
  const baseGamesByBggId = new Map(baseGames.map((game) => [game.bggId, game]));
  const searchableBases = baseGames.map((game) => ({
    game,
    normalizedName: normalizeSearchText(game.name),
  }));
  const baseByExpansionId = new Map<number, LibraryGame>();
  const baseByName = new Map<string, LibraryGame>();
  for (const { game, normalizedName } of searchableBases) {
    for (const bggId of game.expansionBggIds) {
      if (!baseByExpansionId.has(bggId)) baseByExpansionId.set(bggId, game);
    }
    if (!baseByName.has(normalizedName)) baseByName.set(normalizedName, game);
  }
  let remainingComparisons = maxFuzzyComparisons;
  const fuzzyBases = new Fuse(searchableBases, {
    keys: ["normalizedName"],
    threshold: 0.58,
    ignoreLocation: true,
    includeScore: true,
  });
  const expansionMap = new Map<string, LibraryGame[]>();
  const ungrouped: LibraryGame[] = [];

  for (const expansion of expansions) {
    const linkedParent = expansion.expandsBggIds
      .map((bggId) => baseGamesByBggId.get(bggId))
      .find((game) => game !== undefined);
    const expansionName = normalizeSearchText(expansion.name);
    let base =
      linkedParent ??
      baseByExpansionId.get(expansion.bggId) ??
      longestTitlePrefix(expansionName, baseByName);
    if (!base && remainingComparisons >= baseGames.length) {
      remainingComparisons -= baseGames.length;
      base = fuzzyBases
        .search(expansionName, { limit: 3 })
        .find(
          (result) =>
            tokenOverlap(expansionName, result.item.normalizedName) >= 0.5,
        )?.item.game;
    }
    if (!base) {
      ungrouped.push(expansion);
      continue;
    }
    const grouped = expansionMap.get(base.id) ?? [];
    grouped.push(expansion);
    expansionMap.set(base.id, grouped);
  }

  return {
    groups: baseGames.map((base) => ({
      base,
      expansions: (expansionMap.get(base.id) ?? []).sort((left, right) =>
        left.name.localeCompare(right.name),
      ),
    })),
    ungrouped,
  };
}
