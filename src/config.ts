// Every tuning number in the game lives here.
// Distances are in metres, times in seconds and angles in radians.

/** How often the simulation updates. Changing it breaks saved replays. */
export const STEPS_PER_SECOND = 60;
/** How much game time one step covers, in seconds. */
export const STEP_TIME = 1 / STEPS_PER_SECOND;
/** Longest time one screen frame may count for. Stops a huge jump after a pause. */
export const MAX_FRAME_TIME = 0.25;

export const DRIVING = {
  /** Fastest forward speed, in m/s. 40 is 144 km/h. */
  topSpeed: 40,
  /** Speed gained per second. Higher reaches top speed sooner. */
  acceleration: 16,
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
};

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
  /** How many seconds ahead of the car the camera looks. Higher shows more road. */
  lookAheadTime: 0.3,
  /** How quickly the camera glides to its new place. Higher is snappier. */
  cameraSpeed: 4,
  /** Seconds between updates of the FPS number. Higher is steadier but slower to react. */
  fpsUpdateTime: 0.5,
};
