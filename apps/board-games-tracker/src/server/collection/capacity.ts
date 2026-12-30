import "server-only";

import { count, eq } from "drizzle-orm";

import { maxPortableItems } from "@/core";
import type { db } from "@/server/db";
import { collectionItems, user } from "@/server/db/schema";

/** Raised when a change would leave an account with more games than an export holds. */
export class LibraryFullError extends Error {
  constructor() {
    super("The library is full.");
    this.name = "LibraryFullError";
  }
}

/**
 * Refuses a change that leaves the account with too many games.
 *
 * Call it after inserting, inside the same transaction, so the refusal undoes
 * the insert. The account row stays locked until commit, so two changes at once
 * cannot both take the last place. The lock mode matters: a stricter one would
 * deadlock with the one each insert already holds through its foreign key.
 *
 * @param transaction - Transaction that inserted the games.
 * @param userId - Account that received them.
 */
export async function requireLibraryRoom(
  transaction: Pick<typeof db, "select">,
  userId: string,
): Promise<void> {
  await transaction
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, userId))
    .for("no key update");
  const [held] = await transaction
    .select({ items: count() })
    .from(collectionItems)
    .where(eq(collectionItems.userId, userId));
  if ((held?.items ?? 0) > maxPortableItems) throw new LibraryFullError();
}
