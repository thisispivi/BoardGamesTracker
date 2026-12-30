import * as Sentry from "@sentry/nextjs";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  maxPortableItems,
  maxUserDataBytes,
  type UserDataDocument,
  type UserDataFormat,
  userDataFormatSchema,
} from "@/core";
import { writeAuditEvent } from "@/server/audit";
import { LibraryFullError } from "@/server/collection/capacity";
import { log } from "@/server/logger";
import { revalidateAccountRoutes } from "@/server/revalidate";
import { rateLimitNetwork, resolveClientIp } from "@/server/security/clientIp";
import { hasTrustedOrigin } from "@/server/security/origin";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";
import {
  BodyTooLargeError,
  readBoundedBody,
} from "@/server/security/readBoundedBody";
import { getSession } from "@/server/session";
import {
  getUserDataDocument,
  importUserDataDocument,
} from "@/server/userData/data";
import {
  getExportMetadata,
  parseUserData,
  serializeUserData,
} from "@/server/userData/formats";

/**
 * Spends one request of the caller's network, since the proxy skips this route.
 *
 * @param request - The incoming request.
 * @returns Whether the network remains within its allowance.
 */
function hasNetworkAllowance(request: NextRequest): boolean {
  const address = resolveClientIp(request.headers.get("x-forwarded-for"));
  return consumeRateLimit(
    `userData:${address ? rateLimitNetwork(address) : "unknown"}`,
    rateLimits.userDataRequests,
  );
}

/**
 * Exports only the signed-in user's portable application data.
 *
 * Only the application's own pages may start an export, so another site
 * cannot spend the account's export allowance or write audit events for it.
 * An export the import would refuse is refused here instead, while the user
 * still has the library.
 *
 * @param request - The incoming request.
 * @returns The HTTP response for the request.
 */
export async function GET(request: NextRequest): Promise<Response> {
  if (!hasNetworkAllowance(request)) {
    return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  }
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "cross_origin" }, { status: 403 });
  }
  if (
    !consumeRateLimit(
      `userDataExport:${session.user.id}`,
      rateLimits.userDataExport,
    )
  ) {
    return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  }
  const parsedFormat = userDataFormatSchema.safeParse(
    request.nextUrl.searchParams.get("format") ?? "json",
  );
  if (!parsedFormat.success) {
    return NextResponse.json({ error: "unsupported_format" }, { status: 400 });
  }

  const document = await getUserDataDocument(session.user.id);
  if (document.items.length > maxPortableItems) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }
  const output = await serializeUserData(document, parsedFormat.data);
  if (output.byteLength > maxUserDataBytes) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }
  const metadata = getExportMetadata(parsedFormat.data);
  const date = document.exportedAt.slice(0, 10);
  await writeAuditEvent({
    actorId: session.user.id,
    action: "user_data.exported",
    targetType: "user",
    targetId: session.user.id,
    metadata: { format: parsedFormat.data, items: document.items.length },
  });
  return new Response(Buffer.from(output), {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Disposition": `attachment; filename="board-games-tracker-${date}.${metadata.extension}"`,
      "Content-Type": metadata.contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Imports a validated Board Games Tracker export into the current account.
 *
 * @param request - The incoming request.
 * @returns The HTTP response for the request.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasNetworkAllowance(request)) {
    return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  }
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "cross_origin" }, { status: 403 });
  }
  if (
    !consumeRateLimit(
      `collectionImport:${session.user.id}`,
      rateLimits.collectionImport,
    )
  ) {
    return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > maxUserDataBytes + 256_000) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  let formData: FormData;
  try {
    const bytes = await readBoundedBody(
      request.body,
      maxUserDataBytes + 256_000,
    );
    formData = await new Response(Buffer.from(bytes), {
      headers: { "Content-Type": request.headers.get("content-type") ?? "" },
    }).formData();
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof BodyTooLargeError ? "too_large" : "invalid_file",
      },
      { status: error instanceof BodyTooLargeError ? 413 : 400 },
    );
  }
  const file = formData.get("file");
  if (
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > maxUserDataBytes
  ) {
    return NextResponse.json({ error: "invalid_file" }, { status: 400 });
  }
  const format = formatFromFilename(file.name);
  if (!format) {
    return NextResponse.json({ error: "unsupported_format" }, { status: 400 });
  }

  let document: UserDataDocument;
  try {
    document = await parseUserData(
      new Uint8Array(await file.arrayBuffer()),
      format,
    );
  } catch {
    return NextResponse.json({ error: "invalid_export" }, { status: 400 });
  }
  try {
    const counts = await importUserDataDocument(session.user.id, document);
    await writeAuditEvent({
      actorId: session.user.id,
      action: "user_data.imported",
      targetType: "user",
      targetId: session.user.id,
      metadata: { format, items: counts.imported, skipped: counts.skipped },
    });
    revalidateAccountRoutes();
    return NextResponse.json({ success: true, ...counts });
  } catch (error) {
    if (error instanceof LibraryFullError) {
      return NextResponse.json({ error: "library_full" }, { status: 409 });
    }
    Sentry.captureException(error);
    log("error", "user_data_import_failed", { actorId: session.user.id });
    return NextResponse.json({ error: "import_failed" }, { status: 500 });
  }
}

/**
 * Maps an upload extension to a supported parser without trusting MIME types.
 *
 * @param filename - Requested export filename, including its extension.
 * @returns The matching portable format, or null for an unsupported extension.
 */
function formatFromFilename(filename: string): UserDataFormat | null {
  const extension = filename.toLowerCase().split(".").pop();
  const parsed = userDataFormatSchema.safeParse(extension);
  return parsed.success ? parsed.data : null;
}
