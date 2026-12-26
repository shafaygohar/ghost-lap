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

  /** Fastest forward speed on grass, in m/s. 14 is about 50 km/h. */
  grassTopSpeed: 14,
  /** Speed lost per second on grass while above that. Must be higher than acceleration. */
  grassDrag: 36,
  /** Grip on grass. Lower makes the grass more slippery. */
  grassGrip: 0.06,
};

export const TRACK = {
  /** Curve pieces between two track points. Higher is rounder but slower to check. */
  smoothness: 24,
  /** How far checkpoints and the finish line reach past the road on each side. */
  gateMargin: 4,
  /** How far before the start line the car waits. */
  startDistance: 15,
};

/** Raise this by 1 after changing the driving or the track, so unfair old best laps are ignored. */
export const LAP_RULES_VERSION = 2;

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

export const ROAD = {
  /** Width of the white line along each edge. */
  edgeWidth: 0.35,
  /** Width of the red and white kerbs. */
  kerbWidth: 1.1,
  /** Length of each red or white kerb block. */
  kerbBlock: 2,
  /** Corners tighter than this radius get kerbs. Higher adds more kerbs. */
  kerbRadius: 38,
  /** How far a piece of road may reach from its middle. Too low makes road vanish at the screen edge. */
  pieceReach: 45,
};

export const CHECKPOINT = {
  /** Thickness of the line across the road. Changes only how it looks. */
  lineWidth: 0.5,
  /** Size of the posts at both ends. Changes only how they look. */
  postRadius: 0.8,
};

export const SKID = {
  /** Sideways speed that leaves marks, in m/s. Lower leaves more marks. */
  minSidewaysSpeed: 7,
  /** Steps covered by one mark. Higher draws faster but makes curves less round. */
  stepsPerMark: 3,
  /** Most marks kept. Higher keeps them longer but costs drawing time. */
  maxMarks: 500,
  /** Width of one mark. */
  width: 0.35,
};

export const SCREEN = {
  /** How long messages such as NEW BEST stay on screen, in seconds. */
  noticeTime: 2.5,
  /** Size of the longest side of the minimap, in pixels. */
  minimapSize: 170,
};
