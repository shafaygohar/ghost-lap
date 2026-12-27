# Ghost Lap: Milestone 1 plan

## Context
Ghost Lap is a browser drift time-trial game. Milestone 1 is only the driving feel: one car on an empty surface with a grid. Ghosts and server anti-cheat come later, and both replay recorded inputs, so the simulation has to be repeatable from day one.

The folder is empty. Node 26 and npm are installed; Git is not.

**Your choices:** I install Git; only the handbrake starts a drift; drifting costs a little speed; dark asphalt look.

## How it fits together
```
keyboard -> CarInput -> step(state, input) -> new state -> renderer
             60 times per second, always        once per screen frame
```

## Files
| File | What it does |
|---|---|
| `index.html`, `src/main.ts` | The page, and the code that connects all the parts |
| `src/config.ts` | Every tuning number, each with a comment |
| `src/simulation/types.ts` | `CarState` (position, velocity, heading, grip) and `CarInput` (five booleans) |
| `src/simulation/math.ts` | Small helpers: `clamp`, `moveToward` |
| `src/simulation/trig.ts` | Shared sin/cos lookup table |
| `src/simulation/step.ts` | The pure function `step(state, input)` |
| `src/input/keyboard.ts` | Turns key events into a `CarInput` |
| `src/game/fixedStepper.ts` | Turns uneven frame times into a whole number of 1/60 s steps |
| `src/render/renderer.ts` | Canvas size and drawing order |
| `src/render/grid.ts`, `car.ts`, `hud.ts` | Draw the grid, the car, and the speed and debug panel |
| `src/render/camera.ts` | Smooth look-ahead camera |
| `src/render/interpolate.ts` | Blends the last two states for smooth drawing |
| `tests/*.test.ts` | Vitest tests |
| `tsconfig.json`, `tsconfig.sim.json` | Strict TypeScript. The second checks `simulation/` with browser types removed, so using the canvas or DOM there is a compile error |
| `docs/DESIGN.md`, `CLAUDE.md` | This design; the rules, commands and working style |

Commands: `npm run dev` (play), `npm test`, `npm run check` (types), `npm run build`.

## Key design decisions
**One simulation step, in order**
1. Turn the car. Turn rate depends on forward speed: zero when stationary, strongest at low speed, weaker at top speed, and reversed when driving backwards.
2. Split velocity into forward and sideways parts, relative to the new heading.
3. Apply throttle, brake/reverse or coasting to the forward part, then limit it.
4. Set grip. The handbrake lowers it at once; after release it climbs back over about 0.4 s, so recovery is gentle.
5. Grip removes part of the sideways speed. This is also what costs speed in a drift. The handbrake adds a little drag.
6. Join the two parts again and move the car.

**The sin/cos table needs care.** Filling it with `Math.sin` would copy each browser's small differences into the table. I will fill it using only `+ - * /`, which give identical results in every browser. For the same reason, the simulation avoids `Math.hypot`, `Math.pow` and `Math.exp`.

**Units** are metres and seconds. Drawing converts to pixels, and the screen shows km/h. Starting values are about 145 km/h top speed and 2.5 s to reach it (later raised to 3.5 s), then tuned by playing.

**Top speed** limits forward speed. In a slide, total speed can briefly read slightly higher because of the sideways part.

**Reset (R)** happens between steps, outside `step`. It replaces both stored states and resets the camera, so the car does not streak across the screen.

**Keys** are all cleared when the window loses focus or the tab is hidden. Shortcuts such as Ctrl+R are left to the browser.

**Long pauses:** one frame counts as at most 0.25 s, so returning to the tab does not trigger a huge catch-up.

**Camera** stays locked to the car plus a smoothed look-ahead offset. Smoothing uses frame time, so it behaves the same at 60 and 144 Hz.

## Build order
After each step I stop, tell you how to test it, suggest a commit message, and wait for your reply. Your function starts as a safe placeholder with a failing test, so the game still runs while you work on it.

