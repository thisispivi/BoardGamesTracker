import type { LibraryGame } from "@/core";

/**
 * Chooses an unbiased random game from an already filtered candidate set.
 *
 * @param candidates - Games that satisfy the active filters.
 * @param random - Injectable random source used to make selection testable.
 * @returns A randomly selected candidate, or null when the set is empty.
 */
export function pickRandomGame(
  candidates: LibraryGame[],
  random: () => number = Math.random,
): LibraryGame | null {
  if (candidates.length === 0) {
    return null;
  }

  return candidates[Math.floor(random() * candidates.length)] ?? null;
}

/** Covers kept on each side of the one in the middle, so the reel never shows its ends. */
export const reelMargin = 5;

/**
 * Lays out a spin reel that stops on the winner without a game sitting next
 * to itself.
 *
 * The candidates are shuffled once and repeated in that order, rotated so the
 * winner lands on its slot naturally, so a game recurs only a full round
 * later. With a single candidate the reel can only repeat it.
 *
 * @param candidates - Games eligible for the reel.
 * @param winnerId - Stable identifier of the selected winner.
 * @param random - Injectable random source used to make the order testable.
 * @returns The reel sequence and the index of its winner, near the far end.
 */
export function buildReelSequence<TGame extends { gameId: string }>(
  candidates: TGame[],
  winnerId: string,
  random: () => number = Math.random,
): { items: TGame[]; winnerIndex: number } {
  const order = [...candidates];
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap] as TGame, order[index] as TGame];
  }
  const winnerPosition = order.findIndex((game) => game.gameId === winnerId);
  if (winnerPosition === -1) {
    return { items: [], winnerIndex: 0 };
  }

  const itemCount = Math.max(24, Math.min(36, order.length * 4));
  const winnerIndex = itemCount - reelMargin - 1;
  const offset = winnerPosition - (winnerIndex % order.length) + order.length;
  const items = Array.from(
    { length: itemCount },
    (_, index) => order[(offset + index) % order.length] as TGame,
  );
  return { items, winnerIndex };
}
