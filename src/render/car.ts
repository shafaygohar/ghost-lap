import { boostPower } from "@ghost-lap/simulation/boost";
import { clamp } from "@ghost-lap/simulation/math";
import type { CarState } from "@ghost-lap/simulation/types";
import { CAR, WORLD } from "../config";
import { sidewaysSpeed } from "./hud";
import type { CarStyle } from "./carStyles";
import { drawBeam, paintBeam } from "./light";
import { makeCanvas } from "./paint";
import { PALETTE } from "./palette";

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
  private readonly shadow: HTMLCanvasElement;
  private readonly sunnyEdge: HTMLCanvasElement;
  private readonly darkEdge: HTMLCanvasElement;
  private readonly body: HTMLCanvasElement;
  private readonly cabin: HTMLCanvasElement;
  private readonly wing: HTMLCanvasElement;
  private readonly beam = paintBeam("#ffe9b0");
  /** x of the rear end of the body. Lights and flames start there. */
  private readonly tail: number;

  constructor(style: CarStyle) {
    this.shadow = paint((ctx) => fillOutline(ctx, style, PALETTE.dark));
    this.sunnyEdge = paint((ctx) => fillOutline(ctx, style, style.bodyLight));
    this.darkEdge = paint((ctx) => fillOutline(ctx, style, style.bodyDark));
    this.body = paint((ctx) => paintBody(ctx, style));
    this.cabin = paint((ctx) => paintCabin(ctx, style));
    this.wing = paint((ctx) => paintWing(ctx, style));
    this.tail = tailOf(style);
  }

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
      ctx.globalAlpha = 0.4;
      drawBeam(ctx, this.beam);
      ctx.restore();
    }

    ctx.globalAlpha = 0.5;
    this.drawPart(ctx, this.shadow, car.heading, 0.85 * sunX, 0.85 * sunY);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.rotate(car.heading);
    if (car.boost > 0) {
      drawFlames(ctx, this.tail, car.boost);
    }
    drawWheels(ctx, look.steer);
    ctx.restore();

    // The sun stays in the same place while the car turns, so the bright edge moves around it.
    this.drawPart(ctx, this.darkEdge, car.heading, 0.07 * sunX, 0.07 * sunY);
    this.drawPart(ctx, this.sunnyEdge, car.heading, -0.07 * sunX, -0.07 * sunY);
    this.drawPart(ctx, this.body, car.heading, 0, 0);

    ctx.rotate(car.heading);
    drawTailLights(ctx, this.tail, look);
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

function tailOf(style: CarStyle): number {
  return style.outline[style.outline.length - 1][0];
}

/** Draws a smooth closed line around the whole car. */
function traceOutline(ctx: CanvasRenderingContext2D, { outline }: CarStyle): void {
  const leftHalf = outline
    .slice(1, -1)
    .reverse()
    .map(([x, y]) => [x, -y]);
  const points = [...outline, ...leftHalf];

  // Each curve ends halfway to the next point, which rounds every corner.
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  });
  ctx.closePath();
}

function fillOutline(ctx: CanvasRenderingContext2D, style: CarStyle, colour: string): void {
  ctx.fillStyle = colour;
  traceOutline(ctx, style);
  ctx.fill();
}

/** Paints the lower body: everything except the wheels, cabin and wing. */
function paintBody(ctx: CanvasRenderingContext2D, style: CarStyle): void {
  const nose = style.outline[0][0];
  const tail = tailOf(style);

  // The black front lip sticks out under the nose.
  ctx.fillStyle = CARBON;
  fillShape(ctx, nose - 0.46, -style.lipReach, 0.56, style.lipReach * 2, 0.24);
  // Two exhaust pipes at the back.
  for (const y of [-0.42, 0.24]) {
    fillShape(ctx, tail - 0.16, y, 0.3, 0.18, 0.06);
  }

  fillOutline(ctx, style, style.body);

  // Everything until restore stays inside the outline.
  ctx.save();
  traceOutline(ctx, style);
  ctx.clip();

  // The sides curve down, so they get darker towards the edge.
  // The last two digits of these colours say how solid they are: 8c is about half.
  const sides = ctx.createLinearGradient(0, -1.17, 0, 1.17);
  sides.addColorStop(0, `${style.shade}8c`);
  sides.addColorStop(0.22, `${style.shade}00`);
  sides.addColorStop(0.78, `${style.shade}00`);
  sides.addColorStop(1, `${style.shade}8c`);
  ctx.fillStyle = sides;
  ctx.fillRect(-3, -1.3, 6, 2.6);

  for (const { y, width, colour } of style.stripes) {
    ctx.fillStyle = colour;
    ctx.fillRect(-3, y, 6, width);
  }

  // Black tail panel.
  ctx.fillStyle = CARBON;
  ctx.fillRect(tail - 0.12, -1.3, 0.26, 2.6);
  ctx.restore();

  // Air vents in the bonnet and slats behind the rear window.
  ctx.fillStyle = CARBON;
  for (const side of [-1, 1]) {
    fillSlanted(ctx, 1.12, side * 0.42, 0.5, side * 0.2);
  }
  for (const x of [tail + 0.86, tail + 0.66, tail + 0.46]) {
    fillShape(ctx, x, -0.5, 0.09, 1, 0.04);
  }

  // Slim headlights that follow the front corners.
  ctx.fillStyle = CARBON;
  for (const side of [-1, 1]) {
    fillSlanted(ctx, style.headlight.x, side * style.headlight.y, 0.46, side * -0.3);
  }
  ctx.fillStyle = HEADLIGHT;
  for (const side of [-1, 1]) {
    fillSlanted(ctx, style.headlight.x + 0.08, side * (style.headlight.y - 0.06), 0.34, side * -0.2);
  }
}

