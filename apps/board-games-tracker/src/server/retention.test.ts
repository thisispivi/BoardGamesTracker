import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("@/env", () => ({ env: { AUDIT_RETENTION_DAYS: 180 } }));

import { auditLogs, session, user } from "@/server/db/schema";
import { deleteExpiredRecords } from "@/server/retention";
import { setupTestDatabase, testDb } from "@/test/database";

const dayMs = 24 * 60 * 60 * 1_000;

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(auditLogs);
  await testDb.delete(user);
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
});
