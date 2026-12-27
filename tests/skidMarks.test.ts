import { describe, expect, it } from "vitest";
import { START_STATE } from "@ghost-lap/simulation/types";
import { SKID } from "../src/config";
import { SkidMarks } from "../src/render/skidMarks";

/** Counts the lines drawn, using a fake canvas that only listens. */
function countMarks(skidMarks: SkidMarks): number {
  let lines = 0;
  const fakeCanvas = { beginPath() {}, moveTo() {}, stroke() {}, lineTo: () => lines++ };
  const everywhere = { left: -1e6, top: -1e6, right: 1e6, bottom: 1e6 };
  skidMarks.draw(fakeCanvas as unknown as CanvasRenderingContext2D, everywhere);
  return lines;
}

// The car points up, so moving right is a slide.
const SLIDING = { ...START_STATE, vx: SKID.minSidewaysSpeed + 1 };
const GRIPPING = { ...START_STATE, vx: SKID.minSidewaysSpeed - 1 };

describe("SkidMarks", () => {
  it("leaves two marks when sliding and none when gripping", () => {
    const skidMarks = new SkidMarks();
    for (let i = 0; i < SKID.stepsPerMark; i++) {
      skidMarks.addStep(GRIPPING, GRIPPING);
    }
    expect(countMarks(skidMarks)).toBe(0);
    for (let i = 0; i < SKID.stepsPerMark; i++) {
      skidMarks.addStep(SLIDING, SLIDING);
    }
    expect(countMarks(skidMarks)).toBe(2);
  });

  it("never keeps more than the limit", () => {
    const skidMarks = new SkidMarks();
    for (let i = 0; i < SKID.maxMarks * SKID.stepsPerMark * 2; i++) {
      skidMarks.addStep(SLIDING, SLIDING);
    }
    expect(countMarks(skidMarks)).toBe(SKID.maxMarks);
  });
});
