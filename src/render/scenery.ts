import { VIEW, WORLD } from "../config";
import type { Track } from "../simulation/track";
import type { Point } from "../simulation/types";
import type { ViewArea } from "./grid";
import { makeCanvas, makeRandom } from "./paint";
import { PALETTE } from "./palette";

/** Three shades per tree: dark leaves, normal leaves and sunlit leaves. */
const TREE_COLOURS = [
  ["#7d3a1e", "#b4532a", "#dd8145"],
  ["#96681c", "#d09a30", "#f0c65c"],
  ["#3b4a22", "#586b30", "#86963f"],
  ["#4a4f22", "#717332", "#a59a45"],
];
const CROWD_COLOURS = ["#f7ead0", "#ff6b35", "#ffd23f", "#4f9aa3", "#c23b2a", "#1d4a57"];

export interface Tree extends Point {
  radius: number;
  /** Which picture to use. */
  kind: number;
}

/** Chooses places for trees: in groups, and always clear of the road. */
export function placeTrees(track: Track): Tree[] {
  const random = makeRandom(WORLD.treeSeed);
  const xs = track.centreLine.map((point) => point.x);
  const ys = track.centreLine.map((point) => point.y);
  const trees: Tree[] = [];

  for (let x = Math.min(...xs) - WORLD.treeBorder; x < Math.max(...xs) + WORLD.treeBorder; x += WORLD.treeSpacing) {
    for (let y = Math.min(...ys) - WORLD.treeBorder; y < Math.max(...ys) + WORLD.treeBorder; y += WORLD.treeSpacing) {
      const tree = {
        x: x + random() * WORLD.treeSpacing,
        y: y + random() * WORLD.treeSpacing,
        radius: 2.4 + random() * 2.6,
        kind: Math.floor(random() * TREE_COLOURS.length),
      };
      // Two slow waves make some areas a forest and leave others open.
      const forest = Math.sin(tree.x / 23) + Math.sin(tree.y / 31 + tree.x / 60);
      const room = track.roadWidth / 2 + WORLD.treeGap + tree.radius;
      if (forest + random() * 2 > 1 && distanceToRoad(track, tree) > room && !isNear(tree, standPlace(track), 24)) {
        trees.push(tree);
      }
    }
  }
  return trees;
}

export function distanceToRoad(track: Track, place: Point): number {
  return Math.min(...track.centreLine.map((point) => Math.hypot(point.x - place.x, point.y - place.y)));
}

function isNear(a: Point, b: Point, metres: number): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < metres;
}

/** The grandstand is on the left side of the start line. */
function standPlace(track: Track): Point {
  const { x, y, forwardX, forwardY } = track.finishLine;
  return { x: x + forwardY * WORLD.standDistance, y: y - forwardX * WORLD.standDistance };
}

/** Trees and the grandstand. Their pictures are painted once. */
export class Scenery {
  private readonly trees: Tree[];
  private readonly treePictures: HTMLCanvasElement[];
  private readonly treeShadow: HTMLCanvasElement;
  private readonly stand: Point & { angle: number };
  private readonly standPicture: HTMLCanvasElement;

  constructor(track: Track) {
    this.trees = placeTrees(track);
    this.treePictures = TREE_COLOURS.map((colours, index) => paintTree(colours, index + 1));
    this.treeShadow = paintTree([PALETTE.dark, PALETTE.dark, PALETTE.dark], 1);
    const { forwardX, forwardY } = track.finishLine;
    this.stand = { ...standPlace(track), angle: Math.atan2(forwardY, forwardX) };
    this.standPicture = paintStand();
  }

  /** Everything that lies on the ground: the car drives over it. */
  drawBelowCar(ctx: CanvasRenderingContext2D, view: ViewArea): void {
    ctx.save();
    ctx.globalAlpha = 0.42;
    for (const tree of this.trees) {
      // A taller tree throws a longer shadow.
      const x = tree.x + tree.radius * WORLD.sunX;
      const y = tree.y + tree.radius * WORLD.sunY;
      drawPicture(ctx, this.treeShadow, x, y, tree.radius, view);
    }
    ctx.restore();
    this.drawStand(ctx);
  }

  /** Treetops. They move a little faster than the ground, which makes them look tall. */
  drawAboveCar(ctx: CanvasRenderingContext2D, view: ViewArea, centre: Point): void {
    for (const tree of this.trees) {
      const x = tree.x + (tree.x - centre.x) * WORLD.treeDepth;
      const y = tree.y + (tree.y - centre.y) * WORLD.treeDepth;
      drawPicture(ctx, this.treePictures[tree.kind], x, y, tree.radius, view);
    }
  }

  private drawStand(ctx: CanvasRenderingContext2D): void {
    const { x, y, angle } = this.stand;
    const [length, depth] = [WORLD.standLength, WORLD.standDepth];
    ctx.save();
    ctx.translate(x + 3 * WORLD.sunX, y + 3 * WORLD.sunY);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(-length / 2, -depth / 2, length, depth);
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(this.standPicture, -length / 2, -depth / 2, length, depth);
    ctx.restore();
  }
}

/** Draws a round picture with its middle at x, y, but only if it is on screen. */
function drawPicture(
  ctx: CanvasRenderingContext2D,
  picture: HTMLCanvasElement,
  x: number,
  y: number,
  radius: number,
  view: ViewArea,
): void {
  if (x + radius > view.left && x - radius < view.right && y + radius > view.top && y - radius < view.bottom) {
    ctx.drawImage(picture, x - radius, y - radius, radius * 2, radius * 2);
  }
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

/** Paints rows of spectators. The bottom edge of the picture faces the track. */
function paintStand(): HTMLCanvasElement {
  const scale = VIEW.pixelsPerMetre * 2;
  const [length, depth] = [WORLD.standLength, WORLD.standDepth];
  const ctx = makeCanvas(length * scale, depth * scale);
  const random = makeRandom(4242);
  ctx.scale(scale, scale);

  ctx.fillStyle = PALETTE.dark;
  ctx.fillRect(0, 0, length, depth);
  for (let row = 2.6; row < depth - 0.6; row += 1) {
    ctx.fillStyle = "#c9bfa8";
    ctx.fillRect(0.4, row, length - 0.8, 0.72);
    for (let seat = 0.8; seat < length - 0.8; seat += 0.62) {
      if (random() < 0.8) {
        ctx.fillStyle = CROWD_COLOURS[Math.floor(random() * CROWD_COLOURS.length)];
        ctx.beginPath();
        ctx.arc(seat, row + 0.3 + random() * 0.12, 0.23, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // The roof covers the back rows and is painted in wide stripes.
  for (let x = 0; x < length; x += 3) {
    ctx.fillStyle = (x / 3) % 2 === 0 ? PALETTE.cream : PALETTE.car;
    ctx.fillRect(x, 0, 3, 2.4);
  }
  ctx.fillStyle = "rgba(14, 40, 52, 0.35)";
  ctx.fillRect(0, 2.4, length, 0.9);
  return ctx.canvas;
}
