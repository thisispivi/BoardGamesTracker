import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("@/env", () => ({ env: { AUDIT_RETENTION_DAYS: 180 } }));

import {
  auditLogs,
  collectionItems,
  gameImages,
  games,
  session,
  user,
} from "@/server/db/schema";
import { deleteExpiredRecords } from "@/server/retention";
import { setupTestDatabase, testDb } from "@/test/database";

const dayMs = 24 * 60 * 60 * 1_000;

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(auditLogs);
  await testDb.delete(user);
  await testDb.delete(games);
  await testDb.delete(gameImages);
});

describe("deleteExpiredRecords", () => {
  it("deletes only events older than the retention period", async () => {
    await testDb.insert(auditLogs).values(
      [181, 179, 0].map((days) => ({
        action: `event.${days}`,
        createdAt: new Date(Date.now() - days * dayMs),
        targetType: "test",
      })),
    );

    await deleteExpiredRecords();

    const kept = await testDb
      .select({ action: auditLogs.action })
      .from(auditLogs);
    expect(kept.map((event) => event.action).toSorted()).toEqual([
      "event.0",
      "event.179",
    ]);
  });

  it("deletes expired sessions and keeps active ones", async () => {
    await testDb
      .insert(user)
      .values({ id: "owner", name: "Owner", email: "owner@example.com" });
    await testDb.insert(session).values(
      [-1, 1].map((days) => ({
        expiresAt: new Date(Date.now() + days * dayMs),
        id: `session.${days}`,
        token: `token.${days}`,
        userId: "owner",
      })),
    );

    await deleteExpiredRecords();

    expect(await testDb.select({ id: session.id }).from(session)).toEqual([
      { id: "session.1" },
    ]);
  });

  it("ends a session after 90 days, however often it was renewed", async () => {
    await testDb
      .insert(user)
      .values({ id: "owner", name: "Owner", email: "owner@example.com" });
    await testDb.insert(session).values(
      [91, 89].map((days) => ({
        createdAt: new Date(Date.now() - days * dayMs),
        expiresAt: new Date(Date.now() + dayMs),
        id: `session.${days}`,
        token: `token.${days}`,
        userId: "owner",
      })),
    );

    await deleteExpiredRecords();

    expect(await testDb.select({ id: session.id }).from(session)).toEqual([
      { id: "session.89" },
    ]);
  });

  it("removes old games nobody has, and keeps the others", async () => {
    await testDb
      .insert(user)
      .values({ id: "owner", name: "Owner", email: "owner@example.com" });
    const old = new Date(Date.now() - 31 * dayMs);
    const saved = await testDb
      .insert(games)
      .values([
        { bggId: 1, name: "Owned", updatedAt: old },
        { bggId: 2, name: "Unused", updatedAt: old },
        { bggId: 3, name: "New" },
      ])
      .returning({ id: games.id });
    await testDb
      .insert(collectionItems)
      .values({ gameId: saved[0]?.id ?? "", userId: "owner" });

    await deleteExpiredRecords();

    const kept = await testDb.select({ name: games.name }).from(games);
    expect(kept.map((game) => game.name).toSorted()).toEqual(["New", "Owned"]);
  });

  it("keeps an unused cover while an account shows it as its picture", async () => {
    const [shown, unused] = ["a".repeat(64), "b".repeat(64)];
    await testDb.insert(user).values({
      email: "owner@example.com",
      id: "owner",
      image: `/api/game-images/${shown}`,
      name: "Owner",
    });
    await testDb.insert(gameImages).values(
      [shown, unused].map((checksum) => ({
        checksum,
        createdAt: new Date(Date.now() - 31 * dayMs),
        data: Buffer.from("cover"),
        mimeType: "image/png",
        size: 5,
        sourceUrl: `https://cf.geekdo-images.com/${checksum}.png`,
      })),
    );

    await deleteExpiredRecords();

    expect(
      await testDb.select({ checksum: gameImages.checksum }).from(gameImages),
    ).toEqual([{ checksum: shown }]);
  });
});
