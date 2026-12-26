import * as Sentry from "@sentry/nextjs";
import type { NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { maxProfilePictureBytes } from "@/core";
import { log } from "@/server/logger";
import { saveProfilePicture } from "@/server/profile/picture";
import { revalidateAllRoutes } from "@/server/revalidate";
import { hasTrustedOrigin } from "@/server/security/origin";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";
import {
  BodyTooLargeError,
  readBoundedBody,
} from "@/server/security/readBoundedBody";
import { getSession } from "@/server/session";

/**
 * Replaces the signed-in user's picture with the image sent as the body.
 *
 * @param request - Incoming request whose body is the image itself.
 * @returns An empty JSON object, or a translated error with a matching status.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const t = await getTranslations("profile");
  const session = await getSession();
  if (!session) return failure(t("pictureFailed"), 401);
  if (!hasTrustedOrigin(request)) return failure(t("pictureFailed"), 403);
  if (
    !consumeRateLimit(
      `profilePicture:${session.user.id}`,
      rateLimits.profilePicture,
    )
  ) {
    return failure(t("pictureTooMany"), 429);
  }

  try {
    const bytes = await readBoundedBody(request.body, maxProfilePictureBytes);
    const isSaved = await saveProfilePicture(
      session.user.id,
      Buffer.from(bytes),
    );
    if (!isSaved) return failure(t("pictureUnsupported"), 400);
  } catch (error) {
    if (error instanceof BodyTooLargeError) {
      return failure(t("pictureTooLarge"), 413);
    }
    Sentry.captureException(error);
    log("error", "profile_picture_failed", { actorId: session.user.id });
    return failure(t("pictureFailed"), 500);
  }
  revalidateAllRoutes();
  return Response.json({});
}

/**
 * Builds an error response the browser can show as it is.
 *
 * @param error - Translated message.
 * @param status - HTTP status code.
 * @returns The JSON response.
 */
function failure(error: string, status: number): Response {
  return Response.json({ error }, { status });
}
