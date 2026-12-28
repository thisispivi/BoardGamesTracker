import "server-only";

import { count, desc, ilike, or } from "drizzle-orm";

import type { AdminUsersPage } from "@/core";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { escapeLikePattern } from "@/server/security/likePattern";

const adminUsersPageSize = 20;

/**
 * Lists accounts one bounded page at a time, newest first.
 *
 * @param requestedPage - Untrusted one-based page number requested by the client.
 * @param search - Free text matched literally against the name or email address.
 * @returns A bounded page of accounts matching the optional search term.
 */
export async function getAdminUsersPage(
  requestedPage: number,
  search: string,
): Promise<AdminUsersPage> {
  const pattern = `%${escapeLikePattern(search.trim())}%`;
  const filter = search.trim()
    ? or(ilike(user.name, pattern), ilike(user.email, pattern))
    : undefined;
  const [total] = await db.select({ value: count() }).from(user).where(filter);
  const pages = Math.max(
    1,
    Math.ceil((total?.value ?? 0) / adminUsersPageSize),
  );
  const page = Math.min(Math.max(1, Math.trunc(requestedPage)), pages);
  const users = await db
    .select({
      banned: user.banned,
      createdAt: user.createdAt,
      email: user.email,
      id: user.id,
      name: user.name,
      role: user.role,
    })
    .from(user)
    .where(filter)
    .orderBy(desc(user.createdAt), desc(user.id))
    .limit(adminUsersPageSize)
    .offset((page - 1) * adminUsersPageSize);
  return { page, pages, users };
}
