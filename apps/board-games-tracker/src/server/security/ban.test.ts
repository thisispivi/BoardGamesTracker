import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));

import { user } from "@/server/db/schema";
import {
  isCurrentlyBanned,
  isUserCurrentlyBanned,
} from "@/server/security/ban";
import { setupTestDatabase, testDb } from "@/test/database";

const hour = 60 * 60 * 1000;

describe("isCurrentlyBanned", () => {
  it("treats an account without a ban as allowed", () => {
    expect(isCurrentlyBanned({})).toBe(false);
    expect(isCurrentlyBanned({ banned: false })).toBe(false);
    expect(isCurrentlyBanned({ banned: null })).toBe(false);
  });

  it("blocks a ban with no expiry", () => {
    expect(isCurrentlyBanned({ banned: true })).toBe(true);
    expect(isCurrentlyBanned({ banned: true, banExpires: null })).toBe(true);
  });

  it("blocks a ban that has not expired yet", () => {
    expect(
      isCurrentlyBanned({
        banned: true,
        banExpires: new Date(Date.now() + hour),
      }),
    ).toBe(true);
  });

  it("releases a ban whose expiry has already passed", () => {
    expect(
      isCurrentlyBanned({
        banned: true,
        banExpires: new Date(Date.now() - hour),
      }),
    ).toBe(false);
  });

  it("accepts a serialized expiry timestamp", () => {
    expect(
      isCurrentlyBanned({
        banned: true,
        banExpires: new Date(Date.now() + hour).toISOString(),
      }),
    ).toBe(true);
  });

  it("keeps a ban with an unreadable expiry rather than opening access", () => {
    expect(isCurrentlyBanned({ banned: true, banExpires: "nonsense" })).toBe(
      true,
    );
  });

  it("treats a missing or non-object user as not banned", () => {
    expect(isCurrentlyBanned(null)).toBe(false);
    expect(isCurrentlyBanned(undefined)).toBe(false);
  });

  it("fails closed when a present account has malformed ban fields", () => {
    expect(isCurrentlyBanned({ banned: true, banExpires: 123 })).toBe(true);
    expect(isCurrentlyBanned({ banned: "true" })).toBe(true);
    expect(
      isCurrentlyBanned({ banned: true, banExpires: new Date("invalid") }),
    ).toBe(true);
  });
});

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
