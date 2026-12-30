import { eq } from "drizzle-orm";

import { db } from "@/server/db";
import { gameImages } from "@/server/db/schema";
import { readGameImageSegment } from "@/server/images/gameImageUrl";
import { getSession } from "@/server/session";
import { oneYearSeconds } from "@/utils/duration";

/**
 * Serves immutable, content-addressed game artwork stored in PostgreSQL.
 *
 * The ETag is the checksum named in the URL, and stored bytes never change for
 * a checksum, so a matching `If-None-Match` is answered with 304 before the
 * image is read from the database. A visitor without a session needs a signed
 * address, or they could test which games this server holds; a profile picture
 * keeps the bare checksum, which only signed-in users see.
 *
 * @param request - The incoming request.
 * @param context - Route context supplied by Next.js.
 * @param context.params - Route parameters carrying the requested checksum.
 * @returns The HTTP response for the request.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ checksum: string }> },
): Promise<Response> {
  const image = readGameImageSegment((await context.params).checksum);
  if (!image || (!image.isSigned && !(await getSession()))) {
    return new Response(null, { status: 404 });
  }

  const etag = `"${image.checksum}"`;
  const cacheHeaders = {
    "Cache-Control": `${image.isSigned ? "public" : "private"}, max-age=${oneYearSeconds}, immutable`,
    ETag: etag,
  };
  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: cacheHeaders });
  }

  const [stored] = await db
    .select({
      data: gameImages.data,
      mimeType: gameImages.mimeType,
      size: gameImages.size,
    })
    .from(gameImages)
    .where(eq(gameImages.checksum, image.checksum))
    .limit(1);
  if (!stored) {
    return new Response(null, { status: 404 });
  }

  return new Response(new Uint8Array(stored.data), {
    headers: {
      ...cacheHeaders,
      "Content-Length": String(stored.size),
      "Content-Type": stored.mimeType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
