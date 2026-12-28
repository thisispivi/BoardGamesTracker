import "server-only";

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
  return checksum ? `/api/game-images/${checksum}` : remoteUrl;
}
