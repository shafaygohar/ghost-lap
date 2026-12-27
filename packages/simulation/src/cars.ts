import { DRIVING, GECKO_DRIVING, NEEDLE_DRIVING, type Driving } from "./config.ts";

/** The part of a car that decides lap times. The game adds a name, a look and a sound. */
export interface CarModel {
  /** Used in the name of the saved best lap, and by the server. */
  id: string;
  driving: Driving;
  /** Raise this by 1 after changing how the car drives, so only its own old best laps are ignored. */
  version: number;
}

export const EMBER_MODEL: CarModel = { id: "ember", driving: DRIVING, version: 3 };
export const NEEDLE_MODEL: CarModel = { id: "needle", driving: NEEDLE_DRIVING, version: 3 };
export const GECKO_MODEL: CarModel = { id: "gecko", driving: GECKO_DRIVING, version: 1 };

export const CAR_MODELS: CarModel[] = [EMBER_MODEL, NEEDLE_MODEL, GECKO_MODEL];
