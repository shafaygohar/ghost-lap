import { CAR, WORLD } from "../config";
import { clamp } from "../simulation/math";
import type { CarState } from "../simulation/types";
import { sidewaysSpeed } from "./hud";
import { makeCanvas } from "./paint";
import { PALETTE } from "./palette";

const BODY_DARK = "#a83a17";
const BODY_LIGHT = "#ffc08f";
const CARBON = "#1b2027";
const GLASS = "#14303b";
const GLASS_SHINE = "rgba(190, 225, 230, 0.55)";
const RIM = "#d9c48f";
const HEADLIGHT = "#fff8d6";
const TAIL_LIGHT = "#8e1f22";
const BRAKE_LIGHT = "#ff3b30";

/** Size of the hidden pictures: the car plus some empty space, in metres. */
const PICTURE_LENGTH = 6;
const PICTURE_WIDTH = 3.4;
const PICTURE_SCALE = 44;

/**
 * Right half of the body outline, from nose to tail, in metres.
 * x points forwards and y to the side. The left half is the mirror image.
 */
const OUTLINE = [
  [2.36, 0],
  [2.34, 0.55],
  [2.12, 0.96],
  [1.72, 1.1], // Front wheel arch.
  [1.1, 1.08],
  [0.6, 0.86], // Narrow waist.
  [-0.3, 0.84],
  [-0.8, 1.08], // Wide rear wheel arch.
  [-1.45, 1.17],
  [-2.02, 1.08],
  [-2.26, 0.82],
  [-2.28, 0],
];

/** What the driver is doing. It changes only how the car looks. */
export interface CarLook {
  /** -1 left, 0 straight, 1 right. */
  steer: number;
  braking: boolean;
  /** Headlight beams and the red glow behind the car. */
  lightsOn: boolean;
}

/** The car. Its parts are painted once, facing right, and then stacked like paper. */
export class CarPicture {
  private readonly shadow = paint((ctx) => fillOutline(ctx, PALETTE.dark));
  private readonly sunnyEdge = paint((ctx) => fillOutline(ctx, BODY_LIGHT));
  private readonly darkEdge = paint((ctx) => fillOutline(ctx, BODY_DARK));
  private readonly body = paint(paintBody);
  private readonly cabin = paint(paintCabin);
  private readonly wing = paint(paintWing);
  private readonly beams = paintBeams();

  draw(ctx: CanvasRenderingContext2D, car: CarState, look: CarLook): void {
    const { sunX, sunY } = WORLD;
    // The upper parts lean towards the side the car slides to, and forwards when braking.
    const lean = clamp(sidewaysSpeed(car) * CAR.leanPerSpeed, -CAR.maxLean, CAR.maxLean);
    const dive = look.braking ? CAR.brakeDive : 0;

    ctx.save();
    ctx.imageSmoothingQuality = "high";
    ctx.translate(car.x, car.y);

    if (look.lightsOn) {
      ctx.save();
      ctx.rotate(car.heading);
      ctx.drawImage(this.beams, 1.9, -4, 15, 8);
      ctx.restore();
    }

    ctx.globalAlpha = 0.5;
    this.drawPart(ctx, this.shadow, car.heading, 0.85 * sunX, 0.85 * sunY);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.rotate(car.heading);
    drawWheels(ctx, look.steer);
    ctx.restore();

    // The sun stays in the same place while the car turns, so the bright edge moves around it.
    this.drawPart(ctx, this.darkEdge, car.heading, 0.07 * sunX, 0.07 * sunY);
    this.drawPart(ctx, this.sunnyEdge, car.heading, -0.07 * sunX, -0.07 * sunY);
    this.drawPart(ctx, this.body, car.heading, 0, 0);

    ctx.rotate(car.heading);
    drawTailLights(ctx, look);
    ctx.translate(dive, lean);
    drawPicture(ctx, this.cabin);
    // The wing is the highest part, so it leans the most.
    ctx.translate(dive, lean * 0.6);
    drawPicture(ctx, this.wing);
    ctx.restore();
  }

  /** Draws one part, moved a little in world directions before it is turned. */
  private drawPart(
    ctx: CanvasRenderingContext2D,
    picture: HTMLCanvasElement,
    heading: number,
    moveX: number,
    moveY: number,
  ): void {
    ctx.save();
    ctx.translate(moveX, moveY);
    ctx.rotate(heading);
    drawPicture(ctx, picture);
    ctx.restore();
  }
}

