import { steerDirection } from "../simulation/steering";
import type { CarInput } from "../simulation/types";

const TEXT_COLOUR = "#f2f2f2";

/** Temporary: shows the current input as text. Step 9 replaces this. */
export function drawInputText(ctx: CanvasRenderingContext2D, input: CarInput): void {
  const lines = [
    `Accelerate: ${input.accelerate ? "ON" : "-"}`,
    `Brake: ${input.brake ? "ON" : "-"}`,
    `Handbrake: ${input.handbrake ? "ON" : "-"}`,
    `Steering: ${steerDirection(input.left, input.right)}`,
  ];

  ctx.fillStyle = TEXT_COLOUR;
  ctx.font = "16px monospace";
  lines.forEach((line, index) => {
    ctx.fillText(line, 20, 32 + index * 24);
  });
}
