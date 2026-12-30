import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/env", () => ({
  env: { BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters" },
}));

import type { BggMetadata } from "@/core";
import { applyBggMetadata, getAdminGamesPage } from "@/server/admin/games";
import { collectionItems, gameImages, games, user } from "@/server/db/schema";
import { setupTestDatabase, testDb } from "@/test/database";

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(collectionItems);
  await testDb.delete(games);
  await testDb.delete(user);
});

describe("getAdminGamesPage", () => {
  it("matches a number against the BGG id as well as the name", async () => {
    await testDb.insert(games).values([
      { bggId: 174_430, name: "Gloomhaven" },
      { bggId: 1, name: "Die Macher" },
    ]);

    const page = await getAdminGamesPage(1, "174430");

    expect(page.games.map((game) => game.name)).toEqual(["Gloomhaven"]);
  });

  it("clamps an out-of-range page to the last one", async () => {
    await testDb.insert(games).values(
      Array.from({ length: 21 }, (_, index) => ({
        bggId: index + 1,
        name: `Game ${String(index + 1).padStart(2, "0")}`,
      })),
    );

    const page = await getAdminGamesPage(99, "");

    expect(page).toMatchObject({ page: 2, pages: 2 });
    expect(page.games.map((game) => game.name)).toEqual(["Game 21"]);
  });

  it("shows the stored cover before the original address", async () => {
    const checksum = "a".repeat(64);
    const imageUrl = "https://cf.geekdo-images.com/cover.jpg";
    await testDb.insert(gameImages).values({
      checksum,
      data: Buffer.from("cover"),
      mimeType: "image/jpeg",
      size: 5,
      sourceUrl: imageUrl,
    });
    await testDb.insert(games).values([
      { bggId: 1, imageChecksum: checksum, imageUrl, name: "Stored" },
      { bggId: 2, imageUrl, name: "Original" },
    ]);

    const page = await getAdminGamesPage(1, "");

    expect(page.games.map((game) => game.imageUrl)).toEqual([
      imageUrl,
      expect.stringMatching(
        new RegExp(`^/api/game-images/${checksum}\\.[\\w-]{43}$`),
      ),
    ]);
  });

  it("counts every account that lists the game", async () => {
    await testDb.insert(user).values([
      { id: "first", name: "First", email: "first@example.com" },
      { id: "second", name: "Second", email: "second@example.com" },
    ]);
    const [game] = await testDb
      .insert(games)
      .values({ bggId: 13, name: "Catan" })
      .returning({ id: games.id });
    if (!game) throw new Error("Game was not stored.");
    await testDb.insert(collectionItems).values([
      { gameId: game.id, userId: "first" },
      { gameId: game.id, owned: false, userId: "second", wishlist: true },
    ]);

    const page = await getAdminGamesPage(1, "Catan");

    expect(page.games[0]?.owners).toBe(2);
  });
});

describe("applyBggMetadata", () => {
  const metadata: BggMetadata = {
    bggId: 13,
    bggRating: 7.1,
    categories: [],
    description: "",
    expandsBggIds: [],
    expansionBggIds: [],
    families: [],
    imageUrl: "https://cf.geekdo-images.com/new/pic1.jpg",
    isExpansion: false,
    maxPlayers: 4,
    maxPlaytime: 120,
    mechanics: [],
    minPlayers: 3,
    minPlaytime: 60,
    name: "Catan",
    weight: 2.3,
    yearPublished: 1995,
  };

  it.each([
    { before: null, after: metadata.imageUrl },
    {
      before: "https://cf.geekdo-images.com/kept/pic2.jpg",
      after: "https://cf.geekdo-images.com/kept/pic2.jpg",
    },
  ])("turns the cover $before into $after", async ({ before, after }) => {
    const [game] = await testDb
      .insert(games)
      .values({
        bggId: 13,
        expansionBggIds: [926],
        imageUrl: before,
        name: "Placeholder",
        thumbnailUrl: before,
      })
      .returning({ id: games.id });
    if (!game) throw new Error("Game was not stored.");

    expect(await applyBggMetadata(game.id, metadata)).toBe(true);

    const [stored] = await testDb.select().from(games);
    expect(stored).toMatchObject({
      expansionBggIds: [926],
      imageUrl: after,
      maxPlayers: 4,
      name: "Catan",
      thumbnailUrl: after,
    });
  });
});
