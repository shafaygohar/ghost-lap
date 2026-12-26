import { DRIVING, GECKO_DRIVING, NEEDLE_DRIVING, type Driving } from "./config";
import { EMBER, GECKO, NEEDLE, type CarStyle } from "./render/carStyles";

/** One car in the menu: how it drives and how it looks. */
export interface Car {
  /** Used in the name of the saved best lap. */
  id: string;
  name: string;
  driving: Driving;
  style: CarStyle;
}

/** All cars in menu order. All of them can be used from the start. */
export const CARS: Car[] = [
  { id: "ember", name: "Ember", driving: DRIVING, style: EMBER },
  { id: "needle", name: "Needle", driving: NEEDLE_DRIVING, style: NEEDLE },
  { id: "gecko", name: "Gecko", driving: GECKO_DRIVING, style: GECKO },
];
