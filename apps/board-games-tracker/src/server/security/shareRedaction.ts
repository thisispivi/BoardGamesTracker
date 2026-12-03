import "server-only";

import type { CollectionGame } from "@/core";

/**
 * Strips the personal fields that are never part of a shared library.
 *
 * Notes and personal ratings are private regardless of what the owner shares,
 * and prices are included only when the owner opted in. Redaction happens here
 * rather than in the page so an anonymous visitor cannot recover a value by
 * reading the serialized server response.
 *
 * @param games - The owner's library entries.
 * @param includePrices - Whether the owner shares what they paid.
 * @returns Entries safe to serialize to an anonymous visitor.
 */
export function redactSharedGames(
  games: readonly CollectionGame[],
  includePrices: boolean,
): CollectionGame[] {
  return games.map((game) => publicCard(game, includePrices));
}

/**
 * One card as an anonymous visitor may see it, built field by field.
 *
 * Never spread the owner's entry: a field added to the card later would then
 * be published by default. Listing every field makes the return type ask
 * whether a new one is public, and anything not listed never leaves.
 *
 * @param game - The owner's library entry.
 * @param includePrices - Whether the owner shares what they paid.
 * @returns The entry with play history, notes and, unless shared, prices cleared.
 */
function publicCard(
  game: CollectionGame,
  includePrices: boolean,
): CollectionGame {
  return {
    id: game.id,
    favorite: game.favorite,
    hasPlayed: false,
    personalRating: null,
    notes: "",
    moneySpent: includePrices ? game.moneySpent : 0,
    gifted: includePrices ? game.gifted : false,
    gameId: game.gameId,
    bggId: game.bggId,
    name: game.name,
    imageUrl: game.imageUrl,
    thumbnailUrl: game.thumbnailUrl,
    yearPublished: game.yearPublished,
    minPlayers: game.minPlayers,
    maxPlayers: game.maxPlayers,
    minPlaytime: game.minPlaytime,
    maxPlaytime: game.maxPlaytime,
    weight: game.weight,
    bggRating: game.bggRating,
    isExpansion: game.isExpansion,
    expandsBggIds: [...game.expandsBggIds],
    expansionBggIds: [...game.expansionBggIds],
    categories: [...game.categories],
    mechanics: [...game.mechanics],
    families: [...game.families],
  };
}
