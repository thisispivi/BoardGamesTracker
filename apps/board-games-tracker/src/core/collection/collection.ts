import type {
  LibraryGame,
  LibraryPage,
  LibraryPageQuery,
  LibraryWeightFilter,
} from "@/core/collection/library.contract";

/** One complexity band over BoardGameGeek's inclusive one-to-five weight scale. */
export type GameWeightBand = Exclude<LibraryWeightFilter, "all">;

/** Fields required to show how many games each filter choice holds. */
export type LibraryFacetGame = Pick<
  LibraryGame,
  | "categories"
  | "isExpansion"
  | "maxPlayers"
  | "maxPlaytime"
  | "mechanics"
  | "minPlayers"
>;

/** Loads one window of library results and stops once its signal aborts. */
export type LibraryPageLoader = (
  query: LibraryPageQuery,
  signal: AbortSignal,
) => Promise<LibraryPage>;

/** Serializable result returned by collection mutations. */
export type CollectionActionState = {
  success: boolean;
  message: string;
};

/** How many base games one account owns and how many games it wants. */
export type LibraryCounts = {
  collection: number;
  wishlist: number;
};
