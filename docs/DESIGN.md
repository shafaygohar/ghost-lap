# Ghost Lap: Milestone 1 plan

## Context
Ghost Lap is a browser drift time-trial game and a CV project, so you must be able to explain every part of it. Milestone 1 is only the driving feel: one car on an empty surface with a grid. Ghosts and server anti-cheat come later, and both replay recorded inputs, so the simulation has to be repeatable from day one.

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

**Units** are metres and seconds. Drawing converts to pixels, and the screen shows km/h. Starting values are about 145 km/h top speed and 2.5 s to reach it, then tuned by playing.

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
| 10 | Tune the feel together, run the final checks, 5 interview questions | Everything below | One test: grip returns after a drift |

Step 1 notes: I install Git with `winget`. You then set your own name and email and make the commits. The app may need a restart before it finds Git.

## Verification
- `npm run check`, `npm test` and `npm run build` all pass.
- Tests cover: accelerating, top speed limit, no steering when stationary, handbrake increases sliding, and same inputs giving the same final state.
- A stepper test feeds 10 seconds of 60 Hz and 144 Hz frames and expects the same number of steps, within one for rounding.
- In the browser I drive the car, test every key, resize, switch tabs with a key held, and confirm the console has no errors.
- You judge the feel, on both 60 Hz and 144 Hz if you have a 144 Hz screen.

## Not in this milestone
Tracks, lap timing, ghosts, sign-in, leaderboards, server, sound, skid marks, screen shake, touch controls.
