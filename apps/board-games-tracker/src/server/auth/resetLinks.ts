import "server-only";

import { and, eq, isNotNull, like, or } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/server/db";
import { account, user, verification } from "@/server/db/schema";
import { createShareToken } from "@/server/sharing/sharing";

const emailChangeSchema = z.object({
  iat: z.number(),
  updateTo: z.string(),
  userId: z.string(),
});

/**
 * Withdraws every emailed password-reset and deletion link still open for one account.
 *
 * Better Auth ties a link to the account alone, so without this a link mailed
 * earlier outlives a change of the address or password it was issued for.
 *
 * @param userId - Account whose links stop working.
 * @param database - Transaction the withdrawal belongs to, when there is one.
 */
export async function revokeEmailedLinks(
  userId: string,
  database: Pick<typeof db, "delete"> = db,
): Promise<void> {
  await database
    .delete(verification)
    .where(
      and(
        eq(verification.value, userId),
        or(
          like(verification.identifier, "reset-password:%"),
          like(verification.identifier, "delete-account-%"),
        ),
      ),
    );
}

/**
 * Gives a shared library a new address, so whoever copied the old one while
 * the account was in other hands loses access. Sharing itself stays on.
 *
 * @param userId - Account that was just recovered.
 * @param database - Transaction the change belongs to, when there is one.
 */
export async function replaceShareLink(
  userId: string,
  database: Pick<typeof db, "update"> = db,
): Promise<void> {
  await database
    .update(user)
    .set({ shareToken: createShareToken(), updatedAt: new Date() })
    .where(and(eq(user.id, userId), isNotNull(user.shareToken)));
}

/**
 * Reports whether an email-change link is older than the current password.
 *
 * Better Auth signs these links without storing them, so they cannot be
 * deleted. The signature is not checked here: Better Auth does it next.
 *
 * @param token - Token from the link.
 * @returns True when the password changed after the link was issued.
 */
export async function isSupersededEmailChange(
  token: unknown,
): Promise<boolean> {
  if (typeof token !== "string") return false;
  const payload = readTokenPayload(token);
  if (!payload) return false;
  const [credential] = await db
    .select({ updatedAt: account.updatedAt })
    .from(account)
    .where(
      and(
        eq(account.userId, payload.userId),
        eq(account.providerId, "credential"),
      ),
    )
    .limit(1);
  return (
    credential !== undefined &&
    (payload.iat + 1) * 1_000 <= credential.updatedAt.getTime()
  );
}

function readTokenPayload(
  token: string,
): z.infer<typeof emailChangeSchema> | null {
  try {
    const json = Buffer.from(token.split(".")[1] ?? "", "base64url");
    const parsed = emailChangeSchema.safeParse(JSON.parse(json.toString()));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
