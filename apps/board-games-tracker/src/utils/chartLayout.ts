/** Space between two covers of the swarm, in pixels. */
const swarmGap = 5;

/** Largest cover the swarm draws, and the smallest on a scale of equal bands, in pixels. */
const swarmSizes = { largest: 62, smallest: 30 };

/** Height the swarm shrinks its covers to stay under, in pixels. */
const swarmMaxHeight = 380;

/** Sizes, gap, and height of the packed layout that large libraries use, in pixels. */
const packedSwarm = {
  gap: 3,
  largest: 44,
  maxHeight: { narrow: 640, wide: 480 },
  narrowestBand: 64,
  narrowWidth: 500,
  smallest: 8,
};

/** Columns per complexity band, so that every band starts on a column edge. */
const swarmBands = 4;

/** Space between two bubbles, in pixels. */
const bubbleGap = 4;

/** Largest bubble radius, in pixels. */
const largestBubble = 88;

/** Position of one cover from the bottom left corner of the swarm. */
type SwarmSpot = { bottom: number; left: number };

/** Share of the width each band takes, cover size, total height, and every position. */
type SwarmLayout = {
  bandShares: number[];
  height: number;
  size: number;
  spots: SwarmSpot[];
};

/** Center and radius of one bubble. */
type Bubble = { radius: number; x: number; y: number };

/**
 * Finds the complexity band of a game on the one-to-five scale, where a whole
 * number closes the band below it.
 *
 * @param weight - Complexity from one to five.
 * @returns The zero-based band.
 */
function bandOf(weight: number): number {
  return Math.min(swarmBands - 1, Math.max(0, Math.ceil(weight) - 2));
}

/**
 * Stacks games in columns along the one-to-five complexity scale.
 *
 * Covers shrink until the tallest column fits. A library too large for covers
 * of a readable size is packed into one block per band instead.
 *
 * @param weights - Complexity of each game, from one to five, easiest first.
 * @param width - Available width in pixels.
 * @returns The band widths, cover size, height used, and one position per game.
 */
export function layoutSwarm(weights: number[], width: number): SwarmLayout {
  const largest = Math.min(
    swarmSizes.largest,
    Math.floor(width / (swarmBands * 2)) - swarmGap,
  );
  for (
    let size = largest;
    size >= Math.min(swarmSizes.smallest, largest);
    size -= 4
  ) {
    const cell = size + swarmGap;
    const columns = Math.max(
      swarmBands,
      Math.floor(width / cell / swarmBands) * swarmBands,
    );
    const heights = new Map<number, number>();
    const spots = weights.map((weight) => {
      const share = Math.min(1, Math.max(0, (weight - 1) / 4));
      const column = Math.min(columns - 1, Math.floor(share * columns));
      const row = heights.get(column) ?? 0;
      heights.set(column, row + 1);
      return {
        bottom: row * cell,
        left: ((column + 0.5) / columns) * width - size / 2,
      };
    });
    const height = Math.max(0, ...heights.values()) * cell;
    if (height <= swarmMaxHeight) {
      return {
        bandShares: Array.from({ length: swarmBands }, () => 1 / swarmBands),
        height,
        size,
        spots,
      };
    }
  }
  return packSwarm(weights, width);
}

/**
 * Fills one block per band, as wide as its share of the games.
 *
 * Every block fills column by column, so games still run from easiest on the
 * left to hardest on the right.
 *
 * @param weights - Complexity of each game, easiest first.
 * @param width - Available width in pixels.
 * @returns The layout with the largest covers that fit.
 */
