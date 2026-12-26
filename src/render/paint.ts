/** Creates a canvas that is never shown. We paint on it once and copy it many times. */
export function makeCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    throw new Error("This browser does not support the 2D canvas");
  }
  return ctx;
}

/**
 * Makes a function that gives numbers from 0 to 1 that look random.
 * The same seed always gives the same numbers, so the trees never move between visits.
 */
export function makeRandom(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Speckles that repeat without visible edges, for grass and asphalt. */
export function makeSpeckles(
  ctx: CanvasRenderingContext2D,
  colours: string[],
  count: number,
  longest: number,
): CanvasPattern {
  const size = 512;
  const paint = makeCanvas(size, size);
  const random = makeRandom(count);

  for (let i = 0; i < count; i++) {
    const x = random() * size;
    const y = random() * size;
    const width = 1 + random() * 1.5;
    const height = 1 + random() * longest;
    paint.fillStyle = colours[Math.floor(random() * colours.length)];
    // Whatever sticks out at one edge is painted again at the opposite edge.
    for (const copyX of [x, x - size]) {
      for (const copyY of [y, y - size]) {
        paint.fillRect(copyX, copyY, width, height);
      }
    }
  }

  const pattern = ctx.createPattern(paint.canvas, "repeat");
  if (pattern === null) {
    throw new Error("Could not create a pattern");
  }
  // One speckle pixel is 1/16 of a metre.
  pattern.setTransform(new DOMMatrix().scale(1 / 16));
  return pattern;
}