/** Makes a picture with 0, 0 in its middle, and lets a function paint on it in metres. */
function paint(paintOn: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const ctx = makeCanvas(PICTURE_LENGTH * PICTURE_SCALE, PICTURE_WIDTH * PICTURE_SCALE);
  ctx.scale(PICTURE_SCALE, PICTURE_SCALE);
  ctx.translate(PICTURE_LENGTH / 2, PICTURE_WIDTH / 2);
  paintOn(ctx);
  return ctx.canvas;
}

function drawPicture(ctx: CanvasRenderingContext2D, picture: HTMLCanvasElement): void {
  ctx.drawImage(picture, -PICTURE_LENGTH / 2, -PICTURE_WIDTH / 2, PICTURE_LENGTH, PICTURE_WIDTH);
}

/** Draws a smooth closed line around the whole car. */
function traceOutline(ctx: CanvasRenderingContext2D): void {
  const leftHalf = OUTLINE.slice(1, -1)
    .reverse()
    .map(([x, y]) => [x, -y]);
  const points = [...OUTLINE, ...leftHalf];

  // Each curve ends halfway to the next point, which rounds every corner.
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  });
  ctx.closePath();
}

function fillOutline(ctx: CanvasRenderingContext2D, colour: string): void {
  ctx.fillStyle = colour;
  traceOutline(ctx);
  ctx.fill();
}

/** Paints the lower body: everything except the wheels, cabin and wing. */
function paintBody(ctx: CanvasRenderingContext2D): void {
  // The black front lip sticks out under the nose.
  ctx.fillStyle = CARBON;
  fillShape(ctx, 1.9, -0.98, 0.56, 1.96, 0.24);
  // Two exhaust pipes at the back.
  for (const y of [-0.42, 0.24]) {
    fillShape(ctx, -2.44, y, 0.3, 0.18, 0.06);
  }

  fillOutline(ctx, PALETTE.car);

  // Everything until restore stays inside the outline.
  ctx.save();
  traceOutline(ctx);
  ctx.clip();

  // The sides curve down, so they get darker towards the edge.
  const sides = ctx.createLinearGradient(0, -1.17, 0, 1.17);
  sides.addColorStop(0, "rgba(120, 30, 10, 0.55)");
  sides.addColorStop(0.22, "rgba(120, 30, 10, 0)");
  sides.addColorStop(0.78, "rgba(120, 30, 10, 0)");
  sides.addColorStop(1, "rgba(120, 30, 10, 0.55)");
  ctx.fillStyle = sides;
  ctx.fillRect(-2.4, -1.2, 4.9, 2.4);

  // Off-centre racing stripes, one wide and one thin.
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(-2.4, -0.52, 4.9, 0.42);
  ctx.fillStyle = PALETTE.dark;
  ctx.fillRect(-2.4, -0.02, 4.9, 0.12);

  // Black tail panel.
  ctx.fillStyle = CARBON;
  ctx.fillRect(-2.4, -1.2, 0.26, 2.4);
  ctx.restore();

  // Air vents in the bonnet and slats behind the rear window.
  ctx.fillStyle = CARBON;
  for (const side of [-1, 1]) {
    fillSlanted(ctx, 1.12, side * 0.42, 0.5, side * 0.2);
  }
  for (const x of [-1.42, -1.62, -1.82]) {
    fillShape(ctx, x, -0.5, 0.09, 1, 0.04);
  }

  // Slim headlights that follow the front corners.
  ctx.fillStyle = CARBON;
  for (const side of [-1, 1]) {
    fillSlanted(ctx, 1.82, side * 0.86, 0.46, side * -0.3);
  }
  ctx.fillStyle = HEADLIGHT;
  for (const side of [-1, 1]) {
    fillSlanted(ctx, 1.9, side * 0.8, 0.34, side * -0.2);
  }
}

/** Paints the windows and the roof with the ghost badge. */
function paintCabin(ctx: CanvasRenderingContext2D): void {
  // A dark copy underneath looks like the cabin's own shadow on the body.
  ctx.fillStyle = "rgba(60, 14, 6, 0.4)";
  fillShape(ctx, -1.36, -0.82, 2.22, 1.64, 0.5);

  ctx.fillStyle = GLASS;
  fillShape(ctx, -1.3, -0.75, 2.1, 1.5, 0.46);

  // Light reflecting in the windscreen.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-1.3, -0.75, 2.1, 1.5, 0.46);
  ctx.clip();
  ctx.fillStyle = GLASS_SHINE;
  ctx.beginPath();
  ctx.moveTo(0.3, -0.7);
  ctx.lineTo(0.62, -0.7);
  ctx.lineTo(0.8, 0.05);
  ctx.lineTo(0.48, 0.05);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = BODY_DARK;
  fillShape(ctx, -0.98, -0.62, 1.24, 1.24, 0.26);
  ctx.fillStyle = PALETTE.car;
  fillShape(ctx, -0.94, -0.58, 1.16, 1.16, 0.24);

  // Round badge with a ghost that looks forwards.
  ctx.fillStyle = PALETTE.dark;
  ctx.beginPath();
  ctx.arc(-0.36, 0, 0.5, 0, Math.PI * 2);
  ctx.fill();
  paintGhost(ctx, -0.36, 0);
}

