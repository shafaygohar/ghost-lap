import { CARS } from "../cars";
import { COURSES } from "../courses";

/** What a challenge link opens. Track and car are places in the lists of the menu. */
export interface Challenge {
  track: number;
  car: number;
  player: string;
}

/** Page is the address of the game. The link always leads to the newest best lap of the player. */
export function makeChallengeLink(page: string, track: string, car: string, player: string): string {
  return `${page}?${new URLSearchParams({ track, car, player })}`;
}

/** Reads the part of the address after the "?". Returns null if it is not a challenge for this game. */
export function readChallenge(search: string): Challenge | null {
  const parts = new URLSearchParams(search);
  const track = COURSES.findIndex(({ data }) => data.id === parts.get("track"));
  const car = CARS.findIndex(({ id }) => id === parts.get("car"));
  const player = parts.get("player");
  return track === -1 || car === -1 || player === null ? null : { track, car, player };
}
