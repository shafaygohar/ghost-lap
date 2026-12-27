import type { Car } from "./cars";
import type { Course } from "./courses";
import { FixedStepper } from "./game/fixedStepper";
import { LapBoard } from "./game/lapBoard";
import { loadBestLap, saveBestLap } from "./game/storage";
import { Camera } from "./render/camera";
import { interpolate } from "./render/interpolate";
import type { Scene } from "./render/renderer";
import { SkidMarks } from "./render/skidMarks";
import { Smoke } from "./render/smoke";
import { lapTime, type LapEvent } from "./simulation/lap";
import { startRace, stepRace, type RaceState } from "./simulation/race";
import { steerDirection } from "./simulation/steering";
import { buildTrack, type Track } from "./simulation/track";
import type { CarInput, CarState } from "./simulation/types";

/** Everything that belongs to driving one car on one track. Another car or track gets a new session. */
export class Session {
  readonly track: Track;
  private readonly car: Car;
  /** Is told about everything that happens in a lap. */
  private readonly onEvent: (event: LapEvent, isNewBest: boolean) => void;
  lightsOn: boolean;

  // We keep the last two car states, so we can draw the car between them.
  private race: RaceState;
  private previousCar: CarState;
  private readonly board: LapBoard;
  private readonly camera = new Camera();
  private readonly stepper = new FixedStepper();
  private readonly skidMarks = new SkidMarks();
  private readonly smoke = new Smoke();

  constructor(course: Course, car: Car, onEvent: (event: LapEvent, isNewBest: boolean) => void) {
    this.car = car;
    this.onEvent = onEvent;
    this.track = buildTrack(course.data);
    this.lightsOn = course.theme.night !== null;
    this.race = startRace(this.track, car.driving);
    this.previousCar = this.race.car;
    this.board = new LapBoard(loadBestLap(this.track, car));
  }

  /** Puts the car back before the start line. The best lap stays. */
  restart(): void {
    this.race = startRace(this.track, this.car.driving);
    this.previousCar = this.race.car;
    this.camera.reset();
    this.board.clearNotice();
    this.skidMarks.endSlide();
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
    this.previousCar = this.race.car;
    const { race, event } = stepRace(this.race, input, this.track, this.car.driving);
    this.race = race;
    this.skidMarks.addStep(this.previousCar, race.car);
    this.smoke.addStep(race.car);

    if (event !== null) {
      const isNewBest = this.board.handle(event);
      if (isNewBest && this.board.best !== null) {
        saveBestLap(this.track, this.car, this.board.best);
      }
      this.onEvent(event, isNewBest);
    }
  }

  /** Collects what the renderer needs to draw this frame. */
  makeScene(input: CarInput, frameTime: number, fps: number | null, menuOpen: boolean): Scene {
    const { race } = this;
    const car = interpolate(this.previousCar, race.car, this.stepper.progress);
    return {
      car,
      look: {
        steer: steerDirection(input.left, input.right),
        braking: input.brake || input.handbrake,
        lightsOn: this.lightsOn,
      },
      topSpeed: this.car.driving.topSpeed,
      centre: this.camera.follow(car, frameTime),
      nextCheckpoint: race.lap.splits.length,
      skidMarks: this.skidMarks,
      smoke: this.smoke,
      board: this.board,
      currentTime: race.lap.running ? lapTime(race.lap, 1) : 0,
      fps,
      menuOpen,
    };
  }
}
