// Every tuning number in the game lives here.
// Distances are in metres and angles are in radians.

export const CAR = {
  /** Nose to tail. Changes only how the car looks. */
  length: 4.2,
  /** Side to side. Changes only how the car looks. */
  width: 2,
  /** Direction the car faces at the start. 0 is right, -PI / 2 is up. */
  startHeading: -Math.PI / 2,
};

export const VIEW = {
  /** Zoom. Higher makes the car bigger and shows less of the world. */
  pixelsPerMetre: 14,
  /** Gap between grid lines. Smaller makes speed look faster. */
  gridSpacing: 10,
  /** Thickness of grid lines. */
  gridLineWidth: 0.1,
};
