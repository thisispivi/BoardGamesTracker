import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createPasswordResetToken, requireAdmin, writeAuditEvent } = vi.hoisted(
  () => ({
    createPasswordResetToken: vi.fn<(...values: unknown[]) => Promise<string>>(
      async () => "signed",
    ),
    requireAdmin: vi.fn(),
    writeAuditEvent: vi.fn(),
  }),
);
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("@/server/session", () => ({ requireAdmin }));
vi.mock("@/server/audit", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  writeAuditEvent,
}));
vi.mock("@/server/auth/passwordReset", () => ({
  createPasswordResetToken,
}));
vi.mock("@/env", () => ({
  env: { NEXT_PUBLIC_APP_URL: "https://tracker.test" },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import {
  createPasswordResetLinkAction,
  deleteUserAction,
  toggleUserBanAction,
  updateUserRoleAction,
} from "@/server/actions/admin";
import { getAdminGamesPage } from "@/server/admin/games";
import { auditLogs, games, session, user } from "@/server/db/schema";
import { setupTestDatabase, testDb } from "@/test/database";

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.insert(user).values([
    { id: "actor", name: "Admin", email: "actor@example.com", role: "admin" },
    {
      id: "target",
      name: "Target",
      email: "target@example.com",
      role: "admin",
    },
  ]);
  requireAdmin.mockResolvedValue({ user: { id: "actor", role: "admin" } });
});

/**
 * Builds one administrator mutation against the other account.
 *
 * @returns Fields accepted by the role, ban, and deletion actions.
 */
function mutationForm(): FormData {
  const form = new FormData();
  form.set("userId", "target");
  form.set("role", "user");
  form.set("banned", "true");
  return form;
}

describe("administrator account safeguards", () => {
  it("rejects a stale administrator session after demotion", async () => {
    await testDb.update(user).set({ role: "user" }).where(eq(user.id, "actor"));
    await expect(updateUserRoleAction(mutationForm())).rejects.toThrow(
      "no longer authorized",
    );
    expect(
      await testDb
        .select({ role: user.role })
        .from(user)
        .where(eq(user.id, "target")),
    ).toEqual([{ role: "admin" }]);
  });
  it("issues a reset link for another account", async () => {
    await expect(createPasswordResetLinkAction(mutationForm())).resolves.toBe(
      "https://tracker.test/reset-password/signed",
    );
    const [target, issuer, connection] =
      createPasswordResetToken.mock.lastCall ?? [];
    expect([target, issuer]).toEqual(["target", "actor"]);
    expect(connection).toBeDefined();
    expect(connection).not.toBe(testDb);
  });

  it("refuses a reset link from a demoted administrator", async () => {
    await testDb.update(user).set({ role: "user" }).where(eq(user.id, "actor"));

    await expect(createPasswordResetLinkAction(mutationForm())).rejects.toThrow(
      "no longer authorized",
    );
  });

  it("refuses a reset link for the acting administrator", async () => {
    const form = new FormData();
    form.set("userId", "actor");

    await expect(createPasswordResetLinkAction(form)).rejects.toThrow(
      "their own account",
    );
  });

  it("cannot delete the acting administrator", async () => {
    const form = mutationForm();
    form.set("userId", "actor");
    await expect(deleteUserAction(form)).rejects.toThrow("own account");
    expect(await testDb.select().from(user)).toHaveLength(2);
  });
  it("demotes another administrator while retaining the authorized actor", async () => {
    await updateUserRoleAction(mutationForm());
    expect(
      await testDb
        .select({ id: user.id })
        .from(user)
        .where(eq(user.role, "admin")),
    ).toEqual([{ id: "actor" }]);
  });
  it("bans an account and revokes its sessions in the same operation", async () => {
    await testDb.insert(session).values({
      id: "session",
      token: "token",
      userId: "target",
      expiresAt: new Date(Date.now() + 60_000),
    });
    await toggleUserBanAction(mutationForm());
    expect(await testDb.select().from(session)).toEqual([]);
    expect(
      await testDb
        .select({ banned: user.banned })
        .from(user)
        .where(eq(user.id, "target")),
    ).toEqual([{ banned: true }]);
  });
  it("clears the deleted account's addresses from the audit log", async () => {
    await testDb.delete(auditLogs);
    await testDb.insert(auditLogs).values(
      ["actor", "target"].map((actorId) => ({
        action: `${actorId}.event`,
        actorId,
        ipAddress: "203.0.113.7",
        targetType: "test",
      })),
    );

    await deleteUserAction(mutationForm());

    expect(
      await testDb
        .select({ action: auditLogs.action, ipAddress: auditLogs.ipAddress })
        .from(auditLogs)
        .orderBy(auditLogs.action),
    ).toEqual([
      { action: "actor.event", ipAddress: "203.0.113.7" },
      { action: "target.event", ipAddress: null },
    ]);
  });
  it("removes another account without deleting the actor", async () => {
    await deleteUserAction(mutationForm());
    expect(await testDb.select({ id: user.id }).from(user)).toEqual([
      { id: "actor" },
    ]);
  });
  it.each([
    ["role change", updateUserRoleAction],
    ["ban", toggleUserBanAction],
    ["deletion", deleteUserAction],
  ])(
    "undoes a %s whose audit event cannot be stored",
    async (_name, change) => {
      writeAuditEvent.mockRejectedValueOnce(new Error("audit unavailable"));

      await expect(change(mutationForm())).rejects.toThrow("audit unavailable");

      expect(
        await testDb
          .select({ banned: user.banned, role: user.role })
          .from(user)
          .where(eq(user.id, "target")),
      ).toEqual([{ banned: false, role: "admin" }]);
    },
  );
  it("searches a long numeric title without overflowing PostgreSQL integers", async () => {
    expect((await getAdminGamesPage(1, "9".repeat(200))).games).toEqual([]);
  });
  it("matches percent and underscore in a game search literally", async () => {
    await testDb.delete(games);
    await testDb.insert(games).values([
      { bggId: 1, name: "100% Orange Juice" },
      { bggId: 2, name: "Brass" },
      { bggId: 3, name: "Dune_Imperium" },
    ]);

    const percent = await getAdminGamesPage(1, "%");
    const underscore = await getAdminGamesPage(1, "_");

    expect(percent.games.map((game) => game.name)).toEqual([
      "100% Orange Juice",
    ]);
    expect(underscore.games.map((game) => game.name)).toEqual([
      "Dune_Imperium",
    ]);
  });
});
