import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: { SEARXNG_URL: "http://search.test" } }));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/server/bgg/scrape", () => ({ scrapeBggMetadata: vi.fn() }));

import type { BggMetadata, UserDataDocument } from "@/core";
import { scrapeBggMetadata } from "@/server/bgg/scrape";
import { ensureCatalogGames } from "@/server/catalog/ensureGames";
import { gameImages, games, user } from "@/server/db/schema";
import { importUserDataDocument } from "@/server/userData/data";
import { setupTestDatabase, testDb } from "@/test/database";

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x01]);
const coverUrl = "https://cf.geekdo-images.com/example/pic1.jpg";

/**
 * Builds the metadata BoardGameGeek would return for one game.
 *
 * @param bggId - Identifier of the game.
 * @returns Complete metadata with a cover.
 */
function metadata(bggId: number): BggMetadata {
  return {
    bggId,
    bggRating: 7,
    categories: [],
    description: "",
    expandsBggIds: [],
    expansionBggIds: [],
    families: [],
    imageUrl: coverUrl,
    isExpansion: false,
    maxPlayers: 4,
    maxPlaytime: 60,
    mechanics: [],
    minPlayers: 2,
    minPlaytime: 30,
    name: `Game ${bggId}`,
    weight: 2,
    yearPublished: 2000,
  };
}

const download = vi.fn(
  async () => new Response(jpeg, { headers: { "content-type": "image/jpeg" } }),
);

setupTestDatabase();
beforeEach(async () => {
  vi.useRealTimers();
  await testDb.delete(user);
  await testDb.delete(games);
  await testDb.delete(gameImages);
  download.mockClear();
  vi.stubGlobal("fetch", download);
  vi.mocked(scrapeBggMetadata).mockReset();
  vi.mocked(scrapeBggMetadata).mockImplementation(
    async (ids) => new Map(ids.map((id) => [id, metadata(id)])),
  );
});

describe("ensureCatalogGames", () => {
  it("creates only the missing games and stores their covers", async () => {
    await testDb.insert(games).values({ bggId: 1, name: "Corrected" });

    expect(await ensureCatalogGames([1, 2])).toBe(1);

    expect(scrapeBggMetadata).toHaveBeenCalledWith([2], expect.any(Number));
    const stored = await testDb.select().from(games).orderBy(games.bggId);
    expect(stored.map(({ name }) => name)).toEqual(["Corrected", "Game 2"]);
    expect(stored[1]?.imageChecksum).toMatch(/^[a-f0-9]{64}$/);
  });

  it("keeps the games but starts no download once the shared time is spent", async () => {
    vi.mocked(scrapeBggMetadata).mockImplementation(async (ids) => {
      vi.useFakeTimers({
        now: Date.now() + 61_000,
        toFake: ["Date"],
      });
      return new Map(ids.map((id) => [id, metadata(id)]));
    });

    expect(await ensureCatalogGames([2])).toBe(0);

    expect(download).not.toHaveBeenCalled();
    const [stored] = await testDb.select().from(games);
    expect(stored).toMatchObject({ imageChecksum: null, imageUrl: coverUrl });
  });

  it("stores covers when an account backup is restored", async () => {
    await testDb
      .insert(user)
      .values({ email: "owner@example.com", id: "owner", name: "Owner" });
    const { imageUrl, ...game } = metadata(2);
    const document: UserDataDocument = {
      exportedAt: new Date().toISOString(),
      formatVersion: 1,
      items: [
        {
          ...game,
          favorite: false,
          gifted: false,
          hasPlayed: true,
          imageUrl,
          location: "collection",
          moneySpent: 10,
          notes: "",
          personalRating: null,
        },
      ],
      profile: { currency: "EUR", email: "owner@example.com", name: "Owner" },
    };

    expect(await importUserDataDocument("owner", document)).toEqual({
      imported: 1,
      skipped: 0,
      submitted: 1,
    });

    const [stored] = await testDb.select().from(games);
    expect(stored?.imageChecksum).not.toBeNull();
  });
});
