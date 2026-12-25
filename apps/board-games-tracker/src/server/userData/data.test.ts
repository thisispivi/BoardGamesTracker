import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: { SEARXNG_URL: "http://search.test" } }));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));

import { collectionItems, games, user } from "@/server/db/schema";
import { getUserDataDocument } from "@/server/userData/data";
import { setupTestDatabase, testDb } from "@/test/database";

/** Catalog id of a game both accounts own. */
const sharedGameId = "00000000-0000-4000-8000-000000000001";
/** Catalog id of a game only the other account owns. */
const otherGameId = "00000000-0000-4000-8000-000000000002";

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.delete(games);
  await testDb.insert(user).values([
    { email: "owner@example.com", id: "owner", name: "Owner" },
    { email: "other@example.com", id: "other", name: "Other" },
  ]);
  await testDb.insert(games).values([
    { bggId: 1, id: sharedGameId, maxPlayers: 4, minPlayers: 1, name: "Azul" },
    { bggId: 2, id: otherGameId, maxPlayers: 4, minPlayers: 1, name: "Brass" },
  ]);
  await testDb.insert(collectionItems).values([
    { gameId: sharedGameId, notes: "Mine", userId: "owner" },
    { gameId: sharedGameId, notes: "Their secret", userId: "other" },
    { gameId: otherGameId, notes: "Also theirs", userId: "other" },
  ]);
});

describe("getUserDataDocument", () => {
  it("exports only the requesting account's profile and items", async () => {
    const document = await getUserDataDocument("owner");
    const serialized = JSON.stringify(document);

    expect(document.profile.email).toBe("owner@example.com");
    expect(document.items.map((item) => item.notes)).toEqual(["Mine"]);
    expect(serialized).not.toContain("other@example.com");
    expect(serialized).not.toContain("Their secret");
    expect(serialized).not.toContain("Brass");
  });

  it("refuses an account that does not exist", async () => {
    await expect(getUserDataDocument("ghost")).rejects.toThrow(
      "User profile not found.",
    );
  });
});