| # | Step | You can check | You write |
|---|---|---|---|
| 1 | Install Git; Vite, TypeScript and Vitest setup; `DESIGN.md`, `CLAUDE.md`; blank dark canvas | Page opens, tests run | `toKmh` |
| 2 | Draw the grid and a parked car | Clear front, sharp after resizing | `firstGridLine` |
| 3 | Keyboard input, shown as temporary text | No stuck keys after switching tab | `steerDirection` |
| 4 | Lookup table; accelerate, brake, reverse, top speed (tests only) | Tests pass | `clamp` |
| 5 | Fixed 60 Hz loop, interpolation, reset | Car drives straight and smoothly | `lerp` |
| 6 | Steering and normal grip | Car corners; no turning when parked | `steeringStrength` |
| 7 | Handbrake, grip recovery, repeatability test | Drifts start and recover easily | `moveToward` |
| 8 | Look-ahead camera | Smooth at all speeds | `lookAheadTarget` |
| 9 | Speed display and F1 debug panel | Values make sense while drifting | `averageFps` |
| 10 | Tune the feel together, run the final checks | Everything below | One test: grip returns after a drift |

Step 1 notes: Git is installed with `winget`.

## Verification
- `npm run check`, `npm test` and `npm run build` all pass.
- Tests cover: accelerating, top speed limit, no steering when stationary, handbrake increases sliding, and same inputs giving the same final state.
- A stepper test feeds 10 seconds of 60 Hz and 144 Hz frames and expects the same number of steps, within one for rounding.
- In the browser I drive the car, test every key, resize, switch tabs with a key held, and confirm the console has no errors.
- You judge the feel, on both 60 Hz and 144 Hz if you have a 144 Hz screen.

## Not in this milestone
Tracks, lap timing, ghosts, sign-in, leaderboards, server, sound, skid marks, screen shake, touch controls.

# Milestone 2: a real time trial

## Milestone 2: Context
Milestone 1 gave us a car that feels good on an empty surface. Milestone 2 turns it into a real time trial: one track, fair lap timing and a best time that is remembered.

**Your choices:** GitHub waits until the game is finished, so item 9 (going online) and the "live link" check move to a later milestone. A lap with a missed checkpoint is not counted, and the next lap starts at once.

## Milestone 2: How it fits together
```
keys -> stepRace(race, input, track) -> new race state -> renderer
          1. road or grass?  2. move the car  3. crossed a line?
                                 |
                 "lap finished" event -> best lap -> localStorage
```
The simulation knows nothing about best laps, storage or the screen. It only reports events: started, checkpoint, finished, not counted.

## Milestone 2: Files
| File | What it does |
|---|---|
| `src/simulation/track.ts` (new) | Track type; turns the centre points into a smooth closed road; `isOnRoad`; start position |
| `src/simulation/tracks/firstTrack.ts` (new) | The circuit as pure data: points, road width, checkpoint positions, start heading |
| `src/simulation/lap.ts` (new) | Line crossing, checkpoint order, lap time |
| `src/simulation/race.ts` (new) | `stepRace`: joins car, surface and lap into one pure step |
| `src/simulation/step.ts` | `step` gets a third input, the surface. It defaults to road, so Milestone 1 tests stay unchanged |
| `src/game/lapBoard.ts` (new) | Compares laps and works out the time gained or lost |
| `src/game/storage.ts` (new) | Loads and saves the best lap safely |
| `src/render/road.ts`, `skidMarks.ts`, `minimap.ts` (new) | Draw the road, kerbs and finish line; the skid marks; the minimap |
| `src/render/hud.ts`, `renderer.ts`, `src/main.ts` | Lap times and messages; drawing order; connecting it all |
| `src/config.ts` | New commented numbers: grass, checkpoint width, skid marks, minimap |
| `docs/DESIGN.md` | This design added as a Milestone 2 section |

Reused: `clamp`, `moveToward`, the sin/cos table, `lerp`/`interpolate`, `sidewaysSpeed`, `FixedStepper`, `Keyboard.takeReset`.

## Milestone 2: Key design decisions
**Track.** 42 hand-placed points, smoothed into a curve that passes through every point (Catmull-Rom, using only `+ - * /`). About 1.3 km long and 12 m wide. Adding a track later means adding one data file.

**Road or grass.** Find the shortest distance from the car's centre to the centre line. If it is at most half the road width, the car is on the road. Comparing squared distances avoids a square root.

**Grass.** Grip drops at once and returns gradually, like after a drift. Speed above the grass limit (about 50 km/h) bleeds off instead of being cut instantly. Below the limit the car can always accelerate, so it never gets stuck.

