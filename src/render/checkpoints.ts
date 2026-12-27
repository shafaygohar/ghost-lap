import type { Gate } from "@ghost-lap/simulation/track";
import { CHECKPOINT, WORLD } from "../config";
import { PALETTE } from "./palette";

const OTHER_COLOUR = "rgba(247, 234, 208, 0.22)";

/**
 * Draws every checkpoint as a line with a post at each end.
 * The posts stand exactly where the checkpoint ends, so passing between them counts.
 * The next one is bright. A missed one stays bright, so the driver can see the mistake.
 */
export function drawCheckpoints(ctx: CanvasRenderingContext2D, gates: Gate[], next: number): void {
  gates.forEach((gate, index) => {
    const isNext = index === next;
    const colour = isNext ? PALETTE.nextCheckpoint : OTHER_COLOUR;
    // The two ends of the line. (-forwardY, forwardX) points to the right side of the road.
    const ends = [-gate.halfWidth, gate.halfWidth].map((reach) => ({
      x: gate.x - gate.forwardY * reach,
      y: gate.y + gate.forwardX * reach,
    }));

    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.moveTo(ends[0].x, ends[0].y);
    ctx.lineTo(ends[1].x, ends[1].y);
    if (isNext) {
      // A wide, faint line under the thin one looks like a glow.
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = CHECKPOINT.lineWidth * 4;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = CHECKPOINT.lineWidth;
    ctx.stroke();

    const radius = CHECKPOINT.postRadius;
    for (const { x, y } of ends) {
      drawDisc(ctx, x + WORLD.sunX, y + WORLD.sunY, radius, PALETTE.shadow);
      drawDisc(ctx, x, y, radius, PALETTE.dark);
      drawDisc(ctx, x, y, radius * 0.72, isNext ? PALETTE.nextCheckpoint : PALETTE.cream);
    }
  });
}

export function drawDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colour: string,
): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
