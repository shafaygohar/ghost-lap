import { STEPS_PER_SECOND, type Driving } from "@ghost-lap/simulation/config";
import type { LapEvent } from "@ghost-lap/simulation/lap";
import { startRace, stepRace, type RaceState } from "@ghost-lap/simulation/race";
import type { Track } from "@ghost-lap/simulation/track";
import type { CarInput, CarState } from "@ghost-lap/simulation/types";
import { unpackKeys } from "@ghost-lap/simulation/recording";
import { interpolate } from "../render/interpolate";
import { TrackProgress } from "./trackProgress";

/** One finished lap, with everything needed to drive it again. */
export interface GhostLap {
  /** In milliseconds. */
  time: number;
  /** The race just before the step in which the car crossed the start line. */
  start: RaceState;
  /** Where inside that first step the line was crossed, from 0 to 1. */
  startPart: number;
  /** The keys of every step of the lap. */
  keys: readonly number[];
  /** How far along the track the car was after every step. It never goes down. */
  progress: readonly number[];
}

/** Watches a race step by step, and turns every finished lap into a ghost lap. */
export class LapWatcher {
  private readonly track: Track;
  private readonly place: TrackProgress;
  private start: RaceState | null = null;
  private startPart = 0;
  private keys: number[] = [];
  private furthest: number[] = [];
  /** Where the car is now. This one does go down when the car drives backwards. */
  progress = 0;

  constructor(track: Track) {
    this.track = track;
    this.place = new TrackProgress(track);
  }

  /** Forgets the lap being driven. */
  restart(): void {
    this.start = null;
  }

  /** Call once per step. Returns a lap if one was finished in this step. */
  addStep(before: RaceState, keys: number, after: RaceState, event: LapEvent | null): GhostLap | null {
    let finished: GhostLap | null = null;

    if (event !== null && event.type !== "checkpoint") {
      // The car crossed the start line. This step belongs to both the old and the new lap.
      if (event.type === "finished" && this.start !== null) {
        finished = {
          time: event.time,
          start: this.start,
          startPart: this.startPart,
          keys: [...this.keys, keys],
          progress: [...this.furthest, this.track.centreLine.length],
        };
      }
      this.start = before;
      this.startPart = after.lap.startPart;
      this.keys = [];
      this.furthest = [];
      this.place.goToStart();
    } else if (event !== null) {
      this.place.goTo(this.track.checkpoints[event.index]);
    }

    if (this.start !== null) {
      this.progress = this.place.update(after.car);
      this.keys.push(keys);
      this.furthest.push(Math.max(this.progress, this.furthest.at(-1) ?? 0));
    }
    return finished;
  }
}

/**
 * Drives a whole recorded run again, from the start position.
 * Returns its last lap, or null if the run does not end with a finished lap.
 */
export function replayRun(keys: readonly number[], track: Track, driving: Driving): GhostLap | null {
  const watcher = new LapWatcher(track);
  let race = startRace(track, driving);
  let lap: GhostLap | null = null;
  for (const packed of keys) {
    const result = stepRace(race, unpackKeys(packed), track, driving);
    lap = watcher.addStep(race, packed, result.race, result.event);
    race = result.race;
  }
  return lap;
}

/** A second car in its own simulation, driven by recorded keys. It knows nothing about the player's car. */
export class Ghost {
  private readonly lap: GhostLap;
  private readonly track: Track;
  private readonly driving: Driving;
  private race: RaceState;
  private previousCar: CarState;
  /** Steps of the lap that the ghost has driven. */
  private steps = 0;
  /** From 0 to 1: the drawn place between the last two steps. */
  private between = 0;
  /** True after the ghost finished its lap. */
  finished = false;

  constructor(lap: GhostLap, track: Track, driving: Driving) {
    this.lap = lap;
    this.track = track;
    this.driving = driving;
    this.race = lap.start;
    this.previousCar = lap.start.car;
  }

  /** Puts the ghost back to the start of its lap. */
  restart(): void {
    this.race = this.lap.start;
    this.previousCar = this.race.car;
    this.steps = 0;
    this.between = 0;
    this.finished = false;
  }

  /**
   * Drives on until this lap time, counted in steps since the start line.
   * The player and the ghost crossed the line at different moments inside a step,
   * so adding startPart makes both laps start at exactly the same time.
   */
  driveUntil(lapSteps: number): void {
    const target = Math.max(lapSteps + this.lap.startPart, 0);
    while (this.steps < target && this.steps < this.lap.keys.length) {
      this.previousCar = this.race.car;
      this.race = stepRace(this.race, this.input, this.track, this.driving).race;
      this.steps++;
    }
    this.between = this.steps === 0 ? 0 : target - (this.steps - 1);
    this.finished = (lapSteps * 1000) / STEPS_PER_SECOND >= this.lap.time;
  }

  /** The ghost at the moment to draw. */
  get car(): CarState {
    return interpolate(this.previousCar, this.race.car, this.between);
  }

  /** The keys the ghost holds now. */
  get input(): CarInput {
    return unpackKeys(this.lap.keys[Math.min(this.steps, this.lap.keys.length - 1)]);
  }

  /** The lap time, in steps, at which the ghost reached this place on the track. */
  timeAt(progress: number): number {
    const { startPart, progress: places } = this.lap;

    // Binary search, like std::lower_bound: the first step that got at least this far.
    let low = 0;
    let high = places.length - 1;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (places[middle] < progress) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }

    // The exact place is between that step and the one before it.
    const placeBefore = low === 0 ? 0 : places[low - 1];
    const timeBefore = low === 0 ? 0 : low - startPart;
    const timeAfter = low + 1 - startPart;
    const distance = places[low] - placeBefore;
    const part = distance > 0 ? (progress - placeBefore) / distance : 1;
    return timeBefore + (timeAfter - timeBefore) * part;
  }
}
