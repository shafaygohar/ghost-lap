import { WORLD } from "../config";
import { firstGridLine, type ViewArea } from "./grid";
import { makeSpeckles } from "./paint";
import type { Theme } from "./themes";

/** The texture of the ground, such as blades of grass. Create it once. */
export function makeGroundTexture(ctx: CanvasRenderingContext2D, theme: Theme): CanvasPattern {
  return makeSpeckles(ctx, theme.groundSpeckles, 5200, theme.speckleLength);
}

/** Draws endless ground, with stripes that make speed easy to see. */
export function drawGround(
  ctx: CanvasRenderingContext2D,
  view: ViewArea,
  theme: Theme,
  texture: CanvasPattern,
): void {
  const width = view.right - view.left;
  const height = view.bottom - view.top;
  ctx.fillStyle = theme.ground;
  ctx.fillRect(view.left, view.top, width, height);

  // One stripe is painted, the next is left out. Start one stripe above the screen.
  const spacing = WORLD.stripeWidth * 2;
  ctx.fillStyle = theme.groundStripe;
  for (let y = firstGridLine(view.top, spacing) - spacing; y < view.bottom; y += spacing) {
    ctx.fillRect(view.left, y, width, WORLD.stripeWidth);
  }

  ctx.fillStyle = texture;
  ctx.fillRect(view.left, view.top, width, height);
}
