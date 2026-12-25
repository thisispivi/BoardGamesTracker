import type { GameWeightBand } from "@/core/collection/collection";
import type { PriceBand } from "@/core/collectionStats/collectionStats.contract";

/** Minimum collection shape required for aggregate statistics. */
export type StatGame = {
  bggId: number;
  categories: string[];
  gifted: boolean;
  hasPlayed: boolean;
  imageUrl: string | null;
  isExpansion: boolean;
  maxPlayers: number;
  maxPlaytime: number;
  mechanics: string[];
  minPlayers: number;
  minPlaytime: number;
  moneySpent: number;
  name: string;
  weight: number | null;
  yearPublished: number | null;
};

/** One labeled count used by category and mechanic charts. */
export type CountDatum = { name: string; value: number };

/** One of the dearest purchases, with the cover shown on its bar. */
export type PurchaseDatum = {
  bggId: number;
  imageUrl: string | null;
  name: string;
  value: number;
};

/** One complexity band and how many rated games fall inside it. */
export type ComplexityDatum = { key: GameWeightBand; value: number };

/** Session-length bands in ascending duration order. */
export type PlaytimeBand = "quick" | "short" | "medium" | "long";

/** One session-length band and how many games declare a fitting duration. */
export type PlaytimeDatum = { key: PlaytimeBand; value: number };

/** How many base games can be played at one exact table size. */
export type PlayerCountDatum = { players: number; value: number };

/** How many base games were first published in one decade. */
export type DecadeDatum = { decade: number; value: number };

/** One spend bracket and how many priced games fall inside it. */
export type PriceBandDatum = { key: PriceBand; value: number };

/** Aggregate insights derived from a user's owned collection. */
export type CollectionStats = {
  averagePlaytime: number | null;
  averageSpent: number;
  averageWeight: number | null;
  baseGames: number;
  categories: CountDatum[];
  complexity: ComplexityDatum[];
  decades: DecadeDatum[];
  expansions: number;
  mechanics: CountDatum[];
  medianSpent: number;
  mostExpensive: PurchaseDatum[];
  playedBaseGames: number;
  playerCounts: PlayerCountDatum[];
  playtime: PlaytimeDatum[];
  prices: PriceBandDatum[];
  pricedItems: number;
  totalItems: number;
  totalSpent: number;
};
