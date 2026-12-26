import { COURSES } from "./courses";
import { Keyboard } from "./input/keyboard";
import { Menu } from "./menu/menu";
import { FpsCounter } from "./render/fps";
import { Renderer } from "./render/renderer";
import { Session } from "./session";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
const menuElement = document.querySelector<HTMLElement>("#menu");
if (canvas === null || menuElement === null) {
  throw new Error("#game or #menu is missing from index.html");
}

const keyboard = new Keyboard();
const fpsCounter = new FpsCounter();
const menu = new Menu(menuElement, COURSES, selectTrack, drive);

let session = new Session(COURSES[0]);
let renderer = new Renderer(canvas, session.track, COURSES[0].theme);
let lastFrameTime = performance.now();
let debugVisible = false;

window.addEventListener("resize", () => renderer.resize());

/** Shows another track behind the menu. */
function selectTrack(index: number): void {
  const course = COURSES[index];
  renderer.release();
  session = new Session(course);
  renderer = new Renderer(canvas!, session.track, course.theme);
}

/** Closes the menu and hands the keys to the car. */
function drive(): void {
  menu.close();
  keyboard.setActive(true);
}

function openMenu(): void {
  session.restart();
  keyboard.setActive(false);
  menu.open();
}

/** Runs once per screen frame. The browser passes the time in milliseconds. */
function frame(now: number): void {
  // The first frame can start slightly before lastFrameTime, so never go below 0.
  const frameTime = Math.max(0, now - lastFrameTime) / 1000;
  lastFrameTime = now;

  if (keyboard.takeMenu()) {
    openMenu();
  }
  if (keyboard.takeReset()) {
    session.restart();
  }
  if (keyboard.takeDebugToggle()) {
    debugVisible = !debugVisible;
  }
  if (keyboard.takeLightsToggle()) {
    session.lightsOn = !session.lightsOn;
  }

  const input = keyboard.readInput();
  session.update(input, frameTime);
  const fps = fpsCounter.addFrame(frameTime);
  renderer.draw(session.makeScene(input, frameTime, debugVisible ? fps : null, menu.isOpen));
  requestAnimationFrame(frame);
}

openMenu();
requestAnimationFrame(frame);
