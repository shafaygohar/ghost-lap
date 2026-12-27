# Ghost Lap

Top-down arcade drift time-trial racer in the browser. Full design and build order: `docs/DESIGN.md`.
Build only the current milestone. Never add: live multiplayer, 3D, car upgrades, real car or F1 brands.

## Commands
- `npm run dev`: play at http://localhost:5173
- `npm run server`: start the server at http://localhost:3000 (needs PostgreSQL and `server/.env`)
- `npm test`: run all tests once, also those of the server (no PostgreSQL needed)
- `npm run check`: TypeScript type check
- `npm run build`: type check, then production build

## Tech
TypeScript (strict), Vite, canvas 2D, Vitest. No game engine or physics library.
The server (in `server/`) uses Node, Fastify and PostgreSQL. Secrets never go into Git.

## Architecture rules
1. Simulation, rendering and input live in separate folders. The simulation is its own package in `packages/simulation`, used by the game and the server. Simulation code never touches the canvas, the DOM or the keyboard.
2. The simulation runs at a fixed 60 steps per second. Rendering interpolates between steps.
3. One step is a pure function: `(state, input) => new state`.
4. The simulation is repeatable. Inside it: no `Math.random`, clock time or frame time. Use the shared lookup table for sin/cos, and avoid `Math.hypot`, `Math.pow` and `Math.exp`.
5. Every tuning number has a comment on what it changes. Numbers that change lap times go in `packages/simulation/src/config.ts`, numbers for looks and sound in `src/config.ts`, limits of the server in `server/src/config.ts`.
6. The game never waits for the server. Driving, ghosts and saved times work without it. Only `src/online` talks to it.
7. The server never trusts a lap time from the browser. It replays the recorded keys and uses its own time.

## Working style
- Build a whole milestone in one go.
- Keep code simple and readable. Add no features that were not asked for.
- Pushing to main publishes the game, so all tests must pass first.
