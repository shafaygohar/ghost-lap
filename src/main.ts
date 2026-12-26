import { FixedStepper } from "./game/fixedStepper";
import { LapBoard } from "./game/lapBoard";
import { loadBestLap, saveBestLap } from "./game/storage";
import { Keyboard } from "./input/keyboard";
import { Camera } from "./render/camera";
import { FpsCounter } from "./render/fps";
import { interpolate } from "./render/interpolate";
import { Renderer } from "./render/renderer";
import { SkidMarks } from "./render/skidMarks";
import { Smoke } from "./render/smoke";
import { lapTime } from "./simulation/lap";
import { startRace, stepRace } from "./simulation/race";
import { steerDirection } from "./simulation/steering";
import { buildTrack } from "./simulation/track";
import { FIRST_TRACK } from "./simulation/tracks/firstTrack";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Canvas #game is missing from index.html");
}

const track = buildTrack(FIRST_TRACK);
const renderer = new Renderer(canvas, track);
const camera = new Camera();
const keyboard = new Keyboard();
const stepper = new FixedStepper();
const fpsCounter = new FpsCounter();
const skidMarks = new SkidMarks();
const smoke = new Smoke();
const board = new LapBoard(loadBestLap(track.id, track.checkpoints.length));

// We keep the last two car states, so we can draw the car between them.
let race = startRace(track);
let previousCar = race.car;
let lastFrameTime = performance.now();
let debugVisible = false;
// Off at the start, because the track is in daylight. Meant for night tracks.
let lightsOn = false;

window.addEventListener("resize", () => renderer.resize());

/** Runs once per screen frame. The browser passes the time in milliseconds. */
function frame(now: number): void {
  // The first frame can start slightly before lastFrameTime, so never go below 0.
  const frameTime = Math.max(0, now - lastFrameTime) / 1000;
  lastFrameTime = now;

  if (keyboard.takeReset()) {
    race = startRace(track);
    previousCar = race.car;
    camera.reset();
    board.clearNotice();
    skidMarks.endSlide();
  }

  if (keyboard.takeDebugToggle()) {
    debugVisible = !debugVisible;
  }

  if (keyboard.takeLightsToggle()) {
    lightsOn = !lightsOn;
  }

  const input = keyboard.readInput();
  const steps = stepper.addFrame(frameTime);
  for (let i = 0; i < steps; i++) {
    previousCar = race.car;
    const result = stepRace(race, input, track);
    race = result.race;
    skidMarks.addStep(previousCar, race.car);
    smoke.addStep(race.car);

    if (result.event !== null) {
      const isNewBest = board.handle(result.event);
      if (isNewBest && board.best !== null) {
        saveBestLap(track.id, board.best);
      }
    }
  }

  board.update(frameTime);
  smoke.update(frameTime);
  const visibleCar = interpolate(previousCar, race.car, stepper.progress);
  const centre = camera.follow(visibleCar, frameTime);
  const fps = fpsCounter.addFrame(frameTime);
  renderer.draw({
    car: visibleCar,
    look: {
      steer: steerDirection(input.left, input.right),
      braking: input.brake || input.handbrake,
      lightsOn,
    },
    centre,
    nextCheckpoint: race.lap.splits.length,
    skidMarks,
    smoke,
    board,
    currentTime: race.lap.running ? lapTime(race.lap, 1) : 0,
    fps: debugVisible ? fps : null,
  });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
