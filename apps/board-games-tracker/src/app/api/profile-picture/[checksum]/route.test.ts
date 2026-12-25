import { createHash } from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/server/session", () => ({ getSession }));

import { GET } from "@/app/api/profile-picture/[checksum]/route";
import { profilePictures, user } from "@/server/db/schema";
import { setupTestDatabase, testDb } from "@/test/database";

const data = Buffer.from([1, 2, 3]);
const checksum = createHash("sha256").update(data).digest("hex");

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.insert(user).values([
    { id: "owner", name: "Owner", email: "owner@example.com" },
    { id: "other", name: "Other", email: "other@example.com" },
  ]);
  await testDb.insert(profilePictures).values({
    checksum,
    data,
    mimeType: "image/png",
    size: data.byteLength,
    userId: "owner",
  });
});

/**
 * Asks for a picture as one account.
 *
 * @param userId - Signed-in account, or null for a visitor.
 * @param requested - Checksum in the address.
 * @returns The route's response.
 */
function read(userId: string | null, requested = checksum): Promise<Response> {
  getSession.mockResolvedValue(
    userId === null ? null : { user: { id: userId } },
  );
  return GET(new Request("https://tracker.test"), {
    params: Promise.resolve({ checksum: requested }),
  });
}

describe("profile picture download", () => {
  it("serves the owner their picture for their own browser only", async () => {
    const response = await read("owner");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect(response.headers.get("Cache-Control")).toContain("private");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(data);
  });

  it("hides it from visitors and other accounts", async () => {
    expect((await read(null)).status).toBe(401);
    expect((await read("other")).status).toBe(404);
  });

  it("rejects a malformed checksum", async () => {
    expect((await read("owner", "../secret")).status).toBe(404);
  });
});
