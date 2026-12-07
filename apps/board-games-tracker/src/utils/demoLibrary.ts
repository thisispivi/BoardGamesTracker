import type { DemoLibrary, HomeSummary } from "@/core";
import { demoLibrarySchema } from "@/core";
import exampleLibrary from "@/core/demo/library.json";
import { calculateCollectionStats } from "@/utils/collectionStats";
import {
  homeRecentSize,
  homeUnplayedSize,
  homeWishlistPreviewSize,
  pickHeaviestGame,
  pickShowcase,
} from "@/utils/homeSummary";

/** Fixed clock that keeps the fictional account's relative dates reproducible. */
export const demoNow = new Date("2026-10-06T12:00:00Z");

const dayMs = 24 * 60 * 60 * 1_000;

/**
 * Dates the fictional additions one day apart, newest first.
 *
 * @param index - Position in the newest-first collection, starting at 0.
 * @returns When that game was added, `index + 1` days before `demoNow`.
 */
export function demoAddedAt(index: number): Date {
  return new Date(demoNow.getTime() - (index + 1) * dayMs);
}

/**
 * Loads the fictional library with artwork served beneath the demo's base path.
 *
 * @param basePath - Deployment prefix, empty locally or the GitHub repository path.
 * @returns Validated collection and wishlist cards containing only fictional account data.
 */
export function createDemoLibrary(basePath = ""): DemoLibrary {
  const library = demoLibrarySchema.parse(exampleLibrary);
  for (const game of [...library.collection, ...library.wishlist]) {
    game.imageUrl = `${basePath}/demo/games/${game.bggId}.jpg`;
    game.thumbnailUrl = game.imageUrl;
  }
  return library;
}

/**
 * Computes the dashboard from the same fictional library used by the other pages.
 *
 * @param library - Validated example collection and wishlist.
 * @returns Counts, covers, and sample addition times consistent with the library.
 */
export function summarizeDemoLibrary(library: DemoLibrary): HomeSummary {
  const stats = calculateCollectionStats(library.collection);
  const baseGames = library.collection.filter((game) => !game.isExpansion);
  return {
    baseGames: stats.baseGames,
    expansions: stats.expansions,
    favorites: library.collection.filter((game) => game.favorite).length,
    heaviestGame: pickHeaviestGame(baseGames),
    playedBaseGames: stats.playedBaseGames,
    recentlyAdded: library.collection
      .slice(0, homeRecentSize)
      .map((game, index) => ({
        addedAt: demoAddedAt(index),
        game,
      })),
    showcase: pickShowcase(baseGames),
    totalSpent: stats.totalSpent,
    unplayed: baseGames
      .filter((game) => !game.hasPlayed)
      .slice(0, homeUnplayedSize),
    wishlist: library.wishlist.slice(0, homeWishlistPreviewSize),
    wishlistGames: library.wishlist.length,
  };
}
