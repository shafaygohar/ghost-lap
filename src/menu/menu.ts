import type { Course } from "../courses";
import { formatTime } from "../game/lapBoard";
import { loadBestLap } from "../game/storage";
import { buildTrack, type Track } from "../simulation/track";

/** The track menu. It is made of normal HTML, so buttons and focus work by themselves. */
export class Menu {
  private readonly element: HTMLElement;
  private readonly courses: Course[];
  private readonly buttons: HTMLButtonElement[];
  private readonly onSelect: (index: number) => void;
  private readonly onDrive: () => void;
  private selected = 0;

  constructor(element: HTMLElement, courses: Course[], onSelect: (index: number) => void, onDrive: () => void) {
    this.element = element;
    this.courses = courses;
    this.onSelect = onSelect;
    this.onDrive = onDrive;

    const list = element.querySelector(".tracks")!;
    this.buttons = courses.map((course, index) => {
      const button = makeTrackButton(course);
      button.addEventListener("click", () => this.select(index));
      button.addEventListener("dblclick", () => this.onDrive());
      list.append(button);
      return button;
    });
    element.querySelector(".drive")!.addEventListener("click", () => this.onDrive());
    element.addEventListener("keydown", (event) => this.handleKey(event));
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  open(): void {
    this.element.hidden = false;
    this.showBestTimes();
    this.markSelected();
  }

  close(): void {
    this.element.hidden = true;
  }

  private select(index: number): void {
    if (index !== this.selected) {
      this.selected = index;
      this.onSelect(index);
    }
    this.markSelected();
  }

  /** Up and down choose a track, Enter drives. */
  private handleKey(event: KeyboardEvent): void {
    // The closed menu can keep the focus for a moment. Those keys belong to the car.
    if (!this.isOpen) {
      return;
    }

    const count = this.courses.length;
    if (event.code === "ArrowDown" || event.code === "KeyS") {
      this.select((this.selected + 1) % count);
    } else if (event.code === "ArrowUp" || event.code === "KeyW") {
      this.select((this.selected + count - 1) % count);
    } else if (event.code === "Enter" && !event.repeat) {
      this.onDrive();
    } else {
      return;
    }
    // We used this key, so the browser must not also scroll or click with it.
    event.preventDefault();
  }

  private markSelected(): void {
    this.buttons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === this.selected));
    });
    this.buttons[this.selected].focus();
  }

  private showBestTimes(): void {
    this.courses.forEach(({ data }, index) => {
      const best = loadBestLap(data.id, data.checkpoints.length);
      const text = best === null ? "No time yet" : `Best ${formatTime(best.time)}`;
      this.buttons[index].querySelector(".best")!.textContent = text;
    });
  }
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
