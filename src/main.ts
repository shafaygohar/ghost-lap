import { Keyboard } from "./input/keyboard";
import { Renderer } from "./render/renderer";
import { START_STATE } from "./simulation/types";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Canvas #game is missing from index.html");
}

const renderer = new Renderer(canvas);
const keyboard = new Keyboard();

window.addEventListener("resize", () => renderer.resize());

/** Draws one frame, then asks the browser to call it again for the next one. */
function frame(): void {
  renderer.draw(START_STATE, keyboard.readInput());
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
