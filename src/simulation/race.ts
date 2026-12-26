import { DRIVING, type Driving } from "../config";
import { BOOST_STEPS, isOnBoostPad } from "./boost";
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
export function startRace(track: Track, driving: Driving = DRIVING): RaceState {
  return { car: { ...track.startCar, grip: driving.grip }, lap: NO_LAP };
}

/** Moves the whole race forward by one step. Also reports what happened, if anything. */
export function stepRace(
  race: RaceState,
  input: CarInput,
  track: Track,
  driving: Driving = DRIVING,
): { race: RaceState; event: LapEvent | null } {
  const surface = isOnRoad(track, race.car) ? "road" : "grass";
  // Every step on a pad fills the boost up again, so it starts counting when the car leaves it.
  const before = isOnBoostPad(track, race.car) ? { ...race.car, boost: BOOST_STEPS } : race.car;
  const car = step(before, input, surface, driving);
  const { lap, event } = stepLap(race.lap, race.car, car, track);
  return { race: { car, lap }, event };
}
