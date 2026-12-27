import {
  DRIVING,
  EMBER_ENGINE,
  GECKO_DRIVING,
  GECKO_ENGINE,
  NEEDLE_DRIVING,
  NEEDLE_ENGINE,
  type Driving,
  type EngineVoice,
} from "./config";
import { EMBER, GECKO, NEEDLE, type CarStyle } from "./render/carStyles";

/** One car in the menu: how it drives, looks and sounds. */
export interface Car {
  /** Used in the name of the saved best lap. */
  id: string;
  name: string;
  driving: Driving;
  /** Raise this by 1 after changing how the car drives, so only its own old best laps are ignored. */
  version: number;
  style: CarStyle;
  engine: EngineVoice;
}

/** All cars in menu order. All of them can be used from the start. */
export const CARS: Car[] = [
  { id: "ember", name: "Ember", driving: DRIVING, version: 3, style: EMBER, engine: EMBER_ENGINE },
  { id: "needle", name: "Needle", driving: NEEDLE_DRIVING, version: 3, style: NEEDLE, engine: NEEDLE_ENGINE },
  { id: "gecko", name: "Gecko", driving: GECKO_DRIVING, version: 1, style: GECKO, engine: GECKO_ENGINE },
];