**Line crossing.** Each line has a forward direction. The car crossed it if it was behind before the step and in front after it, within the line's width. Backwards crossings are ignored. Lines reach slightly past the road, so running a little wide is fine but a real shortcut misses them.

**Checkpoints.** 9 lines across the road, each with a post at both ends. Only the next one in order can be passed, and it is shown in yellow on the track and the minimap. A missed one stays yellow.

**Lap time.** The car moves in a straight line within a step, so if it goes from 0.2 m behind the line to 0.6 m past it, it crossed a quarter of the way through the step. We count whole steps plus these fractions and store whole milliseconds.

**Laps.** The clock starts at the first crossing, and each finish starts the next lap. R puts the car about 15 m before the line, standing still. It clears the current lap and keeps the best.

**Saving.** One entry per track, holding the time, the checkpoint times and a version number. Changing the driving or the track means raising the version, so unfair old times are ignored. Loading and saving are wrapped in `try`/`catch`, and loaded data is checked before use. If anything is wrong, the game runs with no saved best.

**Skid marks.** Recorded per simulation step, so they look the same at any refresh rate. A fixed-size list overwrites the oldest marks. They are visual only.

**Screen layout.** Lap times and the +/- time at the top centre, minimap top right, speed bottom right, F1 panel bottom left. Mown stripes and speckles in the grass make movement visible.

## Milestone 2: Verification
- `npm run check`, `npm test` and `npm run build` pass, including every Milestone 1 test.
- New tests: road or grass; grass slows but never stops the car; valid lap; missed checkpoint; checkpoints in the wrong order; finish crossed backwards; lap time accuracy to 0.001 s against a hand-calculated crossing; same inputs give the same lap time; empty, broken and blocked storage.
- A small test driver steers around the real track. It proves the track can be finished, and gives a rough lap time to aim for 30-45 s.
- In the browser: a full lap, the +/- time, NEW BEST, a cut corner, R, a reload that keeps the best time, no console errors, and drawing time per frame with skid marks full.
- You judge the feel, the track's difficulty and your real lap time.

## Milestone 2: Not in this milestone
Going online (moved to later), ghosts, accounts, leaderboard, server, sound, touch controls, more tracks.

## Look
A late afternoon in autumn: warm grass, rust and gold trees, and long blue-green shadows that all fall the same way. All main colours are in `src/render/palette.ts`.

- **Road pictures.** The road, sand and kerbs are painted once into square pictures when the game loads. Each frame only copies the visible ones. This cut drawing from 3-4 ms to about 0.8 ms per frame, and costs roughly 90-130 MB of memory.
- **Trees.** Planted by a random number function with a fixed seed, so they are always in the same places. Treetops move slightly faster than the ground, which makes them look tall. They are only decoration: the car passes underneath.
- **Car.** An original wide-body drift coupe. Its parts are painted once and stacked like paper, so the cabin and wing can lean in a slide. The bright edge always faces the sun. L switches the headlights and the brake glow on and off; they start off and are meant for night tracks.
- **Smoke and skid marks.** Both appear when the car slides sideways faster than `SKID.minSidewaysSpeed`.
- None of this touches the simulation, so lap times stay comparable.

## Tracks and menu

| Track | Time of day | Character |
|---|---|---|
| Maple Ring | Day | The first track. Its data has not changed. |
| Copper Canyon | Day | Fast, with long sweeping corners |
| Neon Docks | Night | Tight, with square corners |
| Moonlit Pines | Night | Twisty, and the first corner goes left |

- **A course** (`src/courses.ts`) joins track data, a name and a theme. To add a track: write one data file, choose or write a theme, and add one line to the list. Also add it to `tests/tracks.test.ts`, which checks the start, the gates and that a lap can be finished.
- **A theme** (`src/render/themes.ts`) holds only looks. It never changes how the car drives.
- **Night.** A dark sheet covers the screen. Lamps, headlights and the next checkpoint rub soft holes into it, then lamps add their colour. The sheet is painted at a quarter of the size, because it is blurry anyway.
- **Session** (`src/session.ts`) holds everything that belongs to one track: race, best lap, camera, smoke and skid marks. Choosing a track makes a new session.
- **Menu** (`src/menu/`) is normal HTML over the canvas, so buttons and keyboard focus work by themselves. Every track saves its own best lap.

## Boost pads and cars

