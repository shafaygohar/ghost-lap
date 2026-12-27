import { Sound, type CarSounds } from "./audio/sound";
import { CARS } from "./cars";
import { COURSES } from "./courses";
import { Keyboard } from "./input/keyboard";
import { Menu } from "./menu/menu";
import { FpsCounter } from "./render/fps";
import { sidewaysSpeed, totalSpeed } from "./render/hud";
import { Renderer, type Scene } from "./render/renderer";
import { Session } from "./session";
import { isOnRoad } from "./simulation/track";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
const phoneMessage = document.querySelector<HTMLElement>("#phone-message");
const menuElement = document.querySelector<HTMLElement>("#menu");
if (canvas === null || menuElement === null) {
  throw new Error("#game or #menu is missing from index.html");
}

const keyboard = new Keyboard();
const fpsCounter = new FpsCounter();
const menu = new Menu(menuElement, COURSES, CARS, {
  selectTrack,
  selectCar,
  selectGhost: () => sound.clickCar(),
  drive,
});

let course = COURSES[0];
let car = CARS[0];
const sound = new Sound(car.engine);
let session = makeSession();
let renderer = new Renderer(canvas, session.track, course.theme, car.style);
let lastFrameTime = performance.now();
let debugVisible = false;

window.addEventListener("resize", () => renderer.resize());
window.addEventListener("pointerdown", () => sound.wakeUp());
window.addEventListener("keydown", (event) => {
  sound.wakeUp();
  // Mute works in the menu too, so it does not go through the driving keys.
  if (event.code === "KeyM" && !event.repeat) {
    sound.toggleMute();
  }
});
// menu.css shows this message only on touch screens.
phoneMessage?.querySelector("button")?.addEventListener("click", () => phoneMessage.remove());
document.addEventListener("visibilitychange", () => (document.hidden ? sound.pause() : sound.wakeUp()));

function makeSession(): Session {
  return new Session(course, car, (event, isNewBest) => sound.handle(event, isNewBest));
}

/** Shows another track behind the menu. */
function selectTrack(index: number): void {
  course = COURSES[index];
  sound.clickTrack();
  renderer.release();
  session = makeSession();
  renderer = new Renderer(canvas!, session.track, course.theme, car.style);
}

/** Puts another car on the same track. */
function selectCar(index: number): void {
  car = CARS[index];
  sound.setEngine(car.engine);
  sound.clickCar();
  session = makeSession();
  renderer.setCar(car.style);
}

/** Closes the menu and hands the keys to the car. The ghost to race is the best lap of the rival car. */
function drive(rival: number): void {
  session.raceAgainst(CARS[rival]);
  renderer.setGhostCar(CARS[rival].style);
  menu.close();
  sound.startDriving();
  keyboard.setActive(true);
}

function openMenu(): void {
  session.restart();
  keyboard.setActive(false);
  menu.open();
  sound.openMenu();
}

/** Picks out what can be heard. */
function listenTo({ car, topSpeed }: Scene, accelerating: boolean): CarSounds {
  return {
    speedPart: totalSpeed(car) / topSpeed,
    accelerating,
    sidewaysOnRoad: isOnRoad(session.track, car) ? sidewaysSpeed(car) : 0,
    boost: car.boost,
  };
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
  if (keyboard.takeGhostToggle()) {
    session.ghostVisible = !session.ghostVisible;
  }

  const input = keyboard.readInput();
  session.update(input, frameTime);
  const fps = fpsCounter.addFrame(frameTime);
  const scene = session.makeScene(input, frameTime, debugVisible ? fps : null, menu.isOpen);
  renderer.draw(scene);
  sound.update(menu.isOpen ? null : listenTo(scene, input.accelerate));
  requestAnimationFrame(frame);
}

openMenu();
requestAnimationFrame(frame);