function packSwarm(weights: number[], width: number): SwarmLayout {
  const counts = Array.from(
    { length: swarmBands },
    (_, band) => weights.filter((weight) => bandOf(weight) === band).length,
  );
  const narrowest = Math.min(packedSwarm.narrowestBand, width / swarmBands);
  const isNarrow = counts.map(
    (count) => (count / weights.length) * width < narrowest,
  );
  const narrowCount = isNarrow.filter(Boolean).length;
  const wideGames = counts.reduce(
    (sum, count, band) => sum + (isNarrow[band] ? 0 : count),
    0,
  );
  const bandWidths = counts.map((count, band) =>
    isNarrow[band]
      ? narrowest
      : (count / wideGames) * (width - narrowCount * narrowest),
  );

  const maxHeight =
    width < packedSwarm.narrowWidth
      ? packedSwarm.maxHeight.narrow
      : packedSwarm.maxHeight.wide;

  for (let size = packedSwarm.largest; ; size -= 1) {
    const cell = size + packedSwarm.gap;
    const columns = bandWidths.map((band) =>
      Math.max(1, Math.floor(band / cell)),
    );
    const rows = counts.map((count, band) =>
      Math.ceil(count / (columns[band] ?? 1)),
    );
    const height = Math.max(...rows) * cell;
    if (height > maxHeight && size > packedSwarm.smallest) continue;

    const placed = counts.map(() => 0);
    const spots = weights.map((weight) => {
      const band = bandOf(weight);
      const index = placed[band] ?? 0;
      placed[band] = index + 1;
      const perColumn = rows[band] ?? 1;
      const usedColumns = Math.ceil((counts[band] ?? 1) / perColumn);
      const start = bandWidths
        .slice(0, band)
        .reduce((sum, bandWidth) => sum + bandWidth, 0);
      const margin = ((bandWidths[band] ?? 0) - usedColumns * cell) / 2;
      return {
        bottom: (index % perColumn) * cell,
        left:
          start +
          margin +
          Math.floor(index / perColumn) * cell +
          packedSwarm.gap / 2,
      };
    });
    return {
      bandShares: bandWidths.map((band) => band / width),
      height,
      size,
      spots,
    };
  }
}

/**
 * Finds where one complexity stands along the bands of a swarm.
 *
 * @param weight - Complexity from one to five.
 * @param bandShares - Share of the width each band takes.
 * @returns The position from zero to one.
 */
export function positionOnSwarm(weight: number, bandShares: number[]): number {
  const band = bandOf(weight);
  const before = bandShares
    .slice(0, band)
    .reduce((sum, share) => sum + share, 0);
  return before + (weight - 1 - band) * (bandShares[band] ?? 0);
}

/**
 * Packs circles, largest first, around the middle of a rectangle.
 *
 * Every value gets a circle: when one does not fit, all of them shrink and the
 * packing starts again.
 *
 * @param values - Positive amounts, largest first; the area follows them.
 * @param width - Available width in pixels.
 * @param height - Available height in pixels.
 * @returns One circle per value, or none when the width is not known yet.
 */
export function packBubbles(
  values: number[],
  width: number,
  height: number,
): Bubble[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total <= 0 || width <= 0) return [];
  const scale = Math.sqrt((width * height * 0.56) / (Math.PI * total));
  const smallest = width < 420 ? 36 : 42;
  const stretch = Math.max(1, width / height / 1.2);

  for (let fit = 1; fit > 0.1; fit -= 0.04) {
    const placed: Bubble[] = [];
    for (const value of values) {
      const radius =
        fit *
        Math.max(smallest, Math.min(scale * Math.sqrt(value), largestBubble));
      const spot = findSpot(placed, radius, width, height, stretch);
      if (!spot) break;
      placed.push(spot);
    }
    if (placed.length === values.length) return placed;
  }
  return [];
}

/**
 * Spirals out from the middle until a circle touches nothing.
 *
 * @param placed - Circles already on the canvas.
 * @param radius - Radius of the circle to place.
 * @param width - Canvas width.
 * @param height - Canvas height.
 * @param stretch - How much wider than tall the spiral grows.
 * @returns The first free position, or null when there is none.
 */
function findSpot(
  placed: Bubble[],
  radius: number,
  width: number,
  height: number,
  stretch: number,
): Bubble | null {
  for (let distance = 0; distance < Math.max(width, height); distance += 3) {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.16) {
      const x = width / 2 + Math.cos(angle) * distance * stretch;
      const y = height / 2 + Math.sin(angle) * distance;
      const isInside =
        x >= radius &&
        x <= width - radius &&
        y >= radius &&
        y <= height - radius;
      if (
        isInside &&
        placed.every(
          (other) =>
            Math.hypot(other.x - x, other.y - y) >=
            other.radius + radius + bubbleGap,
        )
      ) {
        return { radius, x, y };
      }
    }
  }
  return null;
}
