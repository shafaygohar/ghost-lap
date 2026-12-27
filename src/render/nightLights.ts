import { boostPower } from "@ghost-lap/simulation/boost";
import type { Gate, Track } from "@ghost-lap/simulation/track";
import type { CarState, Point } from "@ghost-lap/simulation/types";
import { GHOST, NIGHT } from "../config";
import type { CarLook } from "./car";
import { drawDisc } from "./checkpoints";
import type { ViewArea } from "./grid";
import { drawBeam, paintBeam, paintGlow } from "./light";
import { makeCanvas } from "./paint";
import { PALETTE } from "./palette";
import { distanceToRoad } from "./scenery";
import type { NightTheme } from "./themes";

interface Lamp extends Point {
  /** Index of its colour. */
  colour: number;
  /** Middle of the light on the ground, a bit closer to the road than the lamp itself. */
  lightX: number;
  lightY: number;
}

/**
 * Makes it night. A dark sheet covers the whole screen, and every light
 * rubs a soft hole into it. Then the lamps add their own colour.
 */
export class NightLights {
  private readonly theme: NightTheme;
  private readonly lamps: Lamp[];
  private readonly lampGlows: HTMLCanvasElement[];
  private readonly hole = paintGlow("#ffffff");
  private readonly beam = paintBeam("#ffffff");
  private readonly redGlow = paintGlow("#ff3020");
  private readonly yellowGlow = paintGlow(PALETTE.nextCheckpoint);
  private readonly boostGlow = paintGlow(PALETTE.boost);
  private readonly boostPads: Gate[];
  private readonly sheet = makeCanvas(1, 1);

  constructor(track: Track, theme: NightTheme) {
    this.theme = theme;
    this.lamps = placeLamps(track, theme.lampColours.length);
    this.lampGlows = theme.lampColours.map(paintGlow);
    this.boostPads = track.boostPads;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    view: ViewArea,
    car: CarState,
    look: CarLook,
    ghost: Point | null,
    nextGate: Gate | undefined,
  ): void {
    const radius = NIGHT.lampRadius;
    const lamps = this.lamps.filter(
      ({ x, y }) =>
        x > view.left - radius && x < view.right + radius && y > view.top - radius && y < view.bottom + radius,
    );

    this.paintSheet(ctx, view, car, look, ghost, lamps, nextGate);
    ctx.drawImage(this.sheet.canvas, view.left, view.top, view.right - view.left, view.bottom - view.top);

    // "lighter" adds colours together, like real light does.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = NIGHT.lampColour;
    for (const lamp of lamps) {
      drawGlow(ctx, this.lampGlows[lamp.colour], lamp.lightX, lamp.lightY, radius);
      drawGlow(ctx, this.lampGlows[lamp.colour], lamp.x, lamp.y, 3);
    }
    if (nextGate !== undefined) {
      drawGlow(ctx, this.yellowGlow, nextGate.x, nextGate.y, nextGate.halfWidth * 1.2);
    }
    for (const pad of this.boostPads) {
      drawGlow(ctx, this.boostGlow, pad.x, pad.y, 9);
    }
    if (car.boost > 0) {
      const x = car.x - Math.cos(car.heading) * 4;
      const y = car.y - Math.sin(car.heading) * 4;
      ctx.globalAlpha = boostPower(car.boost);
      drawGlow(ctx, this.boostGlow, x, y, 4);
    }
    if (look.lightsOn) {
      ctx.globalAlpha = look.braking ? 0.9 : 0.3;
      const x = car.x - Math.cos(car.heading) * 3;
      const y = car.y - Math.sin(car.heading) * 3;
      drawGlow(ctx, this.redGlow, x, y, look.braking ? 5 : 3);
    }
    ctx.restore();

    for (const lamp of lamps) {
      drawDisc(ctx, lamp.x, lamp.y, 0.55, PALETTE.dark);
      drawDisc(ctx, lamp.x, lamp.y, 0.36, "#fffbe8");
    }
  }

  /** Paints the darkness with its holes on a small hidden canvas. */
  private paintSheet(
    ctx: CanvasRenderingContext2D,
    view: ViewArea,
    car: CarState,
    look: CarLook,
    ghost: Point | null,
    lamps: Lamp[],
    nextGate: Gate | undefined,
  ): void {
    const { sheet } = this;
    const width = Math.ceil(ctx.canvas.width / NIGHT.shrink);
    const height = Math.ceil(ctx.canvas.height / NIGHT.shrink);
    if (sheet.canvas.width !== width || sheet.canvas.height !== height) {
      sheet.canvas.width = width;
      sheet.canvas.height = height;
    }

    sheet.save();
    // "copy" replaces the old picture instead of painting on top of it.
    sheet.globalCompositeOperation = "copy";
    sheet.fillStyle = this.theme.darkness;
    sheet.fillRect(0, 0, width, height);

    // "destination-out" rubs out, like an eraser.
    sheet.globalCompositeOperation = "destination-out";
    sheet.scale(width / (view.right - view.left), height / (view.bottom - view.top));
    sheet.translate(-view.left, -view.top);
    for (const lamp of lamps) {
      drawGlow(sheet, this.hole, lamp.lightX, lamp.lightY, NIGHT.lampRadius);
    }
    if (nextGate !== undefined) {
      drawGlow(sheet, this.hole, nextGate.x, nextGate.y, nextGate.halfWidth * 1.6);
    }
    for (const pad of this.boostPads) {
      drawGlow(sheet, this.hole, pad.x, pad.y, 11);
    }
    if (ghost !== null) {
      drawGlow(sheet, this.hole, ghost.x, ghost.y, GHOST.lightRadius);
    }
    drawGlow(sheet, this.hole, car.x, car.y, 8);
    if (look.lightsOn) {
      sheet.translate(car.x, car.y);
      sheet.rotate(car.heading);
      drawBeam(sheet, this.beam);
      drawBeam(sheet, this.beam);
    }
    sheet.restore();
  }
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  glow: HTMLCanvasElement,
  x: number,
  y: number,
  radius: number,
): void {
  ctx.drawImage(glow, x - radius, y - radius, radius * 2, radius * 2);
}

/** Puts lamps beside the road, one on the left, the next one on the right. */
function placeLamps(track: Track, colourCount: number): Lamp[] {
  const line = track.centreLine;
  const reach = track.roadWidth / 2 + NIGHT.lampGap;
  const lamps: Lamp[] = [];
  let sinceLast = NIGHT.lampSpacing / 2;

  for (let i = 0; i < line.length; i++) {
    const next = line[(i + 1) % line.length];
    const stepX = next.x - line[i].x;
    const stepY = next.y - line[i].y;
    const length = Math.hypot(stepX, stepY);
    sinceLast += length;
    if (sinceLast < NIGHT.lampSpacing) {
      continue;
    }

    // (-stepY, stepX) points to the right side of the road.
    const side = lamps.length % 2 === 0 ? -1 : 1;
    const sideX = (-stepY / length) * side;
    const sideY = (stepX / length) * side;
    const x = line[i].x + sideX * reach;
    const y = line[i].y + sideY * reach;
    // Inside a tight corner the lamp could end up on another part of the road.
    if (distanceToRoad(track, { x, y }) > track.roadWidth / 2 + 2) {
      const lightX = x - sideX * 7;
      const lightY = y - sideY * 7;
      lamps.push({ x, y, lightX, lightY, colour: lamps.length % colourCount });
      sinceLast = 0;
    }
  }
  return lamps;
}
