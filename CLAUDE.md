# Ghost Lap

Top-down arcade drift time-trial racer in the browser. Full design and build order: `docs/DESIGN.md`.
Build only the current milestone. Never add: live multiplayer, 3D, car upgrades, real car or F1 brands.

## Commands
- `npm run dev`: play at http://localhost:5173
- `npm test`: run the tests once
- `npm run check`: TypeScript type check
- `npm run build`: type check, then production build

## Tech
TypeScript (strict), Vite, canvas 2D, Vitest. No game engine or physics library.
Node and PostgreSQL come later; do not install them now.

## Architecture rules
1. Simulation, rendering and input live in separate folders. Simulation code never touches the canvas, the DOM or the keyboard.
2. The simulation runs at a fixed 60 steps per second. Rendering interpolates between steps.
3. One step is a pure function: `(state, input) => new state`.
4. The simulation is repeatable. Inside it: no `Math.random`, clock time or frame time. Use the shared lookup table for sin/cos, and avoid `Math.hypot`, `Math.pow` and `Math.exp`.
5. Every tuning number goes in `src/config.ts`, with a comment on what it changes.

## Working style
- Build a whole milestone in one go.
- Keep code simple and readable. Add no features that were not asked for.
- Pushing to main publishes the game, so all tests must pass first.
