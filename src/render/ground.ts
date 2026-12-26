import { WORLD } from "../config";
import { firstGridLine, type ViewArea } from "./grid";
import { makeSpeckles } from "./paint";
import { PALETTE } from "./palette";

/** The grass texture. Create it once. */
export function makeGrass(ctx: CanvasRenderingContext2D): CanvasPattern {
  const blades = ["rgba(255, 226, 130, 0.20)", "rgba(40, 60, 25, 0.20)", "rgba(190, 110, 40, 0.22)"];
  return makeSpeckles(ctx, blades, 5200, 5);
}

/** Draws endless grass, with mown stripes that make speed easy to see. */
export function drawGround(ctx: CanvasRenderingContext2D, view: ViewArea, grass: CanvasPattern): void {
  const width = view.right - view.left;
  const height = view.bottom - view.top;
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(view.left, view.top, width, height);

  // One stripe is painted, the next is left out. Start one stripe above the screen.
  const spacing = WORLD.stripeWidth * 2;
  ctx.fillStyle = PALETTE.grassStripe;
  for (let y = firstGridLine(view.top, spacing) - spacing; y < view.bottom; y += spacing) {
    ctx.fillRect(view.left, y, width, WORLD.stripeWidth);
  }

  ctx.fillStyle = grass;
  ctx.fillRect(view.left, view.top, width, height);
}
