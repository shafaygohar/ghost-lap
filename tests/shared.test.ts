import { CAR_MODELS } from "@ghost-lap/simulation/cars";
import { startRace, stepRace } from "@ghost-lap/simulation/race";
import { buildTrack } from "@ghost-lap/simulation/track";
import { TRACK_LIST } from "@ghost-lap/simulation/trackList";
import { describe, expect, it } from "vitest";
import { CARS } from "../src/cars";
import { COURSES } from "../src/courses";
import { robotDrive } from "./testDriver";

// Fingerprints of every car position in a 45 second drive. The smallest difference gives another
// fingerprint. They were made before the simulation became its own package.
const FINGERPRINTS: Record<string, string> = {
  "ember first-track": "d6800e928a8fba338bca4b7ca8feef5b43833fbfeaeec1267e049e0aa6026eb2",
  "ember copper-canyon": "e0ada5a7a5ada572d7e1fdc27e1f86c8935bdc52c100dac9fa323106004e9d3b",
  "ember neon-docks": "7d2e4e2ed6cd528f1f018d3713501c50d8edb08fb87d56a109b78605219ecf0c",
  "ember moonlit-pines": "c90b8c6a1289e9fcbaa5e120ca4591587a3a848f84ed0889dc5da98ae2334c12",
  "needle first-track": "ab2cf7de6b45765bdf9c443ead8f16361d16d6d68d6646e344b6db264ecc9f37",
  "needle copper-canyon": "c86b2938e581eb7c35a88662cb14db82e60c1e94d2a400c48b05792a18620db7",
  "needle neon-docks": "8aa15bba018b59faabdd5c76d4f1a79cc03ea3d07ea4593e9e7f8acbd565c779",
  "needle moonlit-pines": "de3703c74e84ce2945ef5c5e4d73798fbfb67b5119502710980cb4e64fdfc832",
  "gecko first-track": "2b9725801217b58e15da1e544a99e114b035aef08af65a43f6f5941c3279c8c6",
  "gecko copper-canyon": "7c263f1cec98bfcd1b7830f000f7da1d1890abc69d9b2f8832731103bc2b74b4",
  "gecko neon-docks": "a26cd70544bd80884ff44fad3a64774cbebf1699a5f410e51e361cbb558eb689",
  "gecko moonlit-pines": "ea382ca7ea26e18afc7a9ee226d6e8859b3d8d078b059b4b019b169d16151296",
};

/** Joins all numbers of a drive and turns them into one short fingerprint (SHA-256). */
async function fingerprint(numbers: number[]): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new Float64Array(numbers));
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

describe("the simulation shared by the game and the server", () => {
  it("has the same cars and tracks as the menu", () => {
    expect(CARS.map(({ id, version, driving }) => ({ id, version, driving }))).toEqual(CAR_MODELS);
    expect(COURSES.map(({ data }) => data)).toEqual(TRACK_LIST);
  });

  const pairs = CAR_MODELS.flatMap((car) => TRACK_LIST.map((data) => ({ name: `${car.id} ${data.id}`, car, data })));
  it.each(pairs)("still drives exactly the same: $name", async ({ name, car, data }) => {
    const track = buildTrack(data);
    let race = startRace(track, car.driving);
    const numbers: number[] = [];
    for (const input of robotDrive(track, 45, car.driving).inputs) {
      race = stepRace(race, input, track, car.driving).race;
      const { x, y, vx, vy, heading, grip, boost } = race.car;
      numbers.push(x, y, vx, vy, heading, grip, boost);
    }
    expect(await fingerprint(numbers)).toBe(FINGERPRINTS[name]);
  });
});
