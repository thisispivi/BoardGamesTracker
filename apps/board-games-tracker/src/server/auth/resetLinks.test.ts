import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: {} }));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));

import {
  isSupersededEmailChange,
  replaceShareLink,
  revokeEmailedLinks,
} from "@/server/auth/resetLinks";
import { account, user, verification } from "@/server/db/schema";
import { setupTestDatabase, testDb } from "@/test/database";

const shareToken = "a".repeat(32);

function emailChangeToken(issuedAt: number): string {
  const payload = { iat: issuedAt, updateTo: "new@example.com", userId: "one" };
  return `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.x`;
}

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.delete(verification);
  await testDb.insert(user).values([
    { id: "one", name: "One", email: "one@example.com", shareToken },
    { id: "two", name: "Two", email: "two@example.com" },
  ]);
});

describe("access left open before a recovery", () => {
  it("withdraws reset and deletion links of that account only", async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    await testDb.insert(verification).values([
      { id: "1", identifier: "reset-password:a", value: "one", expiresAt },
      { id: "2", identifier: "delete-account-b", value: "one", expiresAt },
      { id: "3", identifier: "delete-account-c", value: "two", expiresAt },
    ]);

    await revokeEmailedLinks("one");

    expect(
      await testDb.select({ id: verification.id }).from(verification),
    ).toEqual([{ id: "3" }]);
  });

  it("replaces an active share link and does not start sharing", async () => {
    await replaceShareLink("one");
    await replaceShareLink("two");

    const [one] = await testDb.select().from(user).where(eq(user.id, "one"));
    const [two] = await testDb.select().from(user).where(eq(user.id, "two"));
    expect(one?.shareToken).toMatch(/^[a-f0-9]{32}$/);
    expect(one?.shareToken).not.toBe(shareToken);
    expect(two?.shareToken).toBeNull();
  });

  it("refuses an email change requested before the last password change", async () => {
    const now = Math.floor(Date.now() / 1_000);
    await testDb.insert(account).values({
      accountId: "one",
      id: "credential",
      providerId: "credential",
      updatedAt: new Date(now * 1_000),
      userId: "one",
    });

    expect(await isSupersededEmailChange(emailChangeToken(now - 60))).toBe(
      true,
    );
    expect(await isSupersededEmailChange(emailChangeToken(now + 60))).toBe(
      false,
    );
    expect(await isSupersededEmailChange("not a token")).toBe(false);
  });
});
