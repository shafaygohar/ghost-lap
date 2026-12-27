import type { TrackData } from "./track.ts";
import { CANYON_TRACK } from "./tracks/canyon.ts";
import { DOCKS_TRACK } from "./tracks/docks.ts";
import { FIRST_TRACK } from "./tracks/firstTrack.ts";
import { PINES_TRACK } from "./tracks/pines.ts";

/** Every track there is. The server only accepts laps on these. */
export const TRACK_LIST: TrackData[] = [FIRST_TRACK, CANYON_TRACK, DOCKS_TRACK, PINES_TRACK];
