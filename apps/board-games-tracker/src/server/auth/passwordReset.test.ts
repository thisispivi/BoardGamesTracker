import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({
  env: {
    BETTER_AUTH_SECRET: "test-only-signing-secret-with-more-than-32-characters",
  },
}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/server/auth", () => {
  return {
    auth: {
      $context: Promise.resolve({
        password: { hash: async (password: string) => `hashed:${password}` },
      }),
    },
  };
});

import {
  applyPasswordReset,
  createPasswordResetToken,
  verifyPasswordResetToken,
} from "@/server/auth/passwordReset";
import { account, session, user, verification } from "@/server/db/schema";
import { setupTestDatabase, testDb } from "@/test/database";

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.insert(user).values([
    { id: "owner", name: "Owner", email: "owner@example.com" },
    {
      id: "issuer",
      name: "Issuer",
      email: "issuer@example.com",
      role: "admin",
    },
  ]);
  await testDb.delete(verification);
  await testDb.insert(account).values({
    id: "credential",
    userId: "owner",
    accountId: "owner",
    providerId: "credential",
    password: "old-hash",
  });
  await testDb.insert(session).values({
    id: "session",
    token: "session-token",
    userId: "owner",
    expiresAt: new Date(Date.now() + 60_000),
  });
});

describe("password reset authorization", () => {
  it("consumes a valid token once and revokes existing sessions atomically", async () => {
    const token = await createPasswordResetToken("owner", "issuer", testDb);
    expect(await verifyPasswordResetToken(token)).toBe("owner");
    const results = await Promise.all([
      applyPasswordReset("owner", "first-password", token),
      applyPasswordReset("owner", "second-password", token),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await verifyPasswordResetToken(token)).toBeNull();
    expect(await testDb.select().from(session)).toEqual([]);
    const [credential] = await testDb.select().from(account);
    expect(credential?.password).toBe("hashed:first-password");
  });

  it("rejects a token whose account was banned after it was issued", async () => {
    const token = await createPasswordResetToken("owner", "issuer", testDb);
    await testDb.update(user).set({ banned: true }).where(eq(user.id, "owner"));
    expect(await applyPasswordReset("owner", "replacement", token)).toBe(false);
    expect(await testDb.select().from(session)).toHaveLength(1);
  });

  it.each([{ role: "user" }, { banned: true }])(
    "rejects a link whose issuer has since become %o",
    async (change) => {
      const token = await createPasswordResetToken("owner", "issuer", testDb);
      await testDb.update(user).set(change).where(eq(user.id, "issuer"));
      expect(await applyPasswordReset("owner", "replacement", token)).toBe(
        false,
      );
    },
  );

  it("withdraws the account's emailed links, and nobody else's", async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    await testDb.insert(verification).values([
      { id: "a", identifier: "reset-password:a", value: "owner", expiresAt },
      { id: "b", identifier: "reset-password:b", value: "issuer", expiresAt },
    ]);
    const token = await createPasswordResetToken("owner", "issuer", testDb);
    expect(await applyPasswordReset("owner", "replacement", token)).toBe(true);
    expect(
      await testDb.select({ id: verification.id }).from(verification),
    ).toEqual([{ id: "b" }]);
  });

  it("rejects forged signatures and credentials changed since issuance", async () => {
    const token = await createPasswordResetToken("owner", "issuer", testDb);
    expect(await verifyPasswordResetToken(`${token}x`)).toBeNull();
    await testDb.update(account).set({ password: "newer-hash" });
    expect(await applyPasswordReset("owner", "replacement", token)).toBe(false);
    expect(await testDb.select().from(session)).toHaveLength(1);
  });
});
