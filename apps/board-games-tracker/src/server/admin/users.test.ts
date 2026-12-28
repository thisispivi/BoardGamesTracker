import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));

import { getAdminUsersPage } from "@/server/admin/users";
import { user } from "@/server/db/schema";
import { setupTestDatabase, testDb } from "@/test/database";

setupTestDatabase();
beforeEach(async () => {
  await testDb.delete(user);
  await testDb.insert(user).values(
    Array.from({ length: 45 }, (_, index) => ({
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, index)),
      email: `account${index}@example.com`,
      id: `account-${index}`,
      name: index === 0 ? "First_Admin" : `Account ${index}`,
    })),
  );
});

describe("getAdminUsersPage", () => {
  it("reaches the oldest account on the last page and clamps beyond it", async () => {
    const page = await getAdminUsersPage(99, "");

    expect(page).toMatchObject({ page: 3, pages: 3 });
    expect(page.users).toHaveLength(5);
    expect(page.users.at(-1)?.name).toBe("First_Admin");
  });

  it.each(["first_admin", "ACCOUNT0@"])(
    "finds an account by name or email: %s",
    async (search) => {
      const page = await getAdminUsersPage(1, search);

      expect(page.users.map((record) => record.id)).toEqual(["account-0"]);
    },
  );
});
