/** Space between two covers of the swarm, in pixels. */
const swarmGap = 5;

/** Largest and smallest cover the swarm draws, in pixels. */
const swarmSizes = { largest: 62, smallest: 10 };

/** Height the swarm shrinks its covers to stay under, in pixels. */
const swarmMaxHeight = 380;

/** Columns per complexity band, so that every band starts on a column edge. */
const swarmBands = 4;

/** Space between two bubbles, in pixels. */
const bubbleGap = 4;

/** Largest bubble radius, in pixels. */
const largestBubble = 88;

/** Position of one cover from the bottom left corner of the swarm. */
type SwarmSpot = { bottom: number; left: number };

/** Cover size, total height, and position of every game. */
type SwarmLayout = { height: number; size: number; spots: SwarmSpot[] };

/** Center and radius of one bubble. */
type Bubble = { radius: number; x: number; y: number };

/**
 * Stacks games in columns along the one-to-five complexity scale.
 *
 * Covers shrink until the tallest column fits, so a large library stays on one
 * screen. Games keep the given order inside their column.
 *
 * @param weights - Complexity of each game, from one to five.
 * @param width - Available width in pixels.
 * @returns The cover size, the height used, and one position per game.
 */
export function layoutSwarm(weights: number[], width: number): SwarmLayout {
  let size = Math.min(
    swarmSizes.largest,
    Math.floor(width / (swarmBands * 2)) - swarmGap,
  );
  for (;;) {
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
    if (height <= swarmMaxHeight || size <= swarmSizes.smallest) {
      return { height, size, spots };
    }
    size = Math.max(swarmSizes.smallest, size - 4);
  }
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
