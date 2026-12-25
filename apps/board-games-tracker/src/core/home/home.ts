import type { LibraryGame } from "@/core/collection/library.contract";

/** Everything the signed-in home page shows about one account's library. */
export type HomeSummary = {
  baseGames: number;
  expansions: number;
  favoriteGames: LibraryGame[];
  favorites: number;
  heaviestGame: LibraryGame | null;
  playedBaseGames: number;
  recentlyAdded: LibraryGame[];
  totalSpent: number;
  unplayed: LibraryGame[];
  wishlist: LibraryGame[];
  wishlistGames: number;
};