/** Paints the windows and the roof with the ghost badge. */
function paintCabin(ctx: CanvasRenderingContext2D, { body, bodyDark, cabin }: CarStyle): void {
  ctx.translate(cabin.move, 0);
  ctx.scale(cabin.length, cabin.width);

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

  ctx.fillStyle = bodyDark;
  fillShape(ctx, -0.98, -0.62, 1.24, 1.24, 0.26);
  ctx.fillStyle = body;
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

function paintWing(ctx: CanvasRenderingContext2D, { wing, bodyDark, bodyLight }: CarStyle): void {
  if (wing.kind === "fin") {
    // A thin fin from the cabin to the tail, with its own small shadow.
    ctx.fillStyle = "rgba(20, 10, 10, 0.35)";
    fillShape(ctx, -2.7, 0, 1.5, 0.2, 0.08);
    ctx.fillStyle = bodyDark;
    fillShape(ctx, -2.8, -0.08, 1.6, 0.16, 0.08);
    ctx.fillStyle = bodyLight;
    fillShape(ctx, -2.76, -0.08, 1.5, 0.06, 0.03);
    return;
  }

  // A big wing with an end plate on each side.
  const { x, reach } = wing;
  ctx.fillStyle = "rgba(20, 10, 10, 0.35)";
  fillShape(ctx, x + 0.12, 0.02 - reach, 0.56, reach * 2 - 0.04, 0.08);
  ctx.fillStyle = PALETTE.dark;
  fillShape(ctx, x, -reach, 0.5, reach * 2, 0.08);
  ctx.fillStyle = "#2f5f6b";
  fillShape(ctx, x + 0.36, 0.08 - reach, 0.1, reach * 2 - 0.16, 0.04);
  ctx.fillStyle = PALETTE.cream;
  for (const y of [-reach - 0.06, reach - 0.06]) {
    fillShape(ctx, x - 0.06, y, 0.66, 0.12, 0.04);
  }
}

/** Two blue flames from the exhaust. They get shorter when the boost fades. */
function drawFlames(ctx: CanvasRenderingContext2D, tail: number, stepsLeft: number): void {
  // stepsLeft changes all the time, so this wave makes the flames flicker.
  const length = (1.9 + Math.sin(stepsLeft * 2.3) * 0.4) * boostPower(stepsLeft);
  for (const y of [-0.33, 0.33]) {
    for (const [colour, size] of [
      [PALETTE.boost, 1],
      ["#ffffff", 0.55],
    ] as const) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(tail, y - 0.24 * size);
      ctx.quadraticCurveTo(tail - length * 0.5 * size, y - 0.24 * size, tail - 0.1 - length * size, y);
      ctx.quadraticCurveTo(tail - length * 0.5 * size, y + 0.24 * size, tail, y + 0.24 * size);
      ctx.fill();
    }
  }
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

function drawTailLights(ctx: CanvasRenderingContext2D, tail: number, { braking, lightsOn }: CarLook): void {
  if (braking && lightsOn) {
    // A red glow on the road behind the car.
    const glow = ctx.createRadialGradient(tail - 0.22, 0, 0.2, tail - 0.22, 0, 2);
    glow.addColorStop(0, "rgba(255, 59, 48, 0.55)");
    glow.addColorStop(1, "rgba(255, 59, 48, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(tail - 2.22, -2, 2.2, 4);
  }
  ctx.fillStyle = braking ? BRAKE_LIGHT : TAIL_LIGHT;
  fillShape(ctx, tail - 0.24, -0.98, 0.18, 0.5, 0.05);
  fillShape(ctx, tail - 0.24, 0.48, 0.18, 0.5, 0.05);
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
