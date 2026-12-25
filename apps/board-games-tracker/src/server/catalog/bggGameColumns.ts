import "server-only";

import type { BggMetadata } from "@/core";

/**
 * Maps BoardGameGeek metadata to the catalog columns it fills, artwork aside.
 *
 * @param metadata - Validated BoardGameGeek metadata for one game.
 * @returns Column values for inserting or refreshing the game.
 */
export function bggGameColumns(
  metadata: BggMetadata,
): Omit<BggMetadata, "bggId" | "imageUrl"> {
  return {
    bggRating: metadata.bggRating,
    categories: metadata.categories,
    description: metadata.description,
    expandsBggIds: metadata.expandsBggIds,
    expansionBggIds: metadata.expansionBggIds,
    families: metadata.families,
    isExpansion: metadata.isExpansion,
    maxPlayers: metadata.maxPlayers,
    maxPlaytime: metadata.maxPlaytime,
    mechanics: metadata.mechanics,
    minPlayers: metadata.minPlayers,
    minPlaytime: metadata.minPlaytime,
    name: metadata.name,
    weight: metadata.weight,
    yearPublished: metadata.yearPublished,
  };
}
