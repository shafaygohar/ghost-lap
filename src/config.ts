// Every tuning number in the game lives here.
// Distances are in metres, times in seconds and angles in radians.

/** How often the simulation updates. Changing it breaks saved replays. */
export const STEPS_PER_SECOND = 60;
/** How much game time one step covers, in seconds. */
export const STEP_TIME = 1 / STEPS_PER_SECOND;
/** Longest time one screen frame may count for. Stops a huge jump after a pause. */
export const MAX_FRAME_TIME = 0.25;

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

export const CAR = {
  /** How far the rear wheels are behind the middle, and to each side. Smoke and skid marks start there. */
  rearWheelBack: 1.42,
  rearWheelSide: 1.02,
  /** How far the front wheels turn when steering, in radians. Changes only how the car looks. */
  wheelTurn: 0.45,
  /** How far the cabin leans in a slide, per m/s of sideways speed, and at most. Only looks. */
  leanPerSpeed: 0.012,
  maxLean: 0.16,
  /** How far the cabin moves forwards when braking. Only looks. */
  brakeDive: 0.04,
  /** Direction the car faces at the start. 0 is right, -PI / 2 is up. */
  startHeading: -Math.PI / 2,
};

export const VIEW = {
  /** Zoom. Higher makes the car bigger and shows less of the world. */
  pixelsPerMetre: 14,
  /** How many seconds ahead of the car the camera looks. Higher shows more road. */
  lookAheadTime: 0.3,
  /** How quickly the camera glides to its new place. Higher is snappier. */
  cameraSpeed: 4,
  /** Seconds between updates of the FPS number. Higher is steadier but slower to react. */
  fpsUpdateTime: 0.5,
};

export const WORLD = {
  /** Width of the mown stripes in the grass. Smaller makes speed look faster. */
  stripeWidth: 9,
  /** How far shadows fall, per metre of height. Higher means a lower sun. */
  sunX: 0.75,
  sunY: 0.6,
  /** How far the sand in corners reaches past the road. */
  sandWidth: 5,
  /** Size of one square picture of the road. Smaller uses less memory but needs more copies. */
  tileSize: 32,
  /** Sharpest road pictures, in picture pixels per screen unit. Higher uses much more memory. */
  maxTileSharpness: 1.5,

  /** Free space between the road and the nearest leaves. */
  treeGap: 7,
  /** How far the forest reaches around the track. */
  treeBorder: 60,
  /** How much treetops move faster than the ground. Higher makes them look taller. */
  treeDepth: 0.07,
  /** Change this number to plant the trees in other places. */
  treeSeed: 71,

  /** The grandstand beside the start line. */
  standDistance: 21,
  standLength: 42,
  standDepth: 9,
};

/** How each kind of scenery is spread out. */
export const PLANTING = {
  /**
   * spacing: average gap between things. Lower plants more.
   * jitter: 0 puts everything in neat rows, 1 mixes the places up.
   * minRadius and extraRadius: size of the smallest, and how much bigger the largest is.
   * density: from -2 (nearly empty) to 2 (full everywhere).
   */
  autumn: { spacing: 7, jitter: 1, minRadius: 2.4, extraRadius: 2.6, density: 0 },
  canyon: { spacing: 9, jitter: 1, minRadius: 1.3, extraRadius: 3.2, density: -0.35 },
  docks: { spacing: 12.5, jitter: 0.12, minRadius: 5.4, extraRadius: 0.5, density: 0.45 },
  pines: { spacing: 6.4, jitter: 1, minRadius: 2.2, extraRadius: 2.4, density: 0.5 },
};

export const NIGHT = {
  /** Average distance between lamps along the road. Lower makes the track brighter. */
  lampSpacing: 36,
  /** How far lamps stand from the edge of the road. */
  lampGap: 6.5,
  /** How far lamps reach. */
  lampRadius: 19,
  /** How strongly lamps colour the ground, from 0 to 1. */
  lampColour: 0.34,
  /** Length and width of the headlight beam. */
  beamLength: 38,
  beamWidth: 26,
  /** The darkness is painted this many times smaller, because it is soft anyway. Higher is faster. */
  shrink: 4,
};

export const SMOKE = {
  /** Chance per step that a sliding wheel makes a puff. Higher makes thicker smoke. */
  amount: 0.55,
  /** Seconds until a puff is gone. */
  lifeTime: 0.9,
  /** How big puffs grow, in metres. */
  size: 2.4,
  /** How solid new puffs look, from 0 to 1. */
  strength: 0.32,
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
  /** How far a piece of road may reach from its middle. Too low leaves gaps in the road pictures. */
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

export const GHOST = {
  /** How solid the ghost looks, from 0 (invisible) to 1. */
  strength: 0.62,
  /** How strongly the ghost is coloured pale blue, from 0 to 1. */
  paleness: 0.5,
  /** How far the soft light around the ghost reaches on night tracks, in metres. */
  lightRadius: 7,
  /** Longest run that is recorded, in steps. 108000 is 30 minutes without a restart. */
  maxSteps: 108_000,
  /** Steps between updates of the live gap. Higher is calmer to read, lower reacts sooner. */
  gapUpdateSteps: 6,
  /** How many pieces of the centre line to search on each side of the last place. One is 1 to 2 metres. */
  searchPieces: 20,
};

export const SCREEN = {
  /** How long messages such as NEW BEST stay on screen, in seconds. */
  noticeTime: 2.5,
  /** Size of the longest side of the minimap, in pixels. */
  minimapSize: 170,
  /** How far the car moves to the right while the menu is open, in metres. */
  menuShift: 13,
};

export const SOUND = {
  /** Loudness of everything together, from 0 to 1. */
  volume: 0.7,
  /** Loudness of single groups. */
  musicVolume: 0.5,
  effectVolume: 0.8,
  screechVolume: 0.55,
  /** Speed of the menu song. */
  beatsPerMinute: 116,
  /** Sideways speed above the start of a skid at which the tyres are loudest, in m/s. */
  fullScreechSpeed: 9,
  /** How far the speed must fall into the lower gear before shifting down, in parts of a gear. */
  shiftDownDelay: 0.25,
  /** Boost must rise by more steps than this to play its sound again. */
  newBoostSteps: 5,
  /** How fast the engine turns at top speed in the last gear. Below 1 the long top-speed note is less shrill. */
  lastGearTop: 0.8,
};

/** How one engine sounds. */
export interface EngineVoice {
  wave: "sawtooth" | "square";
  /** Pitch when parked and just before shifting up, in hertz. */
  idlePitch: number;
  topPitch: number;
  gears: number;
  /** Strength of the extra wave one octave lower. Higher sounds heavier. */
  rumble: number;
  /** How far the filter opens, as a multiple of the pitch. Higher is sharper. */
  brightness: number;
  volume: number;
}

/** A deep growl. */
export const EMBER_ENGINE: EngineVoice = {
  wave: "sawtooth",
  idlePitch: 48,
  topPitch: 165,
  gears: 5,
  rumble: 0.6,
  brightness: 7,
  volume: 0.24,
};

/** A high scream with more gears than the others. */
export const NEEDLE_ENGINE: EngineVoice = {
  wave: "sawtooth",
  idlePitch: 80,
  topPitch: 390,
  gears: 6,
  rumble: 0.25,
  brightness: 5,
  volume: 0.28,
};

/** A hollow, buzzing rally sound. It has few gears, because it speeds up so quickly. */
export const GECKO_ENGINE: EngineVoice = {
  wave: "square",
  idlePitch: 62,
  topPitch: 235,
  gears: 4,
  rumble: 0.4,
  brightness: 4,
  volume: 0.17,
};
