import { PALETTE } from "./palette";

/** How one car looks. All sizes are in metres. x points forwards and y to the side. */
export interface CarStyle {
  /** Right half of the body outline, from nose to tail. The left half is the mirror image. */
  outline: number[][];
  body: string;
  /** The side away from the sun, and the side towards it. */
  bodyDark: string;
  bodyLight: string;
  /** Darkens the sides, where the body curves down. */
  shade: string;
  stripes: { y: number; width: number; colour: string }[];
  /** Half the width of the black lip under the nose. */
  lipReach: number;
  /** Rear end of the right headlight. */
  headlight: { x: number; y: number };
  /** Moves the cabin forwards, and makes it longer or wider. 1 is the size of the first car. */
  cabin: { move: number; length: number; width: number };
  /** A wide wing across the back, or a long fin along the middle. */
  wing: { kind: "wide"; x: number; reach: number } | { kind: "fin" };
}

/** Wide wheel arches and a narrow waist. */
export const EMBER: CarStyle = {
  outline: [
    [2.36, 0],
    [2.34, 0.55],
    [2.12, 0.96],
    [1.72, 1.1], // Front wheel arch.
    [1.1, 1.08],
    [0.6, 0.86], // Narrow waist.
    [-0.3, 0.84],
    [-0.8, 1.08], // Wide rear wheel arch.
    [-1.45, 1.17],
    [-2.02, 1.08],
    [-2.26, 0.82],
    [-2.28, 0],
  ],
  body: PALETTE.car,
  bodyDark: "#a83a17",
  bodyLight: "#ffc08f",
  shade: "#781e0a",
  stripes: [
    { y: -0.52, width: 0.42, colour: PALETTE.cream },
    { y: -0.02, width: 0.12, colour: PALETTE.dark },
  ],
  lipReach: 0.98,
  headlight: { x: 1.82, y: 0.86 },
  cabin: { move: 0, length: 1, width: 1 },
  wing: { kind: "wide", x: -2.42, reach: 1.14 },
};

/** Long and slim with a pointed nose and a fin, like a record car. */
export const NEEDLE: CarStyle = {
  outline: [
    [2.86, 0],
    [2.74, 0.34],
    [2.3, 0.62],
    [1.86, 0.98], // Front wheel arch.
    [1.1, 1.0],
    [0.62, 0.7],
    [-0.5, 0.7],
    [-0.95, 1.02], // Rear wheel arch.
    [-1.75, 1.04],
    [-2.3, 0.72], // The tail gets narrow, so the air closes behind it.
    [-2.66, 0.62],
    [-2.68, 0],
  ],
  body: "#2f7fe0",
  bodyDark: "#194a8e",
  bodyLight: "#a9d4ff",
  shade: "#0b2a5c",
  stripes: [{ y: -0.13, width: 0.26, colour: PALETTE.cream }],
  lipReach: 0.5,
  headlight: { x: 1.98, y: 0.7 },
  cabin: { move: -0.1, length: 1.02, width: 0.82 },
  wing: { kind: "fin" },
};

/** Short and wide with a huge wing that presses it onto the road. */
export const GECKO: CarStyle = {
  outline: [
    [2.08, 0],
    [2.08, 0.8],
    [1.96, 1.14],
    [1.6, 1.22], // Front wheel arch.
    [0.98, 1.16],
    [0.62, 0.98],
    [-0.4, 0.98],
    [-0.82, 1.18], // Rear wheel arch.
    [-1.5, 1.24],
    [-1.94, 1.16],
    [-2.06, 0.9],
    [-2.08, 0],
  ],
  body: "#8ccf3c",
  bodyDark: "#4b7f1d",
  bodyLight: "#e2ffa6",
  shade: "#23480c",
  stripes: [
    { y: -0.86, width: 0.2, colour: PALETTE.dark },
    { y: 0.66, width: 0.2, colour: PALETTE.dark },
  ],
  lipReach: 1.16,
  headlight: { x: 1.52, y: 0.98 },
  cabin: { move: 0.1, length: 0.92, width: 1.08 },
  wing: { kind: "wide", x: -2.36, reach: 1.34 },
};
