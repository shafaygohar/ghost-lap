// The theme song as plain data. Numbers are piano keys: 60 is middle C, and 0 is a rest.
// One bar has 16 short steps. The song has 8 bars and then starts again.

/** The lowest note and the chord of each bar. */
export const BARS = [
  { bass: 45, chord: [57, 60, 64, 71] }, // A minor, with an open, lonely extra note.
  { bass: 41, chord: [57, 60, 65, 69] }, // F major
  { bass: 48, chord: [55, 60, 64, 71] }, // C major
  { bass: 43, chord: [55, 59, 62, 69] }, // G major
  { bass: 45, chord: [57, 60, 64, 71] }, // A minor
  { bass: 41, chord: [57, 60, 65, 72] }, // F major
  { bass: 38, chord: [57, 62, 65, 69] }, // D minor
  { bass: 40, chord: [56, 59, 64, 68] }, // E major pulls back to the start.
];

/** The tune: 16 steps for each bar. */
export const TUNE = [
  [76, 0, 0, 0, 0, 0, 74, 0, 72, 0, 0, 0, 71, 0, 72, 0],
  [69, 0, 0, 0, 0, 0, 0, 0, 0, 0, 72, 0, 74, 0, 72, 0],
  [79, 0, 0, 0, 0, 0, 76, 0, 74, 0, 0, 0, 76, 0, 0, 0],
  [74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 71, 0, 72, 0, 74, 0],
  [76, 0, 0, 0, 0, 0, 74, 0, 72, 0, 0, 0, 76, 0, 79, 0],
  [81, 0, 0, 0, 0, 0, 79, 0, 77, 0, 0, 0, 76, 0, 72, 0],
  [77, 0, 0, 0, 76, 0, 0, 0, 74, 0, 0, 0, 72, 0, 74, 0],
  [71, 0, 0, 0, 0, 0, 0, 0, 68, 0, 71, 0, 74, 0, 76, 0],
];

export const STEPS_PER_BAR = 16;
