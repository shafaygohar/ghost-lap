import { BOOST } from "@ghost-lap/simulation/config";
import type { Gate } from "@ghost-lap/simulation/track";
import { PALETTE } from "./palette";

const ARROWS = 3;

/** Draws the boost pads: dark plates with arrows that light up one after another. */
export function drawBoostPads(ctx: CanvasRenderingContext2D, pads: Gate[]): void {
  const length = BOOST.padLength;
  const width = BOOST.padWidth;
  const seconds = performance.now() / 1000;

  for (const pad of pads) {
    ctx.save();
    // From here x points along the road and y points across it.
    ctx.transform(pad.forwardX, pad.forwardY, -pad.forwardY, pad.forwardX, pad.x, pad.y);
    ctx.fillStyle = PALETTE.dark;
    ctx.beginPath();
    ctx.roundRect(-length / 2, -width / 2, length, width, 0.5);
    ctx.fill();
    ctx.strokeStyle = PALETTE.boost;
    ctx.lineWidth = 0.16;
    ctx.stroke();

    ctx.fillStyle = PALETTE.boost;
    for (let i = 0; i < ARROWS; i++) {
      // The light runs forwards: each arrow is brightest a moment after the one behind it.
      const turn = (seconds * 1.6 - i / ARROWS) % 1;
      ctx.globalAlpha = 1 - 0.65 * turn;
      drawArrow(ctx, -length / 2 + 0.9 + i * 2.3, width / 2 - 0.55);
    }
    ctx.restore();
  }
}

/** A thick arrow without a tail, pointing forwards. x is its back end. */
function drawArrow(ctx: CanvasRenderingContext2D, x: number, reach: number): void {
  const thickness = 0.85;
  const point = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, -reach);
  ctx.lineTo(x + thickness, -reach);
  ctx.lineTo(x + thickness + point, 0);
  ctx.lineTo(x + thickness, reach);
  ctx.lineTo(x, reach);
  ctx.lineTo(x + point, 0);
  ctx.fill();
}
