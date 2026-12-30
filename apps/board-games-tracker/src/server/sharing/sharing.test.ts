import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/env", () => ({
  env: { BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters" },
}));

import { collectionItems, games, user } from "@/server/db/schema";
import { getSharedLibrary } from "@/server/sharing/sharing";
import { setupTestDatabase, testDb } from "@/test/database";

/** A well-formed token the owner publishes. */
const shareToken = "0123456789abcdef0123456789abcdef";
/** Catalog id of the game the owner has. */
const ownedGameId = "00000000-0000-4000-8000-000000000001";
/** Catalog id of the game on the owner's wishlist. */
const wantedGameId = "00000000-0000-4000-8000-000000000002";

/**
 * Stores the owner, one private-noted owned game, and one wishlist game.
 *
 * @param sharing - Sharing switches and ban state for the owner's row.
 * @returns Once both rows are stored.
 */
async function owner(
  sharing: Partial<typeof user.$inferInsert>,
): Promise<void> {
  await testDb.insert(user).values({
    email: "owner@example.com",
    id: "owner",
    name: "Owner",
    shareToken,
    ...sharing,
  });
  await testDb.insert(collectionItems).values([
    {
      gameId: ownedGameId,
      gifted: true,
      hasPlayed: true,
      moneySpent: 42.5,
      notes: "Sleeved, box is dented",
      personalRating: 9.5,
      userId: "owner",
    },
    { gameId: wantedGameId, owned: false, userId: "owner", wishlist: true },
  ]);
}

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.delete(games);
  await testDb.insert(games).values([
    { bggId: 1, id: ownedGameId, maxPlayers: 4, minPlayers: 1, name: "Azul" },
    { bggId: 2, id: wantedGameId, maxPlayers: 4, minPlayers: 1, name: "Brass" },
  ]);
});

describe("getSharedLibrary", () => {
  it("serializes no private value, with prices shared or not", async () => {
    for (const sharePrices of [false, true]) {
      await testDb.delete(user);
      await owner({ shareCollection: true, sharePrices, shareWishlist: true });

      const serialized = JSON.stringify(await getSharedLibrary(shareToken));

      expect(serialized).toContain("Azul");
      expect(serialized).not.toContain("Sleeved");
      expect(serialized).not.toContain("9.5");
      expect(serialized.includes("42.5")).toBe(sharePrices);
    }
  });

  it("returns only the lists the owner switched on", async () => {
    await owner({ shareCollection: false, shareWishlist: true });

    const shared = await getSharedLibrary(shareToken);

    expect(shared?.collection).toBeNull();
    expect(shared?.wishlist?.map((game) => game.name)).toEqual(["Brass"]);
  });

  it("returns nothing when sharing is off or the token matches no one", async () => {
    await owner({ shareCollection: false, shareWishlist: false });

    expect(await getSharedLibrary(shareToken)).toBeNull();
    expect(await getSharedLibrary("f".repeat(32))).toBeNull();
    expect(await getSharedLibrary("not-a-token")).toBeNull();
  });

  it("hides a banned owner's library until the ban expires", async () => {
    await owner({ banned: true, shareCollection: true });
    expect(await getSharedLibrary(shareToken)).toBeNull();

    await testDb.delete(user);
    await owner({
      banExpires: new Date(Date.now() - 60_000),
      banned: true,
      shareCollection: true,
    });
    expect(await getSharedLibrary(shareToken)).not.toBeNull();
  });
});
