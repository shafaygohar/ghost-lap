import { CHECKPOINT } from "../config";
import type { Gate } from "../simulation/track";

export const NEXT_COLOUR = "#ffd23f";
const OTHER_COLOUR = "rgba(255, 255, 255, 0.25)";

/**
 * Draws every checkpoint as a line with a post at each end.
 * The posts stand exactly where the checkpoint ends, so passing between them counts.
 * The next one is bright. A missed one stays bright, so the driver can see the mistake.
 */
export function drawCheckpoints(ctx: CanvasRenderingContext2D, gates: Gate[], next: number): void {
  gates.forEach((gate, index) => {
    const colour = index === next ? NEXT_COLOUR : OTHER_COLOUR;

    ctx.save();
    // From here x points along the road and y points across it.
    ctx.transform(gate.forwardX, gate.forwardY, -gate.forwardY, gate.forwardX, gate.x, gate.y);

    ctx.strokeStyle = colour;
    ctx.lineWidth = CHECKPOINT.lineWidth;
    ctx.beginPath();
    ctx.moveTo(0, -gate.halfWidth);
    ctx.lineTo(0, gate.halfWidth);
    ctx.stroke();

    ctx.fillStyle = colour;
    for (const end of [-gate.halfWidth, gate.halfWidth]) {
      ctx.beginPath();
      ctx.arc(0, end, CHECKPOINT.postRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}
