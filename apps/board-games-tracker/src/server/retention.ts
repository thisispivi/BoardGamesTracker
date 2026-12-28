import "server-only";

import * as Sentry from "@sentry/nextjs";
import { lt } from "drizzle-orm";

import { env } from "@/env";
import { db } from "@/server/db";
import { auditLogs, session } from "@/server/db/schema";
import { log } from "@/server/logger";

const dayMs = 24 * 60 * 60 * 1_000;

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
  await db.delete(session).where(lt(session.expiresAt, new Date(now)));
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
