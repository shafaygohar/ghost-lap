import { Renderer } from "./render/renderer";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Canvas #game is missing from index.html");
}

const renderer = new Renderer(canvas);
renderer.draw();

// Changing a canvas's size wipes it, so draw again afterwards.
window.addEventListener("resize", () => {
  renderer.resize();
  renderer.draw();
});
