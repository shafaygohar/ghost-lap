# Ghost Lap

A top-down drift time trial for the browser. Pick a car, slide around four tracks, and race the ghost of your own best lap.

**[Play it here](https://shafaygohar.github.io/ghost-lap/)** (you need a computer with a keyboard)

![An orange car drifts through a corner at night, just behind a see-through blue ghost car](docs/screenshot.png)

## Controls

| Key | What it does |
|---|---|
| W / Up | Accelerate |
| S / Down | Brake |
| A, D / Left, Right | Steer |
| Space | Handbrake, starts a drift |
| R | Restart |
| G | Show or hide the ghost |
| L | Car lights |
| M | Sound on or off |
| Esc | Back to the menu |

A lap only counts if you drive through every checkpoint.

## How the ghosts work

A ghost is not a video, and no positions are saved. The game saves **which keys were pressed** in each of the 60 steps per second, and drives the lap again from those keys.

- **It is repeatable.** The same keys always give exactly the same lap. The simulation uses fixed time steps, no random numbers and no clock, and its own table for sine and cosine.
- **It is small.** The keys of one step fit in 5 bits. Steps with the same keys are saved as one pair: the keys and how often they repeat.
- **It is checked.** Before a race, the saved lap is driven once in the background. If the time is not exactly the saved time, the ghost is not used.
- **The gap is fair.** The live gap compares the time at which both cars passed the same place on the track.

Best laps and ghosts are saved in your own browser.

## Run it yourself

You need [Node.js](https://nodejs.org) 26.

```
npm ci
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run server` | Starts the server for online play (still being built, see below) |
| `npm test` | Runs all tests |
| `npm run check` | Checks the types |
| `npm run build` | Checks the types and builds the game into `dist` |

### The server

The game works without it. To run it, you need [PostgreSQL](https://www.postgresql.org) 18:

1. Create the user and the database, as PostgreSQL's administrator:
   ```sql
   CREATE ROLE ghost_lap LOGIN PASSWORD 'choose-a-password';
   CREATE DATABASE ghost_lap OWNER ghost_lap;
   ```
2. Copy `server/.env.example` to `server/.env` and fill in that password. Git ignores this file.
3. For signing in, create a web client ID in the Google Cloud console, with `http://localhost` and `http://localhost:5173` as JavaScript origins. Put it into `server/.env` and `.env.development`.
4. Run `npm run server`. It creates the tables by itself.

## How it is built

TypeScript, canvas 2D and Vite, with no game engine and no physics library. All graphics, sounds and music are made in code.

| Folder | What is inside |
|---|---|
| `packages/simulation` | Car physics, tracks and lap rules. One step is a pure function: old state and keys in, new state out. The game and the server both use it |
| `server` | The server for online play |
| `src/game` | Ghosts, lap times and saved laps |
| `src/render` | Everything that is drawn |
| `src/audio` | Engine, tyres, effects and music |
| `src/menu`, `src/input` | Menu and keyboard |

Every push to `main` runs the tests and the build. The game is only published if both succeed. The design notes are in [docs/DESIGN.md](docs/DESIGN.md).
