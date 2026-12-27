import type { Track } from "@ghost-lap/simulation/track";
import type { Point } from "@ghost-lap/simulation/types";
import { VIEW, WORLD } from "../config";
import type { ViewArea } from "./grid";
import { makeCanvas, makeRandom } from "./paint";
import { PALETTE } from "./palette";
import type { PropPictures } from "./props";
import type { Planting, Theme } from "./themes";

const CROWD_COLOURS = ["#f7ead0", "#ff6b35", "#ffd23f", "#4f9aa3", "#c23b2a", "#1d4a57"];

/** A tree, rock or container. */
export interface Prop extends Point {
  radius: number;
  /** Which picture to use. */
  kind: number;
}

/** Chooses places for things like trees: in groups, and always clear of the road. */
export function placeProps(track: Track, planting: Planting, kinds: number): Prop[] {
  const random = makeRandom(WORLD.treeSeed);
  const xs = track.centreLine.map((point) => point.x);
  const ys = track.centreLine.map((point) => point.y);
  const { spacing, jitter, minRadius, extraRadius, density } = planting;
  const props: Prop[] = [];

  for (let x = Math.min(...xs) - WORLD.treeBorder; x < Math.max(...xs) + WORLD.treeBorder; x += spacing) {
    for (let y = Math.min(...ys) - WORLD.treeBorder; y < Math.max(...ys) + WORLD.treeBorder; y += spacing) {
      const prop = {
        x: x + random() * spacing * jitter,
        y: y + random() * spacing * jitter,
        radius: minRadius + random() * extraRadius,
        kind: Math.floor(random() * kinds),
      };
      // Two slow waves make some areas a forest and leave others open.
      const forest = Math.sin(prop.x / 23) + Math.sin(prop.y / 31 + prop.x / 60);
      const room = track.roadWidth / 2 + WORLD.treeGap + prop.radius;
      const wanted = forest + density + random() * 2 > 1;
      if (wanted && distanceToRoad(track, prop) > room && !isNear(prop, standPlace(track), 24)) {
        props.push(prop);
      }
    }
  }
  return props;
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

/** Everything around the track. The pictures are painted once. */
export class Scenery {
  private readonly props: Prop[];
  private readonly pictures: PropPictures;
  private readonly stand: Point & { angle: number };
  private readonly standPicture: HTMLCanvasElement;

  constructor(track: Track, theme: Theme) {
    this.pictures = theme.paintProps();
    this.props = placeProps(track, theme.planting, this.pictures.pictures.length);
    const { forwardX, forwardY } = track.finishLine;
    this.stand = { ...standPlace(track), angle: Math.atan2(forwardY, forwardX) };
    this.standPicture = paintStand();
  }

  /** Everything that lies on the ground: the car drives over it. */
  drawBelowCar(ctx: CanvasRenderingContext2D, view: ViewArea): void {
    ctx.save();
    ctx.globalAlpha = 0.42;
    for (const { x, y, radius, kind } of this.props) {
      // A taller tree throws a longer shadow.
      const shadowX = x + radius * WORLD.sunX;
      const shadowY = y + radius * WORLD.sunY;
      drawPicture(ctx, this.pictures.shadows[kind], shadowX, shadowY, radius, view);
    }
    ctx.restore();
    this.drawStand(ctx);
  }

  /** Treetops. They move a little faster than the ground, which makes them look tall. */
  drawAboveCar(ctx: CanvasRenderingContext2D, view: ViewArea, centre: Point): void {
    for (const { x, y, radius, kind } of this.props) {
      const topX = x + (x - centre.x) * WORLD.treeDepth;
      const topY = y + (y - centre.y) * WORLD.treeDepth;
      drawPicture(ctx, this.pictures.pictures[kind], topX, topY, radius, view);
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
