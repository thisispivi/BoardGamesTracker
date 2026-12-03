import { createHash, timingSafeEqual } from "node:crypto";

import { env } from "@/env";
import { databaseReachable } from "@/server/health";

/**
 * Checks a presented authorization header against the health-check token.
 *
 * Both sides are hashed before comparing, so the comparison takes the same time
 * whatever the caller sends and cannot be used to guess the token byte by byte.
 *
 * @param authorization - Authorization header sent by the caller, if any.
 * @param token - Configured health-check token.
 * @returns Whether the header is exactly `Bearer <token>`.
 */
function hasHealthCheckToken(
  authorization: string | null,
  token: string,
): boolean {
  const presented = createHash("sha256")
    .update(authorization ?? "")
    .digest();
  const expected = createHash("sha256").update(`Bearer ${token}`).digest();
  return timingSafeEqual(presented, expected);
}

/**
 * Minimal orchestrator health check without sensitive diagnostics.
 *
 * Probes share one recent database answer (see `databaseReachable`), so an
 * anonymous flood cannot turn this unthrottled path into database load.
 *
 * @param request - The incoming request.
 * @returns The HTTP response for the request.
 */
export async function GET(request: Request): Promise<Response> {
  if (
    env.HEALTH_CHECK_TOKEN &&
    !hasHealthCheckToken(
      request.headers.get("authorization"),
      env.HEALTH_CHECK_TOKEN,
    )
  ) {
    return Response.json({ status: "unauthorized" }, { status: 401 });
  }

  return (await databaseReachable())
    ? Response.json({ status: "ok" })
    : Response.json({ status: "unavailable" }, { status: 503 });
}
