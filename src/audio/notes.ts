/** One short tone. Times are in seconds. */
export interface Note {
  wave: OscillatorType;
  /** Pitch in hertz. The pitch glides to endPitch if there is one. */
  pitch: number;
  endPitch?: number;
  start: number;
  length: number;
  /** Seconds at full volume before it starts to fade. 0 if left out. */
  hold?: number;
  volume: number;
}

/** One short burst of noise. The filter lets only sound around its pitch through. */
export interface NoiseBurst {
  filter: BiquadFilterType;
  pitch: number;
  endPitch?: number;
  start: number;
  length: number;
  /** Seconds at full volume before it starts to fade. 0 if left out. */
  hold?: number;
  volume: number;
}

/** Plays one tone: it starts at once and then fades out, like a plucked string. */
export function playNote(out: AudioNode, note: Note): void {
  const source = new OscillatorNode(out.context, { type: note.wave, frequency: note.pitch });
  glide(source.frequency, note);
  source.connect(fadingVolume(out, note));
  source.start(note.start);
  source.stop(note.start + note.length);
}

export function playNoise(out: AudioNode, noise: AudioBuffer, burst: NoiseBurst): void {
  const source = new AudioBufferSourceNode(out.context, { buffer: noise, loop: true });
  const filter = new BiquadFilterNode(out.context, { type: burst.filter, frequency: burst.pitch });
  glide(filter.frequency, burst);
  source.connect(filter).connect(fadingVolume(out, burst));
  source.start(burst.start);
  source.stop(burst.start + burst.length);
}

/** Two seconds of random numbers. Random numbers played as sound are a hiss. */
export function makeNoise(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** Pitch of a piano key in hertz. 69 is the A above middle C. 12 keys higher is twice the pitch. */
export function keyToPitch(key: number): number {
  return 440 * 2 ** ((key - 69) / 12);
}

function glide(pitch: AudioParam, sound: Note | NoiseBurst): void {
  if (sound.endPitch !== undefined) {
    pitch.setValueAtTime(sound.pitch, sound.start);
    pitch.exponentialRampToValueAtTime(sound.endPitch, sound.start + sound.length);
  }
}

function fadingVolume(out: AudioNode, { start, length, volume, hold = 0 }: Note | NoiseBurst): GainNode {
  const gain = new GainNode(out.context, { gain: 0 });
  gain.gain.setValueAtTime(0, start);
  // Rising for a few milliseconds instead of jumping avoids a click.
  gain.gain.linearRampToValueAtTime(volume, start + 0.006);
  gain.gain.setValueAtTime(volume, start + 0.006 + hold);
  gain.gain.exponentialRampToValueAtTime(0.0005, start + length);
  gain.connect(out);
  return gain;
}
