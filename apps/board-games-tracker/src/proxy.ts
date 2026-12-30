import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { env } from "@/env";
import {
  clientIpHeader,
  rateLimitNetwork,
  resolveClientIp,
} from "@/server/security/clientIp";
import { hasTrustedOrigin } from "@/server/security/origin";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";
import { readSignedSessionToken } from "@/server/security/sessionCookie";
import { oneYearSeconds } from "@/utils/duration";

const protectedPrefixes = [
  "/dashboard",
  "/collection",
  "/wishlist",
  "/play",
  "/stats",
  "/settings",
  "/profile",
  "/admin",
];

const errorReportingOrigin = env.NEXT_PUBLIC_SENTRY_DSN
  ? new URL(env.NEXT_PUBLIC_SENTRY_DSN).origin
  : undefined;

/**
 * Derives a short, non-reversible fingerprint of a caller-supplied secret.
 *
 * Session tokens are credentials, so the limiter keys on a digest rather than
 * holding the token itself in a long-lived in-memory map.
 *
 * @param value - The value to fingerprint.
 * @returns The first 16 bytes of the SHA-256 digest, hex encoded.
 */
async function fingerprint(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest).slice(0, 16))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Identifies the caller for early per-caller rate limiting.
 *
 * Callers presenting a correctly signed session cookie are keyed by the
 * signed token, so every spelling of one cookie shares a bucket, before the authoritative per-user limit runs during session validation. Any
 * other caller, including one sending an invented cookie, is keyed by the
 * nearest untrusted hop in the forwarding chain, which a client cannot forge
 * when the app is reachable only through its reverse proxy.
 *
 * @param sessionCookie - The session cookie presented by the caller, when any.
 * @param network - The caller's network, or null when no address resolves.
 * @returns A stable rate-limit key for the caller.
 */
async function getCallerKey(
  sessionCookie: string | null,
  network: string | null,
): Promise<string> {
  const sessionToken = sessionCookie
    ? readSignedSessionToken(sessionCookie, env.BETTER_AUTH_SECRET)
    : null;
  if (sessionToken) {
    return `session:${await fingerprint(sessionToken)}`;
  }

  return `ip:${network ?? "unknown"}`;
}

/**
 * Reports whether the image optimizer is reading a stored cover from this app.
 *
 * It calls back without any browser header, so all visitors would share one
 * allowance. HTTP requires `Host`, so no visitor's request looks like this, and
 * the request that woke the optimizer was already counted.
 *
 * @param request - The incoming request.
 * @returns Whether the request comes from the optimizer itself.
 */
function isOptimizerCallback(request: NextRequest): boolean {
  return (
    request.nextUrl.pathname.startsWith("/api/game-images/") &&
    !request.headers.has("host")
  );
}

/**
 * Reports whether Next.js would try to decode a request as a Server Action.
 *
 * Next.js treats a POST carrying a `Next-Action` header, and any multipart or
 * URL-encoded POST to a page, as a possible Server Action and parses its body.
 * Route handlers under `/api` are not pages and run their own origin checks.
 *
 * @param request - The incoming request.
 * @returns Whether the request would reach the Server Action decoder.
 */
function isServerActionRequest(request: NextRequest): boolean {
  if (
    request.method !== "POST" ||
    request.nextUrl.pathname.startsWith("/api/")
  ) {
    return false;
  }

  const contentType = request.headers.get("content-type") ?? "";
  return (
    request.headers.has("next-action") ||
    contentType.startsWith("multipart/form-data") ||
    contentType.startsWith("application/x-www-form-urlencoded")
  );
}

/**
 * Reports whether a request declares a multipart body without a usable boundary.
 *
 * The Server Action decoder throws on such a body before any application code
 * runs, so a scripted probe would otherwise surface as an unhandled error.
 *
 * @param request - The incoming request.
 * @returns Whether the multipart `boundary` parameter is missing or empty.
 */
function hasMalformedMultipartBody(request: NextRequest): boolean {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return false;
  }

  return !/;\s*boundary=(?:"[^"]+"|[^\s;]+)/i.test(contentType);
}

/**
 * Refuses a request whose body cannot be decoded.
 *
 * @returns A generic bad-request response without details.
 */
function badRequest(): NextResponse {
  return new NextResponse("Bad Request", {
    status: 400,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

/**
 * Refuses a request that exhausted its allowance, without leaking why.
 *
 * @returns A generic rate-limit response without sensitive details.
 */
function tooManyRequests(): NextResponse {
  return new NextResponse("Too Many Requests", {
    status: 429,
    headers: {
      "Retry-After": String(rateLimits.proxyRequests.windowMs / 1_000),
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

/**
 * Refuses a request that did not come from the application's own pages.
 *
 * @returns A generic forbidden response without details.
 */
function forbidden(): NextResponse {
  return new NextResponse("Forbidden", {
    status: 403,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

/**
 * Applies per-caller rate limits, optimistic auth redirects, and a nonce-based security policy.
 *
 * Server Action posts must come from the application's own origin. Browsers
 * always send `Origin` on these requests, while Next.js lets an origin-less
 * post reach its body decoder with only a warning, so scripted probes would
 * otherwise surface as unhandled server errors.
 *
 * @param request - The incoming request.
 * @returns The HTTP response produced for the request.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const sessionCookie = getSessionCookie(request, {
    cookiePrefix: "board_games_tracker",
  });
  const { pathname } = request.nextUrl;
  if (isOptimizerCallback(request)) return NextResponse.next();

  const address = resolveClientIp(request.headers.get("x-forwarded-for"));
  const network = address && rateLimitNetwork(address);
  const callerKey = await getCallerKey(sessionCookie, network);
  if (pathname === "/_next/image") {
    return consumeRateLimit(`image:${callerKey}`, rateLimits.imageRequests)
      ? NextResponse.next()
      : tooManyRequests();
  }
  if (
    !consumeRateLimit(callerKey, rateLimits.proxyRequests) ||
    (network !== null &&
      !consumeRateLimit(`network:${network}`, rateLimits.networkRequests)) ||
    (pathname.startsWith("/share/") &&
      !consumeRateLimit(`share:${callerKey}`, rateLimits.sharePage))
  ) {
    return tooManyRequests();
  }

  if (isServerActionRequest(request) && !hasTrustedOrigin(request)) {
    return forbidden();
  }

  if (isServerActionRequest(request) && hasMalformedMultipartBody(request)) {
    return badRequest();
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDevelopment = env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${errorReportingOrigin ? ` ${errorReportingOrigin}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "worker-src 'self' blob:",
    "upgrade-insecure-requests",
  ].join("; ");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);
  requestHeaders.set(clientIpHeader, address ?? "");

  const isProtected = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (isProtected && !sessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  if (env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      `max-age=${2 * oneYearSeconds}`,
    );
  }
  return response;
}

/**
 * Runs the proxy on everything except framework assets, the favicon, the health
 * check, and the account import, whose large body Next.js would otherwise hold in
 * memory before the proxy could refuse it; that route limits its own callers.
 *
 * Each exemption names one exact path. A rule on the file extension would also
 * exempt dynamic pages, whose last segment can be any text a client sends.
 *
 * Prefetch requests are deliberately not exempt: the exemption would be keyed
 * on headers any client can send, letting a caller skip the rate limits and the
 * Server Action origin check.
 */
export const config = {
  matcher: ["/((?!_next/static/|favicon\\.ico$|api/health$|api/user-data$).*)"],
};
