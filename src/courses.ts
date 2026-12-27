import type { TrackData } from "@ghost-lap/simulation/track";
import { CANYON_TRACK } from "@ghost-lap/simulation/tracks/canyon";
import { DOCKS_TRACK } from "@ghost-lap/simulation/tracks/docks";
import { FIRST_TRACK } from "@ghost-lap/simulation/tracks/firstTrack";
import { PINES_TRACK } from "@ghost-lap/simulation/tracks/pines";
import { AUTUMN, CANYON, DOCKS, PINES, type Theme } from "./render/themes";

/** One entry in the menu: a track together with its name and its look. */
export interface Course {
  name: string;
  data: TrackData;
  theme: Theme;
}

/** All tracks in menu order. To add a track, add one line here. */
export const COURSES: Course[] = [
  { name: "Maple Ring", data: FIRST_TRACK, theme: AUTUMN },
  { name: "Copper Canyon", data: CANYON_TRACK, theme: CANYON },
  { name: "Neon Docks", data: DOCKS_TRACK, theme: DOCKS },
  { name: "Moonlit Pines", data: PINES_TRACK, theme: PINES },
];
