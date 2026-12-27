// Every tuning number that changes how the cars drive or how laps are timed lives here.
// The game and the server both use this file, so both always calculate the same lap.
// Distances are in metres, times in seconds and angles in radians.

/** How often the simulation updates. Changing it breaks saved replays. */
export const STEPS_PER_SECOND = 60;
/** How much game time one step covers, in seconds. */
export const STEP_TIME = 1 / STEPS_PER_SECOND;

/** How the first car drives. The other cars start from these numbers and change some. */
export const DRIVING = {
  /** Fastest forward speed, in m/s. 40 is 144 km/h. */
  topSpeed: 40,
  /** Speed gained per second when starting. Higher is quicker out of slow corners. */
  acceleration: 16,
  /** Part of the acceleration lost at top speed. Higher makes the last gears take longer. Must be below 1. */
  accelerationLostAtTopSpeed: 0.5,
  /** Speed lost per second while braking. Higher stops sooner. */
  brakeStrength: 35,
  /** Speed lost per second with no pedal pressed. Lower rolls further. */
  coastSlowdown: 6,
  /** Fastest reversing speed, in m/s. */
  topReverseSpeed: 12,
  /** Speed gained per second while reversing. */
  reverseAcceleration: 10,

  /** Fastest turning, in radians per second. Higher makes corners tighter. */
  turnRate: 2.8,
  /** Speed at which steering reaches full strength, in m/s. Lower turns better when slow. */
  fullSteeringSpeed: 8,
  /** Part of the steering lost at top speed. 0 loses nothing, 1 loses everything. */
  steeringLostAtTopSpeed: 0.45,

  /** Part of the sideways speed the tyres remove each step. Lower slides more. */
  grip: 0.15,
  /** Grip while the handbrake is held. Lower gives longer, wider slides. */
  handbrakeGrip: 0.04,
  /** Grip regained per second after a drift. Lower recovers more gently. */
  gripRecovery: 0.2,
  /** Forward speed lost per second while the handbrake is held. */
  handbrakeDrag: 5,

  /** Fastest forward speed on grass, in m/s. 14 is about 50 km/h. */
  grassTopSpeed: 14,
  /** Speed lost per second on grass while above that. Must be higher than acceleration. */
  grassDrag: 36,
  /** Grip on grass. Lower makes the grass more slippery. */
  grassGrip: 0.06,
};

/** Every car has its own set of these numbers. */
export type Driving = typeof DRIVING;

/** Built for straights: a much higher top speed, but it turns less than the other cars. Brake before tight corners. */
export const NEEDLE_DRIVING: Driving = {
  ...DRIVING,
  topSpeed: 48,
  acceleration: 16,
  accelerationLostAtTopSpeed: 0.65,
  brakeStrength: 40,
  turnRate: 2.7,
  steeringLostAtTopSpeed: 0.6,
  grip: 0.16,
};

/** Built for corners: turns hard, grips well and reaches top speed sooner than the others. */
export const GECKO_DRIVING: Driving = {
  ...DRIVING,
  topSpeed: 45,
  acceleration: 20,
  accelerationLostAtTopSpeed: 0,
  brakeStrength: 42,
  turnRate: 3.5,
  steeringLostAtTopSpeed: 0.28,
  grip: 0.25,
  handbrakeGrip: 0.05,
  gripRecovery: 0.35,
};

export const BOOST = {
  /** How long a boost lasts, in seconds. The last part of it fades out. */
  time: 1.5,
  fadeTime: 0.4,
  /** Extra top speed during a boost, in m/s. 10 is 36 km/h. */
  extraSpeed: 10,
  /** Extra speed gained per second. Together with a car's own, it must stay below grassDrag. */
  extraAcceleration: 14,
  /** Size of a boost pad on the road. */
  padLength: 8,
  padWidth: 3.6,
  /** How far beside the pad the middle of the car still counts. About half a car. */
  padMargin: 0.8,
};

export const TRACK = {
  /** Curve pieces between two track points. Higher is rounder but slower to check. */
  smoothness: 24,
  /** How far checkpoints and the finish line reach past the road on each side. */
  gateMargin: 4,
  /** How far before the start line the car waits. */
  startDistance: 15,
};

/** Raise this by 1 after changing the driving of all cars, so unfair old best laps are ignored. */
export const LAP_RULES_VERSION = 2;

/** Direction a car faces if no track says otherwise. 0 is right, -PI / 2 is up. */
export const START_HEADING = -Math.PI / 2;

/** Longest run that is recorded or replayed, in steps. 108000 is 30 minutes without a restart. */
export const MAX_RUN_STEPS = 108_000;
