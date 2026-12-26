import { PLANTING } from "../config";
import { PALETTE } from "./palette";
import { paintAutumnTrees, paintContainers, paintDesert, paintPines, type PropPictures } from "./props";

export interface Planting {
  spacing: number;
  jitter: number;
  minRadius: number;
  extraRadius: number;
  density: number;
}

export interface NightTheme {
  /** Colour laid over everything that no lamp reaches. */
  darkness: string;
  /** The lamps along the road take turns with these colours. */
  lampColours: string[];
}

/** The complete look of one track. It never changes how the car drives. */
export interface Theme {
  ground: string;
  groundStripe: string;
  groundSpeckles: string[];
  /** Longest speckle in pixels. High looks like grass, low looks like sand. */
  speckleLength: number;
  asphalt: string;
  asphaltWorn: string;
  /** The area beside corners, such as sand. */
  runOff: string;
  runOffEdge: string;
  kerb: string;
  skyLight: { sunny: string; middle: string; shady: string };
  planting: Planting;
  paintProps: () => PropPictures;
  /** null means daytime. */
  night: NightTheme | null;
}

/** A late afternoon in autumn, with low sun and blue-green shadows. */
export const AUTUMN: Theme = {
  ground: "#7a823d",
  groundStripe: "#707937",
  groundSpeckles: ["rgba(255, 226, 130, 0.20)", "rgba(40, 60, 25, 0.20)", "rgba(190, 110, 40, 0.22)"],
  speckleLength: 5,
  asphalt: "#474752",
  asphaltWorn: "#3f3f49",
  runOff: "#cda968",
  runOffEdge: "#a98c4c",
  kerb: PALETTE.kerbRed,
  skyLight: { sunny: "rgba(255, 196, 92, 0.20)", middle: "rgba(255, 196, 92, 0)", shady: PALETTE.shadow },
  planting: PLANTING.autumn,
  paintProps: paintAutumnTrees,
  night: null,
};

/** Noon in the desert: red rock, pale sand and turquoise kerbs. */
export const CANYON: Theme = {
  ground: "#cf8f58",
  groundStripe: "#c78650",
  groundSpeckles: ["rgba(255, 226, 170, 0.28)", "rgba(120, 55, 25, 0.20)", "rgba(160, 80, 45, 0.24)"],
  speckleLength: 2,
  asphalt: "#5b5254",
  asphaltWorn: "#50484b",
  runOff: "#edcd97",
  runOffEdge: "#b87848",
  kerb: "#1f7f86",
  skyLight: { sunny: "rgba(255, 236, 190, 0.22)", middle: "rgba(255, 236, 190, 0)", shady: "rgba(90, 30, 40, 0.30)" },
  planting: PLANTING.canyon,
  paintProps: paintDesert,
  night: null,
};

/** A harbour at night: concrete, stacked containers and coloured lamps. */
export const DOCKS: Theme = {
  ground: "#56616d",
  groundStripe: "#5d6975",
  groundSpeckles: ["rgba(210, 225, 235, 0.12)", "rgba(15, 20, 35, 0.22)"],
  speckleLength: 2,
  asphalt: "#3b3e4a",
  asphaltWorn: "#33353f",
  runOff: "#2d6673",
  runOffEdge: "#e2ae3c",
  kerb: "#d83a72",
  skyLight: { sunny: "rgba(90, 120, 200, 0.10)", middle: "rgba(90, 120, 200, 0)", shady: "rgba(8, 8, 30, 0.35)" },
  planting: PLANTING.docks,
  paintProps: paintContainers,
  night: { darkness: "rgba(9, 12, 36, 0.80)", lampColours: ["#ffb45e", "#46d9e6", "#ff5fa2"] },
};

/** Snowy woods in moonlight, with warm lamps. */
export const PINES: Theme = {
  ground: "#b4c3d4",
  groundStripe: "#abbbcd",
  groundSpeckles: ["rgba(255, 255, 255, 0.40)", "rgba(80, 105, 140, 0.16)"],
  speckleLength: 2,
  asphalt: "#464c5b",
  asphaltWorn: "#3d4250",
  runOff: "#dde6ef",
  runOffEdge: "#7f93ab",
  kerb: "#d0492f",
  skyLight: { sunny: "rgba(170, 200, 255, 0.14)", middle: "rgba(170, 200, 255, 0)", shady: "rgba(8, 14, 44, 0.35)" },
  planting: PLANTING.pines,
  paintProps: paintPines,
  night: { darkness: "rgba(12, 24, 62, 0.74)", lampColours: ["#ffc16b"] },
};
