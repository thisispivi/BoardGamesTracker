import type { LibraryGame } from "@/core/collection/library.contract";

/** A collection entry together with the moment it was added. */
export type RecentLibraryGame = {
  addedAt: Date;
  game: LibraryGame;
};

/** Everything the signed-in home page shows about one account's library. */
export type HomeSummary = {
  baseGames: number;
  expansions: number;
  favorites: number;
  heaviestGame: LibraryGame | null;
  playedBaseGames: number;
  recentlyAdded: RecentLibraryGame[];
  showcase: LibraryGame[];
  totalSpent: number;
  unplayed: LibraryGame[];
  wishlist: LibraryGame[];
  wishlistGames: number;
};
