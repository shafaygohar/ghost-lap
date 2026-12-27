import { EMBER_MODEL, GECKO_MODEL, NEEDLE_MODEL, type CarModel } from "@ghost-lap/simulation/cars";
import { EMBER_ENGINE, GECKO_ENGINE, NEEDLE_ENGINE, type EngineVoice } from "./config";
import { EMBER, GECKO, NEEDLE, type CarStyle } from "./render/carStyles";

/** One car in the menu: how it drives (from the simulation), looks and sounds. */
export interface Car extends CarModel {
  name: string;
  style: CarStyle;
  engine: EngineVoice;
}

/** All cars in menu order. All of them can be used from the start. */
export const CARS: Car[] = [
  { ...EMBER_MODEL, name: "Ember", style: EMBER, engine: EMBER_ENGINE },
  { ...NEEDLE_MODEL, name: "Needle", style: NEEDLE, engine: NEEDLE_ENGINE },
  { ...GECKO_MODEL, name: "Gecko", style: GECKO, engine: GECKO_ENGINE },
];
