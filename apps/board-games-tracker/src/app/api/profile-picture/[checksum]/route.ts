import { and, eq } from "drizzle-orm";

import { checksumSchema } from "@/core";
import { db } from "@/server/db";
import { profilePictures } from "@/server/db/schema";
import { getSession } from "@/server/session";
import { oneYearSeconds } from "@/utils/duration";

/**
 * Serves the signed-in user's own uploaded picture and nobody else's.
 *
 * @param _request - The incoming request.
 * @param context - Route context supplied by Next.js.
 * @param context.params - Route parameters carrying the requested checksum.
 * @returns The picture, cached only by the user's own browser.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ checksum: string }> },
): Promise<Response> {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const checksum = checksumSchema.safeParse((await context.params).checksum);
  if (!checksum.success) return new Response(null, { status: 404 });

  const [picture] = await db
    .select({
      data: profilePictures.data,
      mimeType: profilePictures.mimeType,
      size: profilePictures.size,
    })
    .from(profilePictures)
    .where(
      and(
        eq(profilePictures.userId, session.user.id),
        eq(profilePictures.checksum, checksum.data),
      ),
    )
    .limit(1);
  if (!picture) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(picture.data), {
    headers: {
      "Cache-Control": `private, max-age=${oneYearSeconds}, immutable`,
      "Content-Length": String(picture.size),
      "Content-Type": picture.mimeType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