**Boost pads.** Only on long straights, and not on Maple Ring. They are part of the track data, so they are always in the same place. A pad sets `boost` in the car state to 90 steps (1.5 s). While it counts down, top speed and acceleration are higher. During the last 0.4 s the extra part fades to 0. With `boost` at 0 the driving maths is exactly the same as before.

**Cars.** Each car is one set of driving numbers in `src/config.ts` plus one look in `src/render/carStyles.ts`. `src/cars.ts` joins them. All cars can be used from the start, so there are no upgrades.

| Car | Top speed | Character |
|---|---|---|
| Ember | 144 km/h | The first car, unchanged. Slides the most. |
| Needle | 173 km/h | Fastest, but turns less than the others, so it must brake for tight corners |
| Gecko | 162 km/h | Turns hardest and grips best |

**Acceleration.** The engine pulls hardest at the start and less and less towards top speed, like a real car. Each car has two numbers: `acceleration` and `accelerationLostAtTopSpeed`. Time to top speed: Gecko 2.3 s, Ember 3.5 s, Needle 4.8 s. Gecko loses no acceleration, so it has just 4 gears.

**Best laps.** Saved for each car on each track, because a lap in a faster car is not comparable. The first car keeps the old name in storage, so older best laps still load. A track has a `layout` number: adding the pads raised it to 2 on three tracks, which ignores laps driven without pads. A car has a `version` that works the same way.

## Sound

All sounds are made in code with Web Audio, so there are no sound files and the theme song is original. `src/audio/` only listens to the game and can never change the driving.

- **Engines.** Three waves through one filter. The pitch follows the speed inside each gear. Each car has its own voice in `src/config.ts`. The last gear is longer, so the note held at top speed is less shrill. Volume and pitch stay steady there, because a drop sounds like lifting off the pedal.
- **Tyres.** A shaky high tone with hiss. It gets louder with sideways speed, starts together with the smoke, and is silent on grass.
- **Lap sounds.** Checkpoint, valid lap (longer for a new best) and invalid lap. The session reports the same events that the lap board gets.
- **Theme song.** `song.ts` is the song as data, and `music.ts` plays it. Notes are planned 0.2 s ahead, so a slow frame cannot make them late.
- **Browser rule.** A page may not make sound before the first key press or click, so the song starts then.
- M turns the sound on and off. Leaving the tab pauses it.

## Milestone 3: ghosts

You race a see-through replay of a best lap. Only the keys of every step are saved, not positions. The simulation is repeatable, so the same keys always give the same drive.

**Recording.** The five keys are packed into one number from 0 to 31, one bit per key. Run-length encoding stores repeats as pairs: `1 1 1 1 1 5 5 5` becomes `[1, 5, 5, 3]`. The recording starts at the last restart, not at the start of the lap, so a server can later replay the whole run from a known start. After 30 minutes without a restart it stops, and laps are saved without a ghost.

**Replay.** `Ghost` is a second `stepRace` simulation. It never touches the player's race. When Drive is pressed, the saved run is replayed once. If the result is not exactly the saved lap time, the data was changed and the ghost is not used.

**Timing.** Both cars cross the start line somewhere inside a step. The ghost adds its own `startPart`, so both laps start at the same moment. Before that the ghost waits at the line. It starts again whenever the player crosses the line, and disappears after its lap.

**Live gap.** `TrackProgress` finds the closest place on the centre line, only near the last place, so it cannot jump to a road close by. Checkpoints correct it after a shortcut. The gap is the player's lap time minus the ghost's time at the same place, found with a binary search.

**New best.** `LapWatcher` keeps the keys and places of the lap being driven, so the new ghost is ready at once without a replay.

**Saving.** Time, recording and versions are one entry in storage, so they always belong together. The physics version is `LAP_RULES_VERSION` with the car's `version`, and the track version is `layout`. A test with known lap times fails if the driving changes, as a reminder to raise the version.

| Saved data | Best time | Ghost |
|---|---|---|
| Everything fits | counts | plays |
| No recording (from before ghosts) | counts | "no ghost yet" |
| Older physics or track version | does not count | not played, and the game says so |
| Damaged recording | counts | not played, and the game says so |

## Online

The game is on GitHub Pages. `.github/workflows/deploy.yml` runs on every push to main: it tests, builds and publishes. If a test or the build fails, nothing is published and the old version stays online.

