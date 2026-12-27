import { SOUND } from "../config";
import { keyToPitch, playNoise, playNote } from "./notes";
import { BARS, STEPS_PER_BAR, TUNE } from "./song";

/** Seconds per step. There are 4 steps in one beat. */
const STEP_LENGTH = 60 / SOUND.beatsPerMinute / 4;
/** Notes are handed to the browser this many seconds early, so slow frames cannot make them late. */
const PLAN_AHEAD = 0.2;

/** Plays the theme song in a loop. */
export class Music {
  private readonly noise: AudioBuffer;
  private readonly volume: GainNode;
  private playing = false;
  private step = 0;
  private nextStepTime = 0;

  constructor(out: AudioNode, noise: AudioBuffer) {
    this.noise = noise;
    this.volume = new GainNode(out.context, { gain: 0 });
    this.volume.connect(out);

    // An echo that gets quieter each time makes the tune sound wide and ghostly.
    const echo = new DelayNode(out.context, { delayTime: STEP_LENGTH * 3 });
    const echoVolume = new GainNode(out.context, { gain: 0.3 });
    this.volume.connect(echo).connect(echoVolume).connect(echo);
    echoVolume.connect(out);
  }

  /** Starts the song from the beginning. */
  start(): void {
    const now = this.volume.context.currentTime;
    this.playing = true;
    this.step = 0;
    this.nextStepTime = now + 0.05;
    this.fadeTo(SOUND.musicVolume, 0.05);
  }

  /** Fades the song out. */
  stop(): void {
    this.playing = false;
    this.fadeTo(0, 0.15);
  }

  /** Plans the notes of the next moments. Call it once per frame. */
  update(): void {
    const now = this.volume.context.currentTime;
    while (this.playing && this.nextStepTime < now + PLAN_AHEAD) {
      this.playStep(this.step, this.nextStepTime);
      this.step = (this.step + 1) % (BARS.length * STEPS_PER_BAR);
      this.nextStepTime += STEP_LENGTH;
    }
  }

  private playStep(songStep: number, start: number): void {
    const bar = Math.floor(songStep / STEPS_PER_BAR);
    const step = songStep % STEPS_PER_BAR;
    const { bass, chord } = BARS[bar];
    const out = this.volume;

    // Bass on every second step. Every fourth of these jumps up one octave.
    if (step % 2 === 0) {
      const pitch = keyToPitch(step % 8 === 6 ? bass + 12 : bass);
      playNote(out, { wave: "triangle", pitch, start, length: STEP_LENGTH * 1.9, volume: 0.5 });
      playNote(out, { wave: "sawtooth", pitch, start, length: STEP_LENGTH * 1.2, volume: 0.09 });
    }

    // The chord, one note at a time, going up and down.
    const order = [0, 1, 2, 3, 2, 1];
    const pitch = keyToPitch(chord[order[songStep % order.length]] + 12);
    playNote(out, { wave: "square", pitch, start, length: STEP_LENGTH * 1.4, volume: 0.045 });

    const key = TUNE[bar][step];
    if (key !== 0) {
      playNote(out, { wave: "triangle", pitch: keyToPitch(key), start, length: STEP_LENGTH * 6, volume: 0.32 });
      playNote(out, { wave: "sawtooth", pitch: keyToPitch(key) * 1.004, start, length: STEP_LENGTH * 4, volume: 0.05 });
    }

    // Drums: a kick on every beat, a snare on beats 2 and 4, and a hi-hat in between.
    if (step % 4 === 0) {
      playNote(out, { wave: "sine", pitch: 140, endPitch: 42, start, length: 0.22, volume: 0.75 });
    }
    if (step % 8 === 4) {
      playNoise(out, this.noise, { filter: "bandpass", pitch: 1700, start, length: 0.16, volume: 0.4 });
    }
    if (step % 4 === 2) {
      playNoise(out, this.noise, { filter: "highpass", pitch: 7500, start, length: 0.05, volume: 0.16 });
    }
  }

  private fadeTo(volume: number, time: number): void {
    this.volume.gain.setTargetAtTime(volume, this.volume.context.currentTime, time);
  }
}
