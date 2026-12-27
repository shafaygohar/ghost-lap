import { BOOST, DRIVING, type Driving } from "@ghost-lap/simulation/config";
import { startRace, stepRace, type RaceState } from "@ghost-lap/simulation/race";
import type { LapEvent } from "@ghost-lap/simulation/lap";
import type { Track } from "@ghost-lap/simulation/track";
import type { CarInput } from "@ghost-lap/simulation/types";

/** Difference between two angles, from -PI to PI. */
function angleBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** A simple robot that follows the middle of the road, and brakes before corners. */
export function robotInput(race: RaceState, track: Track, driving: Driving = DRIVING): CarInput {
  const { car } = race;
  const line = track.centreLine;
  const speed = Math.hypot(car.vx, car.vy);

  let nearest = 0;
  for (let i = 1; i < line.length; i++) {
    if (distance(line[i], car) < distance(line[nearest], car)) {
      nearest = i;
    }
  }

  /** How far the car must turn to face a point this many metres further on. */
  function turnTowards(metres: number): number {
    let i = nearest;
    let travelled = 0;
    while (travelled < metres) {
      const next = (i + 1) % line.length;
      travelled += distance(line[i], line[next]);
      i = next;
    }
    return angleBetween(car.heading, Math.atan2(line[i].y - car.y, line[i].x - car.x));
  }

  const turn = turnTowards(6 + speed * 0.25);
  const cornerAhead = Math.abs(turnTowards(10 + speed * 0.7));
  const topSpeed = driving.topSpeed + (car.boost > 0 ? BOOST.extraSpeed : 0);
  const tooFast = speed > topSpeed - cornerAhead * 22 && speed > 14;
  return {
    accelerate: !tooFast,
    brake: tooFast,
    left: turn < -0.04,
    right: turn > 0.04,
    handbrake: false,
  };
}

/** Lets the robot drive, and returns the inputs it used and the events that happened. */
export function robotDrive(
  track: Track,
  seconds: number,
  driving: Driving = DRIVING,
): { inputs: CarInput[]; events: LapEvent[] } {
  const inputs: CarInput[] = [];
  const events: LapEvent[] = [];
  let race = startRace(track, driving);
  for (let i = 0; i < seconds * 60; i++) {
    const input = robotInput(race, track, driving);
    const result = stepRace(race, input, track, driving);
    race = result.race;
    inputs.push(input);
    if (result.event !== null) {
      events.push(result.event);
    }
  }
  return { inputs, events };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
