import { STEPS_PER_SECOND } from "@ghost-lap/simulation/config";
import { packKeys, Recorder } from "@ghost-lap/simulation/recording";
import { lapTime, type LapEvent } from "@ghost-lap/simulation/lap";
import { startRace, stepRace, type RaceState } from "@ghost-lap/simulation/race";
import { steerDirection } from "@ghost-lap/simulation/steering";
import { buildTrack, type Track } from "@ghost-lap/simulation/track";
import type { CarInput, CarState } from "@ghost-lap/simulation/types";
import type { Car } from "./cars";
import { GHOST } from "./config";
import type { Course } from "./courses";
import { FixedStepper } from "./game/fixedStepper";
import { Ghost, LapWatcher, replayRun, type GhostLap } from "./game/ghost";
import { formatTime, LapBoard } from "./game/lapBoard";
import { loadBestLap, loadLap, saveBestLap } from "./game/storage";
import { Camera } from "./render/camera";
import type { CarLook } from "./render/car";
import { interpolate } from "./render/interpolate";
import type { Scene } from "./render/renderer";
import { SkidMarks } from "./render/skidMarks";
import { Smoke } from "./render/smoke";

/** Everything that belongs to driving one car on one track. Another car or track gets a new session. */
export class Session {
  readonly track: Track;
  private readonly car: Car;
  /** Is told about everything that happens in a lap. */
  private readonly onEvent: (event: LapEvent, isNewBest: boolean) => void;
  lightsOn: boolean;
  ghostVisible = true;

  // We keep the last two car states, so we can draw the car between them.
  private race: RaceState;
  private previousCar: CarState;
  private readonly board: LapBoard;
  private readonly camera = new Camera();
  private readonly stepper = new FixedStepper();
  private readonly skidMarks = new SkidMarks();
  private readonly smoke = new Smoke();

  private readonly recorder = new Recorder();
  private readonly watcher: LapWatcher;
  /** The best lap driven since the page was opened. It is there even if saving failed. */
  private ownLap: GhostLap | null = null;
  /** Whose ghost to race. */
  private rival: Car;
  /** True while racing another player. Then an own best lap does not become the ghost. */
  private racingOnline = false;
  private ghost: Ghost | null = null;
  /** Milliseconds behind the ghost. Negative means ahead. */
  private gap = 0;

  constructor(course: Course, car: Car, onEvent: (event: LapEvent, isNewBest: boolean) => void) {
    this.car = car;
    this.rival = car;
    this.onEvent = onEvent;
    this.track = buildTrack(course.data);
    this.lightsOn = course.theme.night !== null;
    this.race = startRace(this.track, car.driving);
    this.previousCar = this.race.car;
    this.board = new LapBoard(loadBestLap(this.track, car));
    this.watcher = new LapWatcher(this.track);
  }

  /** Puts the car and the ghost back to the start. The best lap stays. */
  restart(): void {
    this.race = startRace(this.track, this.car.driving);
    this.previousCar = this.race.car;
    this.camera.reset();
    this.board.clearNotice();
    this.skidMarks.endSlide();
    this.recorder.clear();
    this.watcher.restart();
    this.ghost?.restart();
  }

  /**
   * Starts a new run against the own ghost of this car, if it has one on this track.
   * With onlineLap, it races that lap of another player instead.
   */
  raceAgainst(rival: Car, onlineLap: GhostLap | null = null): void {
    this.restart();
    this.rival = rival;
    this.racingOnline = onlineLap !== null;
    if (onlineLap !== null) {
      this.setGhost(onlineLap);
      this.board.show(`BEAT ${formatTime(onlineLap.time)}`, true);
      return;
    }
    if (rival === this.car && this.ownLap !== null) {
      this.setGhost(this.ownLap);
      return;
    }

    const { best, ghost, keys } = loadLap(this.track, rival);
    // Driving the run again must give the saved time. If not, the data was changed.
    const lap = keys === null ? null : replayRun(keys, this.track, rival.driving);
    this.setGhost(lap !== null && lap.time === best?.time ? lap : null);

    if (ghost === "outdated") {
      this.board.show("OLD BEST LAP IS OUTDATED", false);
    } else if (this.ghost === null && ghost !== "none") {
      this.board.show("GHOST IS DAMAGED", false);
    }
  }

