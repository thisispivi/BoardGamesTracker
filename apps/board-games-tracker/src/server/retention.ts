import "server-only";

import * as Sentry from "@sentry/nextjs";
import { and, eq, lt, notExists, or, sql } from "drizzle-orm";

import { env } from "@/env";
import { db } from "@/server/db";
import {
  auditLogs,
  collectionItems,
  gameImages,
  games,
  session,
  user,
} from "@/server/db/schema";
import { log } from "@/server/logger";

const dayMs = 24 * 60 * 60 * 1_000;
const maxSessionAgeMs = 90 * dayMs;
const unusedGameAgeMs = 30 * dayMs;

/**
 * Deletes audit events past their retention period and expired sessions.
 *
 * Both hold IP addresses. Better Auth removes an expired session only when its
 * browser returns, so the abandoned ones would otherwise stay forever.
 *
 * @returns A promise that resolves once the old rows are gone.
 */
export async function deleteExpiredRecords(): Promise<void> {
  const now = Date.now();
  await db
    .delete(auditLogs)
    .where(
      lt(auditLogs.createdAt, new Date(now - env.AUDIT_RETENTION_DAYS * dayMs)),
    );
  await db
    .delete(session)
    .where(
      or(
        lt(session.expiresAt, new Date(now)),
        lt(session.createdAt, new Date(now - maxSessionAgeMs)),
      ),
    );
  const unusedBefore = new Date(now - unusedGameAgeMs);
  await db
    .delete(games)
    .where(
      and(
        lt(games.updatedAt, unusedBefore),
        notExists(
          db
            .select({ id: collectionItems.id })
            .from(collectionItems)
            .where(eq(collectionItems.gameId, games.id)),
        ),
      ),
    );
  await db.delete(gameImages).where(
    and(
      lt(gameImages.createdAt, unusedBefore),
      notExists(
        db
          .select({ id: games.id })
          .from(games)
          .where(eq(games.imageChecksum, gameImages.checksum)),
      ),
      notExists(
        db
          .select({ id: user.id })
          .from(user)
          .where(
            eq(user.image, sql`'/api/game-images/' || ${gameImages.checksum}`),
          ),
      ),
    ),
  );
}

/**
 * Runs the cleanup now and once a day for as long as the server is up.
 *
 * A failure is reported and retried the next day; it never stops the server.
 */
export function scheduleRetention(): void {
  /**
   * Runs one cleanup and reports a failure.
   */
  function run(): void {
    deleteExpiredRecords().catch((error: unknown) => {
      Sentry.captureException(error);
      log("error", "retention_failed", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
    });
  }
  run();
  setInterval(run, dayMs).unref();
}
