import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/server/audit", () => ({ writeAuditEvent: vi.fn() }));
vi.mock("@/env", () => ({ env: { NODE_ENV: "test" } }));

import {
  collectionItems,
  gameImages,
  games,
  profilePictures,
  user,
} from "@/server/db/schema";
import {
  chooseCoverPicture,
  removeProfilePicture,
  saveProfilePicture,
} from "@/server/profile/picture";
import { setupTestDatabase, testDb } from "@/test/database";

const png = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0,
]);
const coverChecksum = "a".repeat(64);
const gameId = "00000000-0000-4000-8000-000000000021";
const ownItem = "00000000-0000-4000-8000-000000000022";
const otherItem = "00000000-0000-4000-8000-000000000023";

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.delete(games);
  await testDb.delete(gameImages);
  await testDb.insert(user).values([
    { id: "owner", name: "Owner", email: "owner@example.com" },
    { id: "other", name: "Other", email: "other@example.com" },
  ]);
  await testDb.insert(gameImages).values({
    checksum: coverChecksum,
    data: png,
    mimeType: "image/png",
    size: png.byteLength,
    sourceUrl: "https://cf.geekdo-images.com/cover.png",
  });
  await testDb.insert(games).values({
    id: gameId,
    bggId: 21,
    imageChecksum: coverChecksum,
    maxPlayers: 4,
    minPlayers: 2,
    name: "Azul",
  });
  await testDb.insert(collectionItems).values([
    { gameId, id: ownItem, userId: "owner" },
    { gameId, id: otherItem, userId: "other" },
  ]);
});

/**
 * Reads the picture address stored on an account.
 *
 * @param userId - Account to read.
 * @returns The stored address, or null for the initials.
 */
async function storedImage(userId: string): Promise<string | null> {
  const [row] = await testDb
    .select({ image: user.image })
    .from(user)
    .where(eq(user.id, userId));
  return row?.image ?? null;
}

describe("profile pictures", () => {
  it("stores an upload on its own account and replaces the earlier one", async () => {
    expect(await saveProfilePicture("owner", png)).toBe(true);
    expect(
      await saveProfilePicture("owner", Buffer.concat([png, Buffer.from([1])])),
    ).toBe(true);

    const stored = await testDb.select().from(profilePictures);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ mimeType: "image/png", userId: "owner" });
    expect(await storedImage("owner")).toBe(
      `/api/profile-picture/${stored[0]?.checksum}`,
    );
    expect(await storedImage("other")).toBeNull();
  });

  it("refuses bytes that are not a supported image", async () => {
    expect(
      await saveProfilePicture("owner", Buffer.from("<svg onload='x'></svg>")),
    ).toBe(false);
    expect(await testDb.select().from(profilePictures)).toHaveLength(0);
    expect(await storedImage("owner")).toBeNull();
  });

  it("uses the cover of an owned game and deletes the upload", async () => {
    await saveProfilePicture("owner", png);
    expect(await chooseCoverPicture("owner", ownItem)).toBe(true);
    expect(await storedImage("owner")).toBe(
      `/api/game-images/${coverChecksum}`,
    );
    expect(await testDb.select().from(profilePictures)).toHaveLength(0);
  });

  it("refuses an entry that belongs to another account", async () => {
    expect(await chooseCoverPicture("owner", otherItem)).toBe(false);
    expect(await storedImage("owner")).toBeNull();
  });

  it("goes back to the initials without touching other accounts", async () => {
    await saveProfilePicture("owner", png);
    await saveProfilePicture("other", png);
    await removeProfilePicture("owner");
    expect(await storedImage("owner")).toBeNull();
    expect(await testDb.select().from(profilePictures)).toMatchObject([
      { userId: "other" },
    ]);
  });
});