  private setGhost(lap: GhostLap | null): void {
    this.ghost = lap === null ? null : new Ghost(lap, this.track, this.rival.driving);
    this.board.showCheckpointGaps = lap === null;
  }

  /** Moves the game forward by the time of one screen frame. */
  update(input: CarInput, frameTime: number): void {
    const steps = this.stepper.addFrame(frameTime);
    for (let i = 0; i < steps; i++) {
      this.step(input);
    }
    this.board.update(frameTime);
    this.smoke.update(frameTime);
  }

  private step(input: CarInput): void {
    const before = this.race;
    const { race, event } = stepRace(before, input, this.track, this.car.driving);
    this.previousCar = before.car;
    this.race = race;
    this.skidMarks.addStep(before.car, race.car);
    this.smoke.addStep(race.car);

    const keys = packKeys(input);
    this.recorder.addStep(keys);
    const finishedLap = this.watcher.addStep(before, keys, race, event);

    if (event !== null) {
      this.handle(event, finishedLap);
    }
    if (race.lap.running && race.lap.steps % GHOST.gapUpdateSteps === 0) {
      this.updateGap();
    }
  }

  private handle(event: LapEvent, finishedLap: GhostLap | null): void {
    const isNewBest = this.board.handle(event);
    if (isNewBest && this.board.best !== null) {
      const saved = saveBestLap(this.track, this.car, this.board.best, this.recorder.recording);
      if (!saved) {
        this.board.show("NEW BEST, BUT NOT SAVED", true);
      }
      this.ownLap = finishedLap;
      if (this.rival === this.car && !this.racingOnline) {
        this.setGhost(finishedLap);
      }
    }
    if (event.type !== "checkpoint") {
      // The car crossed the start line, so a new lap begins for the ghost too.
      this.ghost?.restart();
    }
    this.onEvent(event, isNewBest);
  }

  /** Compares both lap times at the place where the player is now. */
  private updateGap(): void {
    if (this.ghost !== null) {
      const { steps, startPart } = this.race.lap;
      const lapSteps = steps + 1 - startPart;
      this.gap = ((lapSteps - this.ghost.timeAt(this.watcher.progress)) * 1000) / STEPS_PER_SECOND;
    }
  }

  /** Collects what the renderer needs to draw this frame. */
  makeScene(input: CarInput, frameTime: number, fps: number | null, menuOpen: boolean): Scene {
    const { race, ghost } = this;
    const { lap } = race;
    const { progress } = this.stepper;
    const car = interpolate(this.previousCar, race.car, progress);
    if (lap.running) {
      ghost?.driveUntil(lap.steps + progress - lap.startPart);
    }
    const showGhost = ghost !== null && !ghost.finished && this.ghostVisible && !menuOpen;

    return {
      car,
      look: { ...lookOf(input), lightsOn: this.lightsOn },
      ghost: showGhost ? { car: ghost.car, look: lookOf(ghost.input) } : null,
      gap: ghost !== null && lap.running ? this.gap : null,
      topSpeed: this.car.driving.topSpeed,
      centre: this.camera.follow(car, frameTime),
      nextCheckpoint: lap.splits.length,
      skidMarks: this.skidMarks,
      smoke: this.smoke,
      board: this.board,
      currentTime: lap.running ? lapTime(lap, 1) : 0,
      fps,
      menuOpen,
    };
  }
}

/** How a car looks while these keys are held. */
function lookOf(input: CarInput): CarLook {
  return {
    steer: steerDirection(input.left, input.right),
    braking: input.brake || input.handbrake,
    lightsOn: false,
  };
}
