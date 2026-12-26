import { FixedStepper } from "./game/fixedStepper";
import { Keyboard } from "./input/keyboard";
import { Camera } from "./render/camera";
import { FpsCounter } from "./render/fps";
import { interpolate } from "./render/interpolate";
import { Renderer } from "./render/renderer";
import { step } from "./simulation/step";
import { START_STATE } from "./simulation/types";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Canvas #game is missing from index.html");
}

const renderer = new Renderer(canvas);
const camera = new Camera();
const keyboard = new Keyboard();
const stepper = new FixedStepper();
const fpsCounter = new FpsCounter();

// We keep the last two states, so we can draw the car between them.
let previousState = START_STATE;
let currentState = START_STATE;
let lastFrameTime = performance.now();
let debugVisible = false;

window.addEventListener("resize", () => renderer.resize());

/** Runs once per screen frame. The browser passes the time in milliseconds. */
function frame(now: number): void {
  // The first frame can start slightly before lastFrameTime, so never go below 0.
  const frameTime = Math.max(0, now - lastFrameTime) / 1000;
  lastFrameTime = now;

  if (keyboard.takeReset()) {
    previousState = START_STATE;
    currentState = START_STATE;
    camera.reset();
  }

  if (keyboard.takeDebugToggle()) {
    debugVisible = !debugVisible;
  }

  const input = keyboard.readInput();
  const steps = stepper.addFrame(frameTime);
  for (let i = 0; i < steps; i++) {
    previousState = currentState;
    currentState = step(currentState, input);
  }

  const visibleState = interpolate(previousState, currentState, stepper.progress);
  const centre = camera.follow(visibleState, frameTime);
  const fps = fpsCounter.addFrame(frameTime);
  renderer.draw(visibleState, centre, debugVisible ? fps : null);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
