import type { LapEvent } from "@ghost-lap/simulation/lap";
import { SOUND, type EngineVoice } from "../config";
import * as effects from "./effects";
import { Engine } from "./engine";
import { Music } from "./music";
import { makeNoise } from "./notes";
import { screechAmount, Tyres } from "./tyres";

/** What the car is doing right now, as far as it can be heard. */
export interface CarSounds {
  /** 0 when parked, 1 at top speed. */
  speedPart: number;
  accelerating: boolean;
  /** How fast the car slides over the road, in m/s. 0 on grass, which does not screech. */
  sidewaysOnRoad: number;
  /** Steps of boost that are left. */
  boost: number;
}

/**
 * All sound of the game. It only listens: nothing here can change the driving.
 * Sounds are made of parts that are connected like cables: source, filter, volume, speakers.
 */
export class Sound {
  private readonly context = new AudioContext();
  private readonly speakers: GainNode;
  private readonly noise: AudioBuffer;
  private readonly music: Music;
  private readonly tyres: Tyres;
  private engine: Engine;
  private lastBoost = 0;
  private boostRising = false;
  private muted = false;

  constructor(voice: EngineVoice) {
    // The compressor turns loud moments down, so many sounds together do not distort.
    const compressor = new DynamicsCompressorNode(this.context, { threshold: -14, ratio: 6 });
    this.speakers = new GainNode(this.context, { gain: SOUND.volume });
    this.speakers.connect(compressor).connect(this.context.destination);

    this.noise = makeNoise(this.context);
    this.music = new Music(this.speakers, this.noise);
    this.tyres = new Tyres(this.speakers, this.noise);
    this.engine = new Engine(this.speakers, voice);
  }

  /** Browsers stay silent until the first key press or click. Call this on every one of them. */
  wakeUp(): void {
    if (this.context.state === "suspended" && !document.hidden) {
      void this.context.resume();
    }
  }

  /** Stops everything while the player looks at another tab. */
  pause(): void {
    void this.context.suspend();
  }

  toggleMute(): void {
    this.muted = !this.muted;
    const volume = this.muted ? 0 : SOUND.volume;
    this.speakers.gain.setTargetAtTime(volume, this.context.currentTime, 0.02);
  }

  /** Changes to the engine of another car. */
  setEngine(voice: EngineVoice): void {
    this.engine.stop();
    this.engine = new Engine(this.speakers, voice);
  }

  openMenu(): void {
    this.music.start();
  }

  startDriving(): void {
    this.music.stop();
    effects.playDrive(this.speakers);
  }

  clickTrack(): void {
    effects.playClick(this.speakers, this.noise, 1500);
  }

  clickCar(): void {
    effects.playClick(this.speakers, this.noise, 1000);
  }

  /** Plays the sound for something that happened in the lap. */
  handle(event: LapEvent, isNewBest: boolean): void {
    if (event.type === "checkpoint") {
      effects.playCheckpoint(this.speakers);
    } else if (event.type === "finished") {
      effects.playValidLap(this.speakers, isNewBest);
    } else if (event.type === "notCounted") {
      effects.playInvalidLap(this.speakers);
    }
  }

  /** Call once per frame. null means that the menu is open and the car is silent. */
  update(car: CarSounds | null): void {
    this.music.update();
    if (car === null) {
      this.engine.silence();
      this.tyres.update(0);
      this.lastBoost = 0;
      return;
    }

    this.engine.update(car.speedPart, car.accelerating);
    this.tyres.update(screechAmount(car.sidewaysOnRoad));
    // Boost normally counts down, so if it jumps up, the car just reached a pad.
    // The jump can be spread over two frames, but it must sound only once.
    const rising = car.boost > this.lastBoost + SOUND.newBoostSteps;
    if (rising && !this.boostRising) {
      effects.playBoost(this.speakers, this.noise);
    }
    this.boostRising = rising;
    this.lastBoost = car.boost;
  }
}
