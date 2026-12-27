import type { CarState } from "@ghost-lap/simulation/types";
import { SMOKE, SKID } from "../config";
import { sidewaysSpeed } from "./hud";
import { makeCanvas } from "./paint";
import { rearWheel } from "./skidMarks";

/** One cloud of smoke. */
interface Puff {
  x: number;
  y: number;
  /** Seconds since it appeared. */
  age: number;
  /** How quickly it drifts away, in m/s. */
  driftX: number;
  driftY: number;
}

/** Tyre smoke. It is only decoration, so Math.random is fine here. */
export class Smoke {
  private puffs: Puff[] = [];
  private readonly picture = paintPuff();

  /** Call after every step. Adds smoke behind the rear wheels while the car slides. */
  addStep(car: CarState): void {
    if (Math.abs(sidewaysSpeed(car)) < SKID.minSidewaysSpeed) {
      return;
    }
    for (const side of [-1, 1]) {
      if (Math.random() < SMOKE.amount) {
        this.puffs.push({
          ...rearWheel(car, side),
          age: 0,
          driftX: car.vx * 0.12 + (Math.random() - 0.5) * 3,
          driftY: car.vy * 0.12 + (Math.random() - 0.5) * 3,
        });
      }
    }
  }

  /** Moves the smoke and removes old puffs. Call it once per frame. */
  update(frameTime: number): void {
    this.puffs = this.puffs.filter((puff) => puff.age + frameTime < SMOKE.lifeTime);
    for (const puff of this.puffs) {
      puff.age += frameTime;
      puff.x += puff.driftX * frameTime;
      puff.y += puff.driftY * frameTime;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const puff of this.puffs) {
      // Puffs grow and fade as they get older.
      const oldness = puff.age / SMOKE.lifeTime;
      const radius = 0.6 + oldness * SMOKE.size;
      ctx.globalAlpha = (1 - oldness) * SMOKE.strength;
      ctx.drawImage(this.picture, puff.x - radius, puff.y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
  }
}

/** A soft round cloud: solid in the middle, see-through at the edge. */
function paintPuff(): HTMLCanvasElement {
  const ctx = makeCanvas(64, 64);
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 246, 228, 1)");
  gradient.addColorStop(0.5, "rgba(255, 240, 215, 0.5)");
  gradient.addColorStop(1, "rgba(255, 240, 215, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return ctx.canvas;
}
