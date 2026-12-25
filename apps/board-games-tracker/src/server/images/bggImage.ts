import { createHash } from "node:crypto";

import { bggImageUrlSchema, type StoredGameImage } from "@/core";
import { readBoundedBody } from "@/server/security/readBoundedBody";

const maxImageBytes = 5 * 1024 * 1024;
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Validates that a source points to the exact secure BGG image CDN.
 *
 * @param rawUrl - Untrusted artwork URL to validate against the BGG allowlist.
 * @returns A validated BGG image URL.
 */
function parseSourceUrl(rawUrl: string): URL {
  const parsed = bggImageUrlSchema.safeParse(rawUrl);
  if (!parsed.success) {
    throw new Error("The image source is not an approved BGG CDN URL.");
  }
  const url = new URL(parsed.data);
  return url;
}

/**
 * Detects the supported image MIME type from trusted file signatures.
 *
 * @param data - Untrusted bytes received from an image host or an upload.
 * @returns The supported image MIME type, or null when the bytes are unknown.
 */
export function detectMimeType(
  data: Buffer,
): StoredGameImage["mimeType"] | null {
  if (
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    data.length >= 8 &&
    data
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (
    data.length >= 12 &&
    data.subarray(0, 4).toString("ascii") === "RIFF" &&
    data.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * Downloads and authenticates one bounded image from the BGG image CDN.
 *
 * @param rawUrl - Untrusted artwork URL to validate against the BGG allowlist.
 * @returns The verified image with its SHA-256 checksum, bytes, and MIME type.
 */
export async function downloadBggImage(
  rawUrl: string,
): Promise<StoredGameImage> {
  const source = parseSourceUrl(rawUrl);
  const response = await fetch(source, {
    cache: "no-store",
    headers: {
      Accept: "image/webp,image/png,image/jpeg",
      "User-Agent": "BoardGamesTracker (self-hosted board-game collection)",
    },
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error(`The BGG image CDN returned ${response.status}.`);
  }

  const declaredSize = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredSize) && declaredSize > maxImageBytes) {
    throw new Error("The image exceeded the 5 MB limit.");
  }
  const declaredMime = response.headers
    .get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  if (!declaredMime || !allowedMimeTypes.has(declaredMime)) {
    throw new Error("The BGG CDN returned an unsupported content type.");
  }

  const data = Buffer.from(await readBoundedBody(response.body, maxImageBytes));
  const mimeType = detectMimeType(data);
  if (!mimeType || mimeType !== declaredMime) {
    throw new Error("The downloaded file is not a valid supported image.");
  }
  return {
    checksum: createHash("sha256").update(data).digest("hex"),
    data,
    mimeType,
    size: data.byteLength,
    sourceUrl: source.toString(),
  };
}

/**
 * Downloads and stores a bounded image map with limited outbound concurrency.
 *
 * Each image is handed to `store` as soon as it downloads and is then released,
 * so memory holds at most one image per concurrent download rather than the
 * whole batch. An image that fails to download or store is skipped.
 *
 * @param sources - BoardGameGeek artwork URLs keyed by stable game identifier.
 * @param store - Persists one verified image for the given game.
 * @param stopAt - Timestamp after which no new download is started, in milliseconds.
 * @returns The checksums of the images stored, keyed by game identifier.
 */
export async function downloadBggImages(
  sources: Map<number, string>,
  store: (bggId: number, image: StoredGameImage) => Promise<void>,
  stopAt = Number.POSITIVE_INFINITY,
): Promise<Map<number, string>> {
  const entries = [...sources.entries()].slice(0, 500);
  const checksums = new Map<number, string>();
  let cursor = 0;

  /**
   * Claims and downloads entries until the shared bounded queue is empty.
   *
   * @returns A promise that resolves when the shared image queue is empty.
   */
  async function worker(): Promise<void> {
    while (cursor < entries.length && Date.now() < stopAt) {
      const entry = entries[cursor];
      cursor += 1;
      if (!entry) {
        continue;
      }
      const [bggId, sourceUrl] = entry;
      try {
        const image = await downloadBggImage(sourceUrl);
        await store(bggId, image);
        checksums.set(bggId, image.checksum);
      } catch {
        continue;
      }
    }
  }

  await Promise.all(Array.from({ length: 3 }, () => worker()));
  return checksums;
}
