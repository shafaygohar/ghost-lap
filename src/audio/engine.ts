import { clamp } from "@ghost-lap/simulation/math";
import { SOUND, type EngineVoice } from "../config";

/**
 * Chooses the gear for a speed. speedPart is 0 when parked and 1 at top speed.
 * It shifts down a little later than up, so it does not jump between two gears.
 */
export function nextGear(gear: number, speedPart: number, gears: number): number {
  const place = speedPart * gears;
  if (place > gear + 1) {
    return Math.min(gear + 1, gears - 1);
  }
  if (place < gear - SOUND.shiftDownDelay) {
    return gear - 1;
  }
  return gear;
}

/** How fast the engine turns, from 0 (idle) to 1 (just before shifting up). A boost goes above 1. */
export function engineSpeed(gear: number, speedPart: number, gears: number): number {
  const topOfGear = (gear + 1) / gears;
  // After shifting up the engine turns slower, but never as slow as when parked.
  const turning = clamp(speedPart / topOfGear, 0, 1.3);
  // The last gear is longer, because the car spends most of the lap in it.
  return gear === gears - 1 ? turning * SOUND.lastGearTop : turning;
}

/** The sound of one running engine: three waves through one filter. */
export class Engine {
  private readonly context: BaseAudioContext;
  private readonly voice: EngineVoice;
  private readonly waves: { source: OscillatorNode; times: number }[];
  private readonly filter: BiquadFilterNode;
  private readonly volume: GainNode;
  private gear = 0;

  constructor(out: AudioNode, voice: EngineVoice) {
    const context = out.context;
    this.context = context;
    this.voice = voice;
    this.volume = new GainNode(context, { gain: 0 });
    this.filter = new BiquadFilterNode(context, { type: "lowpass", frequency: 400, Q: 2 });
    this.filter.connect(this.volume).connect(out);

    // The second wave is slightly out of tune, which sounds rough. The third is one octave lower.
    this.waves = [1, 1.013, 0.5].map((times) => {
      const source = new OscillatorNode(context, { type: voice.wave, frequency: voice.idlePitch * times });
      const share = new GainNode(context, { gain: times === 0.5 ? voice.rumble : 0.35 });
      source.connect(share).connect(this.filter);
      source.start();
      return { source, times };
    });
  }

  /** Call once per frame. speedPart is 0 when parked and 1 at top speed. */
  update(speedPart: number, accelerating: boolean): void {
    const { idlePitch, topPitch, gears, brightness } = this.voice;
    this.gear = nextGear(this.gear, speedPart, gears);
    const turning = engineSpeed(this.gear, speedPart, gears);

    const pitch = idlePitch + (topPitch - idlePitch) * turning;
    for (const { source, times } of this.waves) {
      this.slideTo(source.frequency, pitch * times);
    }
    // With the pedal down, the filter opens and the engine gets louder and brighter.
    this.slideTo(this.filter.frequency, pitch * (accelerating ? brightness : brightness * 0.45));
    this.slideTo(this.volume.gain, this.voice.volume * (accelerating ? 1 : 0.5));
  }

  silence(): void {
    this.gear = 0;
    this.slideTo(this.volume.gain, 0);
  }

  /** Stops the sound for good. Call it before changing to another car. */
  stop(): void {
    this.waves.forEach(({ source }) => source.stop());
    this.volume.disconnect();
  }

  /** Moves a value smoothly, because sudden changes crackle. */
  private slideTo(value: AudioParam, target: number): void {
    value.setTargetAtTime(target, this.context.currentTime, 0.04);
  }
}