/** A small flying ghost: round head at the front, and a tail that curls in the wind. */
function paintGhost(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.moveTo(0.14, -0.25);
  ctx.bezierCurveTo(0.46, -0.25, 0.46, 0.25, 0.14, 0.25);
  ctx.bezierCurveTo(-0.12, 0.25, -0.2, 0.02, -0.43, 0.2);
  ctx.bezierCurveTo(-0.42, -0.08, -0.16, -0.25, 0.14, -0.25);
  ctx.fill();

  // Narrow, slanted eyes, because this ghost is in a hurry.
  ctx.fillStyle = PALETTE.dark;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(0.19, side * 0.1, 0.085, 0.045, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Paints the big rear wing with its two end plates. */
function paintWing(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "rgba(20, 10, 10, 0.35)";
  fillShape(ctx, -2.3, -1.12, 0.56, 2.24, 0.08);
  ctx.fillStyle = PALETTE.dark;
  fillShape(ctx, -2.42, -1.14, 0.5, 2.28, 0.08);
  ctx.fillStyle = "#2f5f6b";
  fillShape(ctx, -2.06, -1.06, 0.1, 2.12, 0.04);
  ctx.fillStyle = PALETTE.cream;
  for (const y of [-1.2, 1.08]) {
    fillShape(ctx, -2.48, y, 0.66, 0.12, 0.04);
  }
}

/** Soft light in front of the car. */
function paintBeams(): HTMLCanvasElement {
  const ctx = makeCanvas(300, 160);
  const light = ctx.createRadialGradient(0, 80, 0, 0, 80, 290);
  light.addColorStop(0, "rgba(255, 238, 170, 0.09)");
  light.addColorStop(0.4, "rgba(255, 238, 170, 0.05)");
  light.addColorStop(1, "rgba(255, 238, 170, 0)");
  ctx.fillStyle = light;
  // Many thin layers of different widths give the beams soft edges.
  for (const y of [62, 98]) {
    for (let width = 10; width <= 60; width += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y - 4);
      ctx.lineTo(300, y - width);
      ctx.lineTo(300, y + width);
      ctx.lineTo(0, y + 4);
      ctx.fill();
    }
  }
  return ctx.canvas;
}

/** The wheels stick out of the arches. The front ones turn with the steering. */
function drawWheels(ctx: CanvasRenderingContext2D, steer: number): void {
  for (const side of [-1, 1]) {
    drawWheel(ctx, 1.4, side * 0.98, steer * CAR.wheelTurn);
    drawWheel(ctx, -1.42, side * 1.05, 0);
  }
}

function drawWheel(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = CARBON;
  fillShape(ctx, -0.5, -0.24, 1, 0.48, 0.1);
  ctx.fillStyle = RIM;
  ctx.fillRect(-0.24, -0.24, 0.48, 0.48);
  ctx.restore();
}

function drawTailLights(ctx: CanvasRenderingContext2D, { braking, lightsOn }: CarLook): void {
  if (braking && lightsOn) {
    // A red glow on the road behind the car.
    const glow = ctx.createRadialGradient(-2.5, 0, 0.2, -2.5, 0, 2);
    glow.addColorStop(0, "rgba(255, 59, 48, 0.55)");
    glow.addColorStop(1, "rgba(255, 59, 48, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-4.5, -2, 2.2, 4);
  }
  ctx.fillStyle = braking ? BRAKE_LIGHT : TAIL_LIGHT;
  fillShape(ctx, -2.52, -0.98, 0.18, 0.5, 0.05);
  fillShape(ctx, -2.52, 0.48, 0.18, 0.5, 0.05);
}

function fillShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

/** Fills a narrow four-sided shape that starts at x, y and moves sideways as it goes forwards. */
function fillSlanted(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, sideways: number): void {
  const thickness = 0.07;
  ctx.beginPath();
  ctx.moveTo(x, y - thickness);
  ctx.lineTo(x + length, y + sideways - thickness);
  ctx.lineTo(x + length, y + sideways + thickness);
  ctx.lineTo(x, y + thickness);
  ctx.fill();
}
