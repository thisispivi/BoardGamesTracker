import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/server/db";

/** How long one database answer serves every probe. */
const checkTtlMs = 5_000;

/** The latest database answer and when it was asked for. */
let lastCheck: { at: number; reachable: Promise<boolean> } | undefined;

/**
 * Whether PostgreSQL answers, asked at most once every five seconds.
 *
 * The health route sits outside the proxy's rate limit so the orchestrator can
 * always reach it. Sharing one recent answer bounds the database work a flood
 * of probes can cause to one query per interval, while a real outage still
 * shows within one Docker probe period.
 *
 * @param now - Current time in milliseconds, injectable for tests.
 * @returns Whether a trivial query succeeded.
 */
export function databaseReachable(now = Date.now()): Promise<boolean> {
  if (!lastCheck || now - lastCheck.at >= checkTtlMs) {
    lastCheck = {
      at: now,
      reachable: db.execute(sql`select 1`).then(
        () => true,
        () => false,
      ),
    };
  }
  return lastCheck.reachable;
}