Pages serves the game from `/ghost-lap/`, so `vite.config.ts` puts that in front of all files of the finished build. The game is only files, without a server. Best laps and ghosts stay in the browser of each player.

Touch screens without a mouse get a "best played on a computer" message. CSS finds them with `(hover: none) and (pointer: coarse)`, so no browser names are checked.

## Milestone 4: online play

The server never trusts a lap time from the browser. It gets the recorded keys, drives the lap again with the same simulation, and works out the time itself.

### Shared code

`packages/simulation` is an npm workspace package. The game and the server import the same files as `@ghost-lap/simulation/...`, so there is no second copy that could become different. It holds everything that decides a lap time: physics, tracks, car numbers, versions and the recording format. Names, looks and sounds stay in `src`. Older sections of this file still name the old folder `src/simulation`.

Node runs the TypeScript files directly by leaving out the types, so the imports inside the package end in `.ts`. The package has its own `tsconfig.json` without browser and Node types, so it cannot use either by accident.

`tests/shared.test.ts` compares a fingerprint of every car position on all 12 car and track pairs with the ones from before the move.

### Server and database

`server/` is a Node program with Fastify (web server) and `pg` (PostgreSQL). Node runs the TypeScript directly, so there is no build step.

| File | Job |
|---|---|
| `src/server.ts` | Reads the settings, creates missing tables, starts the server |
| `src/buildApp.ts` | The addresses the server answers. It is built separately from starting it, so tests can call it without a network |
| `src/database.ts` | One small `Database` interface: SQL in, rows out. Values are always sent separately from the SQL text |
| `src/tables.ts` | The three tables |

| Table | Contents | Rules the database itself enforces |
|---|---|---|
| `players` | Random id, Google's account number, nickname, date joined | One player per Google account and per nickname (upper and lower case count as the same). Nicknames have 3 to 16 letters, numbers, `_` or `-` |
| `sessions` | Hash of the sign-in key, player, end date | Always belongs to a player |
| `laps` | Player, track, car, versions, time, recording, date | One lap per player, track and car |

Deleting a player deletes their sessions and laps, because of `ON DELETE CASCADE`. No email, real name or picture is stored.

**Settings.** The database password is only in `server/.env`, which Git ignores. `server/.env.example` shows which settings exist. On this computer the server listens on 127.0.0.1, so nobody else can reach it.

**Tests** use PGlite, a real PostgreSQL that runs inside Node. So `npm test` works on every computer and on GitHub without installing a database.

### Lap checking

`POST /laps` gets the track, the car, the three versions and the recorded keys. There is no lap time in it, and one that is sent anyway is dropped.

| Step | Answer if it fails |
|---|---|
| Sign-in key belongs to a player and is not too old | 401 |
| At most 10 laps per minute and player, one check at a time, 120 requests per minute and address | 429 |
| Upload is at most 128 KB | 413 |
| All parts are there, car and track exist, the recording is not damaged | 400 |
| Versions are exactly the current ones | 409 |
| Replay finishes within 5 seconds | 503 |
| The last step of the run finishes a lap | 422 |
| Not a copy of another player's lap | 422 |

The first two checks run before the upload is read, so strangers cannot make the server work.

**Replay.** `server/src/replay.ts` drives the run from the start position with the shared simulation. Node does one thing at a time, so it pauses every 2000 steps to answer other requests. Recordings already have a limit of 30 minutes.

**Saving.** One SQL command adds the lap, or replaces the old one if that was slower or from an older version. The database does this in one go, so two laps at the same moment cannot get mixed up.

**Sign-in keys.** A key is random. The database only knows its SHA-256 hash, so a stolen database cannot be used to sign in. The player always comes from the key, never from the upload, so nobody can change the laps of others.

**Limits of this.** The server proves that a lap is possible with these keys, not that a human pressed them. A copy with one changed key is not recognised. The counters are in memory, so they start again when the server restarts. All numbers are in `server/src/config.ts`.

### Leaderboard

**Server.** `GET /leaderboard?track=…&car=…` answers with the 20 fastest players, and with the line of the player who asks. One SQL query numbers all laps with the current versions from fast to slow (`row_number()`), and keeps the first 20 and the own one. With equal times, the earlier lap is ahead. Guests can look too, but have no rank. The answer contains only rank, public id, nickname and time.

