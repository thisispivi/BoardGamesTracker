import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));

import { user } from "@/server/db/schema";
import { isUserCurrentlyBanned } from "@/server/security/accountAccess";
import { setupTestDatabase, testDb } from "@/test/database";

/**
 * Stores the fixture account with the given ban state.
 *
 * @param ban - Ban columns written for the account.
 * @param ban.banExpires - When the ban lifts, or null for no expiry.
 * @param ban.banned - Whether the account is banned.
 * @returns Nothing.
 */
async function storeAccount(ban: {
  banExpires: Date | null;
  banned: boolean;
}): Promise<void> {
  await testDb.insert(user).values({
    id: "member",
    name: "Member",
    email: "member@example.com",
    ...ban,
  });
}

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
});

describe("isUserCurrentlyBanned", () => {
  it("treats a missing account as barred", async () => {
    expect(await isUserCurrentlyBanned("missing")).toBe(true);
  });

  it("lets an account without a ban through", async () => {
    await storeAccount({ banExpires: null, banned: false });

    expect(await isUserCurrentlyBanned("member")).toBe(false);
  });

  it("bars an account whose ban has no expiry", async () => {
    await storeAccount({ banExpires: null, banned: true });

    expect(await isUserCurrentlyBanned("member")).toBe(true);
  });

  it("bars an account whose ban has not expired yet", async () => {
    await storeAccount({
      banExpires: new Date(Date.now() + 60_000),
      banned: true,
    });

    expect(await isUserCurrentlyBanned("member")).toBe(true);
  });

  it("lets an account through once its ban has expired", async () => {
    await storeAccount({
      banExpires: new Date(Date.now() - 60_000),
      banned: true,
    });

    expect(await isUserCurrentlyBanned("member")).toBe(false);
  });
});
