import "server-only";

import * as Sentry from "@sentry/nextjs";

import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { log } from "@/server/logger";

/**
 * Returns whether this installation still needs its first administrator.
 *
 * @returns Whether the installation still needs its first administrator.
 */
export async function isBootstrapRequired(): Promise<boolean> {
  try {
    const existingUser = await db.select({ id: user.id }).from(user).limit(1);

    return existingUser.length === 0;
  } catch (error) {
    Sentry.captureException(error);
    log("error", "bootstrap_check_failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return false;
  }
}
