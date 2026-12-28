import * as Sentry from "@sentry/nextjs";

/**
 * Loads the Sentry configuration for the runtime and, in a running production
 * server, starts the daily cleanup of old records.
 *
 * @returns A promise that resolves after server instrumentation is registered.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
    if (
      process.env.NODE_ENV === "production" &&
      process.env.NEXT_PHASE !== "phase-production-build"
    ) {
      const { scheduleRetention } = await import("@/server/retention");
      scheduleRetention();
    }
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

/** Reports unhandled server-side request errors that Next.js captures internally. */
export const onRequestError = Sentry.captureRequestError;
