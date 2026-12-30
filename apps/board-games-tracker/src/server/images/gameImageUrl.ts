import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { checksumSchema } from "@/core";
import { env } from "@/env";

/**
 * Signs a cover's checksum under a label reserved for cover addresses.
 *
 * @param checksum - Checksum of the stored cover.
 * @returns The signature as it appears in the address.
 */
function signChecksum(checksum: string): string {
  return createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(`game-image.${checksum}`)
    .digest("base64url");
}

/**
 * Reads the last segment of a cover address.
 *
 * Covers are public files, so anyone can compute their checksums; only a signed
 * one shows that this server handed the address out.
 *
 * @param segment - `<checksum>` or `<checksum>.<signature>`.
 * @returns The checksum and whether its signature holds, or null when malformed.
 */
export function readGameImageSegment(
  segment: string,
): { checksum: string; isSigned: boolean } | null {
  const [candidate, signature, extra] = segment.split(".");
  const checksum = checksumSchema.safeParse(candidate);
  if (!checksum.success || extra !== undefined) return null;
  if (signature === undefined) {
    return { checksum: checksum.data, isSigned: false };
  }
  const expected = Buffer.from(signChecksum(checksum.data));
  const supplied = Buffer.from(signature);
  return supplied.length === expected.length &&
    timingSafeEqual(supplied, expected)
    ? { checksum: checksum.data, isSigned: true }
    : null;
}

/**
 * Returns the address a game's cover is served from.
 *
 * @param checksum - Checksum of the stored copy, when there is one.
 * @param remoteUrl - Original address, used when no copy is stored.
 * @returns The same-origin address of the stored copy, else the original.
 */
export function gameImageUrl(
  checksum: string | null,
  remoteUrl: string | null,
): string | null {
  return checksum
    ? `/api/game-images/${checksum}.${signChecksum(checksum)}`
    : remoteUrl;
}
