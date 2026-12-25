import "server-only";

import { inArray } from "drizzle-orm";

import type { BggMetadata } from "@/core";
import { scrapeBggMetadata } from "@/server/bgg/scrape";
import { bggGameColumns } from "@/server/catalog/bggGameColumns";
import { db } from "@/server/db";
import { gameImages, games } from "@/server/db/schema";
import { discoverBoardGameImages } from "@/server/discovery/searxng";
import { downloadBggImages } from "@/server/images/bggImage";

/**
 * Time an import may spend on BoardGameGeek before it stops asking, in milliseconds.
 *
 * Imports run inside one request, so metadata, artwork search, and downloads
 * share this allowance to finish before a reverse proxy times the request out.
 */
const importBudgetMs = 60_000;

/**
 * Creates the catalog games an import refers to and the catalog lacks.
 *
 * The catalog is shared by every account, so a game is created only from
 * BoardGameGeek's own metadata. A game BoardGameGeek does not answer for in
 * time stays absent, and one whose cover is not reached keeps its remote
 * address. Existing games are never changed.
 *
 * @param bggIds - BoardGameGeek identifiers named by the import.
 * @returns How many covers were stored.
 */
export async function ensureCatalogGames(bggIds: number[]): Promise<number> {
  if (bggIds.length === 0) return 0;
  const known = new Set(
    (
      await db
        .select({ bggId: games.bggId })
        .from(games)
        .where(inArray(games.bggId, bggIds))
    ).map((game) => game.bggId),
  );
  const missing = bggIds.filter((bggId) => !known.has(bggId));
  if (missing.length === 0) return 0;

  const stopAt = Date.now() + importBudgetMs;
  const found = [
    ...(
      await scrapeBggMetadata(missing, stopAt).catch(
        () => new Map<number, BggMetadata>(),
      )
    ).values(),
  ];
  if (found.length === 0) return 0;

  const artwork = await discoverBoardGameImages(
    found.filter((metadata) => !metadata.imageUrl),
    stopAt,
  ).catch(() => new Map<number, string>());
  for (const metadata of found) {
    if (metadata.imageUrl) artwork.set(metadata.bggId, metadata.imageUrl);
  }
  const covers = await downloadBggImages(
    artwork,
    async (_bggId, image) => {
      await db
        .insert(gameImages)
        .values(image)
        .onConflictDoNothing({ target: gameImages.checksum });
    },
    stopAt,
  );
  await db
    .insert(games)
    .values(
      found.map((metadata) => ({
        ...bggGameColumns(metadata),
        bggId: metadata.bggId,
        imageChecksum: covers.get(metadata.bggId) ?? null,
        imageUrl: artwork.get(metadata.bggId) ?? null,
        thumbnailUrl: artwork.get(metadata.bggId) ?? null,
      })),
    )
    .onConflictDoNothing({ target: games.bggId });
  return covers.size;
}
