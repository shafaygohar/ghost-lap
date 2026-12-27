import { clamp } from "@ghost-lap/simulation/math";
import { SKID, SOUND } from "../config";

/** How loud the tyres screech, from 0 to 1. It starts together with the smoke and skid marks. */
export function screechAmount(sidewaysSpeed: number): number {
  const tooMuch = Math.abs(sidewaysSpeed) - SKID.minSidewaysSpeed;
  return clamp(tooMuch / SOUND.fullScreechSpeed, 0, 1);
}

/** Tyre screech: a high, unsteady tone mixed with hiss. It runs all the time, but is mostly silent. */
export class Tyres {
  private readonly context: BaseAudioContext;
  private readonly volume: GainNode;
  private readonly tones: OscillatorNode[];

  constructor(out: AudioNode, noise: AudioBuffer) {
    const context = out.context;
    this.context = context;
    this.volume = new GainNode(context, { gain: 0 });
    this.volume.connect(out);

    const hiss = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const hissFilter = new BiquadFilterNode(context, { type: "bandpass", frequency: 1900, Q: 1.2 });
    hiss.connect(hissFilter).connect(new GainNode(context, { gain: 0.7 })).connect(this.volume);
    hiss.start();

    // Slow hiss pushes the pitch up and down, so the tone never sounds like a flute.
    const shake = new AudioBufferSourceNode(context, { buffer: noise, loop: true, playbackRate: 0.02 });
    const shakeAmount = new GainNode(context, { gain: 70 });
    shake.connect(shakeAmount);
    shake.start();

    const toneFilter = new BiquadFilterNode(context, { type: "bandpass", frequency: 1300, Q: 1.5 });
    toneFilter.connect(new GainNode(context, { gain: 0.3 })).connect(this.volume);
    this.tones = [820, 1090].map((pitch) => {
      const tone = new OscillatorNode(context, { type: "sawtooth", frequency: pitch });
      shakeAmount.connect(tone.frequency);
      tone.connect(toneFilter);
      tone.start();
      return tone;
    });
  }

  /** Call once per frame with an amount from 0 to 1. */
  update(amount: number): void {
    const now = this.context.currentTime;
    this.volume.gain.setTargetAtTime(amount * SOUND.screechVolume, now, 0.05);
    // Harder slides scream higher.
    this.tones.forEach((tone) => tone.detune.setTargetAtTime(amount * 300, now, 0.08));
  }
}
