import type { Driving } from "@ghost-lap/simulation/config";
import { steeringStrength } from "@ghost-lap/simulation/steering";
import { buildTrack, type Track } from "@ghost-lap/simulation/track";
import { START_STATE } from "@ghost-lap/simulation/types";
import type { Car } from "../cars";
import type { Course } from "../courses";
import { formatTime } from "../game/lapBoard";
import { loadLap, type SavedLap } from "../game/storage";
import { CarPicture } from "../render/car";
import { makeCanvas } from "../render/paint";
import { toKmh } from "../render/units";
import type { GhostLap } from "../game/ghost";
import type { Leaderboard } from "./leaderboard";

/** What the menu asks the game to do. */
interface MenuActions {
  selectTrack: (index: number) => void;
  selectCar: (index: number) => void;
  selectGhost: () => void;
  /** Rival is the car whose ghost to race. OnlineLap is there if it is the ghost of another player. */
  drive: (rival: number, onlineLap: GhostLap | null) => void;
}

/** The menu for choosing a track and a car. It is made of normal HTML, so buttons and focus work by themselves. */
export class Menu {
  private readonly element: HTMLElement;
  private readonly courses: Course[];
  private readonly cars: Car[];
  private readonly actions: MenuActions;
  /** Null if the game has no server. */
  private readonly leaderboard: Leaderboard | null;
  private readonly trackButtons: HTMLButtonElement[];
  private readonly carButtons: HTMLButtonElement[];
  private readonly ghostButtons: HTMLButtonElement[];
  private track = 0;
  private car = 0;
  /** The car whose ghost to race. */
  private rival = 0;

  constructor(
    element: HTMLElement,
    courses: Course[],
    cars: Car[],
    actions: MenuActions,
    leaderboard: Leaderboard | null,
  ) {
    this.element = element;
    this.courses = courses;
    this.cars = cars;
    this.actions = actions;
    this.leaderboard = leaderboard;

    this.trackButtons = courses.map(makeTrackButton);
    this.carButtons = cars.map(makeCarButton);
    this.ghostButtons = cars.map(makeGhostButton);
    this.trackButtons.forEach((button, index) => button.addEventListener("click", () => this.selectTrack(index)));
    this.carButtons.forEach((button, index) => button.addEventListener("click", () => this.selectCar(index)));
    this.ghostButtons.forEach((button, index) => button.addEventListener("click", () => this.selectGhost(index)));
    for (const button of [...this.trackButtons, ...this.carButtons]) {
      button.addEventListener("dblclick", () => this.drive());
    }

    element.querySelector(".tracks")!.append(...this.trackButtons);
    element.querySelector(".cars")!.append(...this.carButtons);
    element.querySelector(".ghosts")!.append(...this.ghostButtons);
    element.querySelector(".drive")!.addEventListener("click", () => this.drive());
    element.addEventListener("keydown", (event) => this.handleKey(event));
  }

  /** Chooses a track and a car before the menu opens for the first time. */
  startWith(track: number, car: number): void {
    this.track = track;
    this.car = car;
    this.rival = car;
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  open(): void {
    this.element.hidden = false;
    this.showSavedLaps();
    this.markSelected();
    this.focus();
  }

  /** Lets the menu react to the keys. */
  focus(): void {
    this.trackButtons[this.track].focus();
  }

  close(): void {
    this.element.hidden = true;
    this.leaderboard?.hide();
  }

  /** Shows that the ghost of another player was chosen or taken away. */
  showOnlineRival(): void {
    this.markSelected();
    if (this.leaderboard?.rival) {
      this.actions.selectGhost();
      this.focus();
    }
  }

  private drive(): void {
    const online = this.leaderboard?.rival ?? null;
    if (online === null) {
      this.actions.drive(this.rival, null);
    } else {
      this.actions.drive(this.car, online.lap); // The leaderboard always shows the chosen car.
    }
  }

  private selectTrack(index: number): void {
    if (index !== this.track) {
      this.track = index;
      this.actions.selectTrack(index);
      this.showSavedLaps();
    }
    this.markSelected();
    this.trackButtons[index].focus();
  }

  private selectCar(index: number): void {
    if (index !== this.car) {
      this.car = index;
      this.actions.selectCar(index);
      // The own ghost is the normal choice, so every car starts with that.
      this.rival = index;
      this.showSavedLaps();
    }
    this.markSelected();
    this.carButtons[index].focus();
  }

  private selectGhost(index: number): void {
    if (index !== this.rival || this.leaderboard?.rival) {
      this.rival = index;
      this.leaderboard?.clearRival();
      this.actions.selectGhost();
    }
    this.markSelected();
  }

  /** Goes to the next car that has a ghost on this track. */
  private selectNextGhost(): void {
    let next = this.rival;
    do {
      next = (next + 1) % this.cars.length;
    } while (this.ghostButtons[next].disabled);
    this.selectGhost(next);
  }

  /** Up and down choose a track, left and right choose a car, G chooses a ghost, Enter drives. */
  private handleKey(event: KeyboardEvent): void {
    // The closed menu can keep the focus for a moment. Those keys belong to the car.
    if (!this.isOpen) {
      return;
    }

    const tracks = this.courses.length;
    const cars = this.cars.length;
    if (event.code === "ArrowDown" || event.code === "KeyS") {
      this.selectTrack((this.track + 1) % tracks);
    } else if (event.code === "ArrowUp" || event.code === "KeyW") {
      this.selectTrack((this.track + tracks - 1) % tracks);
    } else if (event.code === "ArrowRight" || event.code === "KeyD") {
      this.selectCar((this.car + 1) % cars);
    } else if (event.code === "ArrowLeft" || event.code === "KeyA") {
      this.selectCar((this.car + cars - 1) % cars);
    } else if (event.code === "KeyG") {
      this.selectNextGhost();
    } else if (event.code === "Enter" && !event.repeat) {
      this.drive();
    } else {
      return;
    }
    // We used this key, so the browser must not also scroll or click with it.
    event.preventDefault();
  }

  private markSelected(): void {
    this.trackButtons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === this.track));
    });
    this.carButtons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === this.car));
    });
    const racingOnline = Boolean(this.leaderboard?.rival);
    this.ghostButtons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === this.rival && !racingOnline));
    });
  }

  /** Shows the best laps of the chosen car, the ghosts of all cars on the chosen track, and the leaderboard. */
  private showSavedLaps(): void {
    this.leaderboard?.show(this.courses[this.track], this.cars[this.car]);
    this.courses.forEach(({ data }, index) => {
      const saved = loadLap(data, this.cars[this.car]);
      this.trackButtons[index].querySelector(".best")!.textContent = describeLap(saved);
    });

    const { data } = this.courses[this.track];
    const ghosts = this.cars.map((car) => loadLap(data, car));
    ghosts.forEach(({ best, ghost }, index) => {
      const button = this.ghostButtons[index];
      const time = best !== null && ghost === "ready" ? formatTime(best.time) : "none yet";
      button.textContent = `${this.cars[index].name} ${time}`;
      // The own car can always be chosen, because its ghost appears after the first lap.
      button.disabled = ghost !== "ready" && index !== this.car;
    });
    if (this.ghostButtons[this.rival].disabled) {
      this.rival = this.car;
    }
  }
}

