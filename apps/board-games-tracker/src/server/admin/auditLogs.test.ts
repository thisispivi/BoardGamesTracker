import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));

import { getAuditLogPage } from "@/server/admin/auditLogs";
import { auditLogs, user } from "@/server/db/schema";
import { setupTestDatabase, testDb } from "@/test/database";

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(auditLogs);
  await testDb.delete(user);
  await testDb
    .insert(user)
    .values({ id: "actor", name: "Admin", email: "admin@example.com" });
  await testDb.insert(auditLogs).values(
    Array.from({ length: 41 }, (_, index) => ({
      action: `event.${index}`,
      actorId: index === 40 ? "actor" : null,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, index)),
      targetType: "test",
    })),
  );
});

describe("getAuditLogPage", () => {
  it("starts with the newest events and names their actor", async () => {
    const page = await getAuditLogPage(1);

    expect(page).toMatchObject({ page: 1, pages: 3 });
    expect(page.events).toHaveLength(20);
    expect(page.events[0]).toMatchObject({
      action: "event.40",
      actorName: "Admin",
      createdAt: "2026-01-01T00:40:00.000Z",
    });
    expect(page.events[1]?.actorName).toBeNull();
  });

  it.each([
    [3, 3, ["event.0"]],
    [99, 3, ["event.0"]],
  ])("answers page %i with page %i", async (requested, served, actions) => {
    const page = await getAuditLogPage(requested);

    expect(page.page).toBe(served);
    expect(page.events.map((event) => event.action)).toEqual(actions);
  });

  it("answers a page below the first with the first", async () => {
    expect((await getAuditLogPage(-1)).page).toBe(1);
  });

  it("answers one empty page when nothing was recorded", async () => {
    await testDb.delete(auditLogs);

    expect(await getAuditLogPage(1)).toEqual({ events: [], page: 1, pages: 1 });
  });
});
