import "server-only";

import { and, eq, like } from "drizzle-orm";

import { db } from "@/server/db";
import { verification } from "@/server/db/schema";

/**
 * Withdraws every emailed password-reset link still open for one account.
 *
 * Better Auth ties a link to the account alone, so without this a link mailed
 * earlier outlives a change of the address or password it was issued for.
 *
 * @param userId - Account whose links stop working.
 * @param database - Transaction the withdrawal belongs to, when there is one.
 */
export async function revokeEmailedResetLinks(
  userId: string,
  database: Pick<typeof db, "delete"> = db,
): Promise<void> {
  await database
    .delete(verification)
    .where(
      and(
        eq(verification.value, userId),
        like(verification.identifier, "reset-password:%"),
      ),
    );
}
