import { BOOST } from "@ghost-lap/simulation/config";
import { SOUND } from "../config";
import { keyToPitch, playNoise, playNote } from "./notes";

/** Plays piano keys one after another, a fixed time apart. */
function playKeys(out: AudioNode, wave: OscillatorType, keys: number[], gap: number, length: number, volume: number): void {
  keys.forEach((key, index) => {
    const start = out.context.currentTime + index * gap;
    playNote(out, { wave, pitch: keyToPitch(key), start, length, volume: volume * SOUND.effectVolume });
  });
}

/** Two quick rising bell notes. */
export function playCheckpoint(out: AudioNode): void {
  playKeys(out, "triangle", [81, 88], 0.07, 0.35, 0.5);
}

/** A rising chord. A new best lap climbs higher and ends with a long chord. */
export function playValidLap(out: AudioNode, isNewBest: boolean): void {
  playKeys(out, "triangle", [72, 76, 79, 84], 0.09, 0.6, 0.5);
  if (isNewBest) {
    const later = new DelayNode(out.context, { delayTime: 0.36 });
    later.connect(out);
    playKeys(later, "triangle", [88, 91, 96], 0.09, 0.9, 0.45);
    playKeys(later, "sawtooth", [60, 67, 72], 0, 1.2, 0.09);
  }
}

/** Two low, falling notes: clearly a "no". */
export function playInvalidLap(out: AudioNode): void {
  playKeys(out, "square", [55, 49], 0.2, 0.5, 0.3);
  playKeys(out, "sawtooth", [43, 37], 0.2, 0.55, 0.4);
}

/** A short tick for moving through the menu. */
export function playClick(out: AudioNode, noise: AudioBuffer, pitch: number): void {
  const start = out.context.currentTime;
  const volume = SOUND.effectVolume;
  playNote(out, { wave: "square", pitch, endPitch: pitch * 0.7, start, length: 0.06, volume: volume * 0.35 });
  playNoise(out, noise, { filter: "highpass", pitch: 4000, start, length: 0.03, volume: volume * 0.5 });
}

/** Two quick notes for pressing Drive. */
export function playDrive(out: AudioNode): void {
  playKeys(out, "square", [64, 76], 0.08, 0.2, 0.18);
}

/** A rush of air and a rising tone, as long as the boost itself. */
export function playBoost(out: AudioNode, noise: AudioBuffer): void {
  const start = out.context.currentTime;
  const length = BOOST.time;
  const volume = SOUND.effectVolume;
  playNoise(out, noise, { filter: "bandpass", pitch: 350, endPitch: 3800, start, length, hold: length * 0.6, volume: volume * 0.8 });
  playNote(out, { wave: "sawtooth", pitch: 90, endPitch: 520, start, length: length * 0.8, hold: length * 0.4, volume: volume * 0.16 });
  playNote(out, { wave: "sine", pitch: 130, endPitch: 40, start, length: 0.35, volume: volume * 0.9 });
}
