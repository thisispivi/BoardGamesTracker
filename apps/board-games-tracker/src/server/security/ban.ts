import "server-only";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/server/db";
import { user } from "@/server/db/schema";

const banStateSchema = z.object({
  banExpires: z.union([z.date(), z.string()]).nullish(),
  banned: z.boolean().nullish(),
});

/**
 * Reports whether an account is currently barred from using the application.
 *
 * Accepts an unknown shape because Better Auth hands back a loosely typed user
 * whose ban columns come from the admin plugin. A ban with a past expiry counts
 * as lifted, matching how that plugin releases expired bans on session creation;
 * an unparseable expiry counts as still banned so a bad value cannot open access.
 *
 * @param user - The account to inspect.
 * @returns Whether the account is banned right now.
 */
export function isCurrentlyBanned(user: unknown): boolean {
  const parsed = banStateSchema.safeParse(user);
  if (!parsed.success) {
    return user !== null && user !== undefined;
  }
  if (!parsed.data.banned) {
    return false;
  }

  const { banExpires } = parsed.data;
  if (!banExpires) {
    return true;
  }

  const expiresAt =
    banExpires instanceof Date ? banExpires : new Date(banExpires);
  return Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() > Date.now();
}

/**
 * Reports whether the stored account is currently barred from the application.
 *
 * @param userId - The account identifier to check authoritatively.
 * @returns Whether the account is absent or has an active ban.
 */
export async function isUserCurrentlyBanned(userId: string): Promise<boolean> {
  const [storedUser] = await db
    .select({
      banExpires: user.banExpires,
      banned: user.banned,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  return !storedUser || isCurrentlyBanned(storedUser);
}
