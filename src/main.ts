import { Renderer } from "./render/renderer";
import { START_STATE } from "./simulation/types";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Canvas #game is missing from index.html");
}

const renderer = new Renderer(canvas);
renderer.draw(START_STATE);

// Changing a canvas's size wipes it, so draw again afterwards.
window.addEventListener("resize", () => {
  renderer.resize();
  renderer.draw(START_STATE);
});
