import { describe, expect, it } from "vitest";

import { layoutSwarm, packBubbles, positionOnSwarm } from "@/utils/chartLayout";

describe("layoutSwarm", () => {
  it("places light games left of heavy ones and stacks games of equal weight", () => {
    const { size, spots } = layoutSwarm([1.2, 1.2, 4.8], 1000);

    expect(spots[1]?.left).toBe(spots[0]?.left);
    expect(spots[1]?.bottom).toBeGreaterThanOrEqual(size);
    expect(spots[2]?.left).toBeGreaterThan(spots[0]?.left ?? 0);
  });

  it("shrinks the covers of a large library until they fit", () => {
    const small = layoutSwarm([2.5], 1000);
    const large = layoutSwarm(
      Array.from({ length: 60 }, () => 2.5),
      1000,
    );

    expect(large.size).toBeLessThan(small.size);
    expect(large.spots).toHaveLength(60);
  });

  it("packs three hundred games into blocks of recognizable, separate covers", () => {
    const weights = Array.from({ length: 300 }, (_, index) =>
      index < 295 ? 1.5 + (index / 295) * 2.4 : 4.5,
    );
    for (const [width, readable, tallest] of [
      [330, 17, 640],
      [1000, 30, 480],
    ] as const) {
      const { bandShares, height, size, spots } = layoutSwarm(weights, width);

      expect(size).toBeGreaterThanOrEqual(readable);
      expect(height).toBeLessThanOrEqual(tallest);
      expect(bandShares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
      expect(
        new Set(spots.map(({ bottom, left }) => `${bottom}:${left}`)).size,
      ).toBe(300);
      for (const { left } of spots) {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left + size).toBeLessThanOrEqual(width);
      }
    }
  });

  it("points at a complexity inside bands of any width", () => {
    expect(positionOnSwarm(3, [0.25, 0.25, 0.25, 0.25])).toBeCloseTo(0.5);
    expect(positionOnSwarm(2.5, [0.1, 0.6, 0.2, 0.1])).toBeCloseTo(0.4);
  });

  it("keeps every cover inside the width, on a phone too", () => {
    for (const width of [300, 1384]) {
      const { size, spots } = layoutSwarm([0, 1, 3, 5, 9], width);
      for (const { left } of spots) {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left + size).toBeLessThanOrEqual(width);
      }
    }
  });
});

describe("packBubbles", () => {
  it.each([280, 600, 1100])(
    "fits every bubble in %i pixels without overlaps",
    (width) => {
      const bubbles = packBubbles([40, 30, 12, 9, 7, 5, 3, 1], width, 330);

      expect(bubbles).toHaveLength(8);
      bubbles.forEach((bubble, index) => {
        expect(bubble.x - bubble.radius).toBeGreaterThanOrEqual(0);
        expect(bubble.x + bubble.radius).toBeLessThanOrEqual(width);
        for (const other of bubbles.slice(index + 1)) {
          expect(
            Math.hypot(other.x - bubble.x, other.y - bubble.y),
          ).toBeGreaterThanOrEqual(other.radius + bubble.radius);
        }
      });
    },
  );

  it("draws nothing before the width is known or without values", () => {
    expect(packBubbles([3], 0, 330)).toEqual([]);
    expect(packBubbles([], 600, 330)).toEqual([]);
  });
});
