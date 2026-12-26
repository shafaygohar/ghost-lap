import { NO_LAP, stepLap, type LapEvent, type LapState } from "./lap";
import { step } from "./step";
import { isOnRoad, type Track } from "./track";
import type { CarInput, CarState } from "./types";

/** The whole simulation at one moment. */
export interface RaceState {
  readonly car: CarState;
  readonly lap: LapState;
}

/** The car waiting before the start line, with no lap started. */
export function startRace(track: Track): RaceState {
  return { car: track.startCar, lap: NO_LAP };
}

/** Moves the whole race forward by one step. Also reports what happened, if anything. */
export function stepRace(
  race: RaceState,
  input: CarInput,
  track: Track,
): { race: RaceState; event: LapEvent | null } {
  const surface = isOnRoad(track, race.car) ? "road" : "grass";
  const car = step(race.car, input, surface);
  const { lap, event } = stepLap(race.lap, race.car, car, track);
  return { race: { car, lap }, event };
}
