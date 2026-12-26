import { makeCanvas, makeRandom } from "./paint";
import { PALETTE } from "./palette";

/** Pictures of the things that stand around a track, seen from above. */
export interface PropPictures {
  pictures: HTMLCanvasElement[];
  /** One shadow for each picture. */
  shadows: HTMLCanvasElement[];
}

/** Three shades per tree: dark leaves, normal leaves and sunlit leaves. */
const TREE_COLOURS = [
  ["#7d3a1e", "#b4532a", "#dd8145"],
  ["#96681c", "#d09a30", "#f0c65c"],
  ["#3b4a22", "#586b30", "#86963f"],
  ["#4a4f22", "#717332", "#a59a45"],
];

/** Every picture is a square of this many pixels. */
const SIZE = 220;

export function paintAutumnTrees(): PropPictures {
  const shadow = paintTree([PALETTE.dark, PALETTE.dark, PALETTE.dark], 1);
  return {
    pictures: TREE_COLOURS.map((colours, index) => paintTree(colours, index + 1)),
    shadows: TREE_COLOURS.map(() => shadow),
  };
}

export function paintDesert(): PropPictures {
  return withShadows([
    paintRock(["#8d4a2c", "#b9663b", "#dd9159"], 3),
    paintRock(["#7a4230", "#a35a3c", "#cb8257"], 8),
    paintCactus(),
    paintTree(["#6f6a33", "#938b45", "#bdb163"], 9),
  ]);
}

export function paintContainers(): PropPictures {
  return withShadows([
    paintContainer([["#a8412f", "#c9573f"], ["#2f6f7a", "#3f8d99"]], false),
    paintContainer([["#c98a2b", "#e5a742"], ["#a8412f", "#c9573f"]], true),
    paintContainer([["#3c5f8a", "#4f79ab"], ["#d8d2c2", "#f2ecdc"]], false),
    paintContainer([["#2f6f7a", "#3f8d99"], ["#3c5f8a", "#4f79ab"]], true),
  ]);
}

export function paintPines(): PropPictures {
  return withShadows([paintPine("#1f4a45", 5), paintPine("#2a5a4c", 11), paintPine("#24504f", 17)]);
}

/** Makes a shadow for each picture: the same shape in one dark colour. */
function withShadows(pictures: HTMLCanvasElement[]): PropPictures {
  const shadows = pictures.map((picture) => {
    const ctx = makeCanvas(SIZE, SIZE);
    ctx.drawImage(picture, 0, 0);
    // From now on, only pixels that are already painted change colour.
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = PALETTE.dark;
    ctx.fillRect(0, 0, SIZE, SIZE);
    return ctx.canvas;
  });
  return { pictures, shadows };
}

/** Paints a treetop from many round bunches of leaves, brighter towards the sun. */
function paintTree(colours: string[], seed: number): HTMLCanvasElement {
  const size = 220;
  const ctx = makeCanvas(size, size);
  const random = makeRandom(seed * 977);
  const middle = size / 2;

  // Each layer is smaller, brighter and closer to the sun (top left).
  const layers = [
    { reach: 0.68, leaf: 0.3, shift: 0, bunches: 14 },
    { reach: 0.55, leaf: 0.21, shift: 0.09, bunches: 20 },
    { reach: 0.4, leaf: 0.12, shift: 0.24, bunches: 18 },
  ];
  layers.forEach(({ reach, leaf, shift, bunches }, layer) => {
    ctx.fillStyle = colours[layer];
    for (let i = 0; i < bunches; i++) {
      const angle = (i / bunches) * Math.PI * 2 + random() * 0.5;
      const distance = middle * reach * (0.45 + random() * 0.55);
      ctx.beginPath();
      ctx.arc(
        middle * (1 - shift) + Math.cos(angle) * distance,
        middle * (1 - shift) + Math.sin(angle) * distance,
        middle * leaf * (0.75 + random() * 0.25),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    if (layer === 0) {
      ctx.beginPath();
      ctx.arc(middle, middle, middle * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return ctx.canvas;
}

/** A rough rock: the same uneven shape three times, smaller and brighter towards the sun. */
function paintRock(colours: string[], seed: number): HTMLCanvasElement {
  const ctx = makeCanvas(SIZE, SIZE);
  const random = makeRandom(seed * 1231);
  const corners = Array.from({ length: 9 }, (_, i) => ({
    angle: (i / 9) * Math.PI * 2,
    distance: SIZE * (0.34 + random() * 0.14),
  }));

  colours.forEach((colour, layer) => {
    const scale = 1 - layer * 0.27;
    const middle = SIZE / 2 - layer * 15;
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const { angle, distance } of corners) {
      ctx.lineTo(middle + Math.cos(angle) * distance * scale, middle + Math.sin(angle) * distance * scale);
    }
    ctx.fill();
  });
  return ctx.canvas;
}

/** A round cactus with ribs, and a few small ones around it. */
function paintCactus(): HTMLCanvasElement {
  const ctx = makeCanvas(SIZE, SIZE);
  for (const [x, y, radius] of [
    [66, 150, 34],
    [158, 158, 40],
    [160, 62, 28],
    [100, 92, 62],
  ]) {
    ctx.fillStyle = "#3f6b45";
    disc(ctx, x, y, radius);
    ctx.fillStyle = "#5d8f56";
    disc(ctx, x - radius * 0.1, y - radius * 0.1, radius * 0.84);
    ctx.strokeStyle = "#3f6b45";
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * radius * 0.86, y + Math.sin(angle) * radius * 0.86);
      ctx.stroke();
    }
    ctx.fillStyle = "#f2a7b0";
    disc(ctx, x, y, radius * 0.2);
  }
  return ctx.canvas;
}

/** Two shipping containers side by side. Each has a dark and a light colour. */
function paintContainer(colours: string[][], upright: boolean): HTMLCanvasElement {
  const ctx = makeCanvas(SIZE, SIZE);
  if (upright) {
    ctx.translate(SIZE, 0);
    ctx.rotate(Math.PI / 2);
  }
  colours.forEach(([dark, light], index) => {
    const top = 24 + index * 90;
    ctx.fillStyle = dark;
    ctx.fillRect(4, top, 212, 82);
    // Ribs across the roof.
    ctx.fillStyle = light;
    for (let x = 12; x < 206; x += 14) {
      ctx.fillRect(x, top + 7, 8, 68);
    }
  });
  return ctx.canvas;
}

/** A pine tree: stars on top of each other, each with snow on its sunny side. */
function paintPine(colour: string, seed: number): HTMLCanvasElement {
  const ctx = makeCanvas(SIZE, SIZE);
  const random = makeRandom(seed * 733);
  for (const size of [0.48, 0.36, 0.24, 0.13]) {
    const turn = random() * Math.PI;
    ctx.fillStyle = colour;
    star(ctx, SIZE / 2, SIZE / 2, SIZE * size, turn);
    ctx.fillStyle = "#e6eef6";
    star(ctx, SIZE / 2 - 5, SIZE / 2 - 5, SIZE * size * 0.72, turn);
  }
  return ctx.canvas;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, turn: number): void {
  const points = 11;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    // Every second corner lies further inside.
    const distance = i % 2 === 0 ? radius : radius * 0.66;
    const angle = turn + (i / (points * 2)) * Math.PI * 2;
    ctx.lineTo(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
  }
  ctx.fill();
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