/** The text beside a track: the best time, and why there is no ghost. */
function describeLap({ best, ghost }: SavedLap): string {
  if (best === null) {
    return ghost === "outdated" ? "Old time, outdated" : "No time yet";
  }
  const text = `Best ${formatTime(best.time)}`;
  if (ghost === "ready") {
    return text;
  }
  return ghost === "damaged" ? `${text}, ghost damaged` : `${text}, no ghost yet`;
}

/** Builds an empty button. The menu fills in the name and the time. */
function makeGhostButton(): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ghost";
  return button;
}

/** Builds one button: a small map, the name, day or night with the length, and the best time. */
function makeTrackButton(course: Course): HTMLButtonElement {
  const track = buildTrack(course.data);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "track";
  button.append(makeMap(track, course.theme.ground, course.theme.asphalt));

  const time = course.theme.night === null ? "Day" : "Night";
  for (const [className, text] of [
    ["name", course.name],
    ["about", `${time}, ${(lengthOf(track) / 1000).toFixed(1)} km`],
    ["best", ""],
  ]) {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    button.append(span);
  }
  return button;
}

/** Builds one button: a picture of the car, its name, and bars for its top speed and cornering. */
function makeCarButton(car: Car): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "car";

  // Painted large and shown at half the size, so it stays sharp.
  const ctx = makeCanvas(200, 100);
  ctx.translate(98, 48);
  ctx.scale(30, 30);
  const parked = { ...START_STATE, heading: 0 };
  new CarPicture(car.style).draw(ctx, parked, { steer: 0, braking: false, lightsOn: false });

  const name = document.createElement("span");
  name.className = "name";
  name.textContent = car.name;
  const speed = toKmh(car.driving.topSpeed);
  button.append(ctx.canvas, name, makeBar("Speed", speed / 180), makeBar("Corners", cornering(car.driving) / 3));
  return button;
}

/** How quickly the car can turn at about 110 km/h, in radians per second. */
function cornering(driving: Driving): number {
  return driving.turnRate * steeringStrength(30, driving);
}

/** A label above a bar that is filled from 0 (empty) to 1 (full). */
function makeBar(label: string, amount: number): HTMLSpanElement {
  const bar = document.createElement("span");
  bar.className = "bar";
  bar.textContent = label;
  const fill = document.createElement("i");
  fill.style.setProperty("--amount", `${Math.min(amount, 1) * 100}%`);
  bar.append(fill);
  return bar;
}

/** Draws the shape of the track as an SVG picture in the colours of its world. */
function makeMap(track: Track, ground: string, road: string): SVGSVGElement {
  const xs = track.centreLine.map((point) => point.x);
  const ys = track.centreLine.map((point) => point.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const margin = Math.max(width, height) * 0.14;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `${left - margin} ${top - margin} ${width + margin * 2} ${height + margin * 2}`);
  svg.setAttribute("aria-hidden", "true");
  svg.style.background = ground;

  const points = track.centreLine.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  for (const [colour, thickness] of [
    ["#f7ead0", 0.1],
    [road, 0.066],
  ] as const) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    line.setAttribute("points", points);
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", colour);
    line.setAttribute("stroke-linejoin", "round");
    line.setAttribute("stroke-width", String(Math.max(width, height) * thickness));
    svg.append(line);
  }
  return svg;
}

function lengthOf(track: Track): number {
  const line = track.centreLine;
  return line.reduce((sum, point, i) => {
    const next = line[(i + 1) % line.length];
    return sum + Math.hypot(next.x - point.x, next.y - point.y);
  }, 0);
}