**Game.** `src/menu/leaderboard.ts` is the panel on the right of the menu, and `src/online/server.ts` is the only file that talks to the server.

- The game waits 0.2 seconds before it asks, so going quickly through the menu causes one question instead of many.
- Choosing something else cancels the question on its way. A late answer can never replace a newer one.
- Nicknames are shown with `textContent`, so a nickname can never run as code.
- Nothing in the game waits for the server. If it cannot be reached, the panel says so and offers to try again.

**Switching it on.** The panel only exists if the build knows the server through `VITE_API_URL`. `.env.development` sets it for `npm run dev`. `.env.production` sets the public server for the finished build. Without an address, the game has no online parts.

### Accounts

**Signing in.**

1. The player clicks "Sign in". Only now is Google's script loaded, so Google learns nothing about players who never sign in.
2. Google confirms on its own page who the player is, and gives the game a signed proof. The game never sees a password.
3. The game sends the proof to `POST /sign-in`. The server checks the signature, the age, and that the proof was made for this game (`server/src/google.ts`).
4. New players choose a nickname. Nothing is saved before that.
5. The server answers with a random sign-in key. The game keeps it in the browser and sends it along with every request.

There are no cookies, because the game and the server have different addresses, and some browsers block cookies between them.

**Stored about a player:** Google's account number, the nickname, the date of joining, and the best laps. Google's proof also contains the name, email and picture, but the server does not store or log them.

| Request | What it does |
|---|---|
| `POST /sign-in` | Signs in, or asks for a nickname |
| `POST /sign-out` | Makes this one key useless |
| `GET /me` | The own id and nickname |
| `PATCH /me` | Changes the nickname |
| `DELETE /me` | Deletes the player with all keys and laps |

No request names a player. It is always the owner of the key, so nobody can change the account of others.

**Nicknames** have 3 to 16 letters, numbers, `_` or `-`, and every nickname exists once. "Max" and "max" count as the same. There is no filter for rude names.

**Sending laps.** `src/online/account.ts` sends every best lap the server has not seen: after signing in, after a new best lap, and whenever the menu opens. Laps are sent one after the other. If the server is down, they stay in the browser and are tried again. Driving never waits for this.

**The ID of the game at Google** is not a secret. It stands in `.env.development` for the game and in `server/.env` for the server, and both must be the same.

### Online ghosts

A click on a time in the leaderboard chooses that ghost. `GET /ghost?track=…&car=…&player=…` hands out the recording of any player, also to guests. `src/online/rival.ts` then drives it again, exactly like an own saved ghost, and only uses it if the time is the promised one.

Until the ghost is there, everything stays as it was, so "Drive" never waits. Another track or car takes the ghost away, because it belongs to this track and this car. A new own best lap is saved, but does not replace the chosen ghost.

### Challenge links

"Copy challenge link" makes a link such as `…/ghost-lap/?track=first-track&car=ember&player=…`. It appears once the player has a time on this leaderboard. The link names the player and not a lap, so it always leads to their newest best lap.

`src/online/challenge.ts` reads the link when the page opens. An unknown track or car opens the normal game. If the player deleted the account, or the server cannot be reached, the panel says so and the game works as usual.

### Online

| Part | Host | Settings |
|---|---|---|
| Game | GitHub Pages | `.github/workflows/deploy.yml` |
| Server | Vercel, free plan | `server/vercel.json`. `pdx1` is Oregon, close to the database. Vercel starts the file named under `main` in `server/package.json` |
| Database | Neon, free plan | none in the project |

After a push to main, GitHub runs the tests. If they pass, the game is published. Vercel starts the new server by itself and does not wait for the tests, so run them before pushing.

**The secret.** The address of the database contains its password. It only stands in Vercel's settings, never in Git.

**Sleep.** Without visitors, the server and the database both stop. The next request starts them again and takes a little longer. That is why nothing in the game waits for them.

**Several copies.** With many visitors, Vercel can start more than one copy of the server. Each copy counts requests on its own, so the limits per minute are then less strict.

**Addresses of visitors.** Every request reaches the server through the host's computers, so all visitors seem to have the same address. The real one is in the `X-Forwarded-For` list. `PROXIES` says how many entries at the end of that list the host wrote. Everything before them could be made up by the visitor.
