import { CAR } from "../config";
import type { CarState } from "../simulation/types";

const BODY_COLOUR = "#ff6b35";
const STRIPE_COLOUR = "#fff3e0";
const GLASS_COLOUR = "#1b2a38";
const TYRE_COLOUR = "#0d0e10";
const HEADLIGHT_COLOUR = "#fff2a8";
const TAIL_LIGHT_COLOUR = "#d7263d";

/** Draws the car. All shapes assume it faces right, then the canvas is rotated. */
export function drawCar(ctx: CanvasRenderingContext2D, car: CarState): void {
  const front = CAR.length / 2;
  const back = -front;
  const side = CAR.width / 2;

  // save/restore undo the move and rotation, so they affect only the car.
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);

  // Tyres stick out slightly from under the body.
  ctx.fillStyle = TYRE_COLOUR;
  for (const x of [back + 0.45, front - 1.25]) {
    ctx.fillRect(x, -side - 0.12, 0.8, 0.4);
    ctx.fillRect(x, side - 0.28, 0.8, 0.4);
  }

  // Body: square at the back, rounded at the nose.
  ctx.fillStyle = BODY_COLOUR;
  ctx.beginPath();
  ctx.roundRect(back, -side, CAR.length, CAR.width, [0.25, 0.8, 0.8, 0.25]);
  ctx.fill();

  // Stripe along the bonnet, pointing forwards.
  ctx.fillStyle = STRIPE_COLOUR;
  ctx.fillRect(0.7, -0.2, front - 0.7, 0.4);

  // Cabin glass, set towards the back.
  ctx.fillStyle = GLASS_COLOUR;
  ctx.beginPath();
  ctx.roundRect(-1.3, -0.75, 2, 1.5, [0.2, 0.45, 0.45, 0.2]);
  ctx.fill();

  // Roof on top of the glass.
  ctx.fillStyle = BODY_COLOUR;
  ctx.fillRect(-0.95, -0.6, 0.95, 1.2);

  // Lights: yellow at the front, red at the back.
  ctx.fillStyle = HEADLIGHT_COLOUR;
  ctx.fillRect(front - 0.4, -0.8, 0.25, 0.4);
  ctx.fillRect(front - 0.4, 0.4, 0.25, 0.4);
  ctx.fillStyle = TAIL_LIGHT_COLOUR;
  ctx.fillRect(back, -0.85, 0.18, 0.5);
  ctx.fillRect(back, 0.35, 0.18, 0.5);

  ctx.restore();
}
