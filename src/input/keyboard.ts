import type { CarInput } from "@ghost-lap/simulation/types";

/** Keys the game uses. The browser must not also scroll the page with them. */
const GAME_KEYS = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "Space",
  "KeyR",
  "F1",
  "KeyL",
  "KeyG",
  "Escape",
];

/** Remembers which keys are held down right now. */
export class Keyboard {
  // A Set holds each value at most once, like std::set in C++.
  private readonly heldKeys = new Set<string>();
  // Keys that were pressed since the game last asked about them.
  private active = true;
  private readonly newPresses = new Set<string>();

  constructor() {
    window.addEventListener("keydown", (event) => {
      // Leave the menu and browser shortcuts such as Ctrl+R alone.
      if (!this.active || event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }
      if (GAME_KEYS.includes(event.code)) {
        event.preventDefault();
        this.heldKeys.add(event.code);
      }
      // A held key sends keydown again and again. Only the first one counts.
      if (!event.repeat) {
        this.newPresses.add(event.code);
      }
    });

    window.addEventListener("keyup", (event) => {
      this.heldKeys.delete(event.code);
    });

    // If the player leaves the page while holding a key, the browser never
    // tells us it was released. Forget all keys so that none get stuck.
    window.addEventListener("blur", () => this.heldKeys.clear());
    document.addEventListener("visibilitychange", () => this.heldKeys.clear());
  }

  /** Off while the menu is open, so that the menu can use the arrow keys itself. */
  setActive(active: boolean): void {
    this.active = active;
    this.heldKeys.clear();
    this.newPresses.clear();
  }

  /** Translates the held keys into what the player wants the car to do. */
  readInput(): CarInput {
    return {
      accelerate: this.isHeld("ArrowUp", "KeyW"),
      brake: this.isHeld("ArrowDown", "KeyS"),
      left: this.isHeld("ArrowLeft", "KeyA"),
      right: this.isHeld("ArrowRight", "KeyD"),
      handbrake: this.isHeld("Space"),
    };
  }

  /** True once for each press of R. Asking again gives false until R is pressed again. */
  takeReset(): boolean {
    return this.takePress("KeyR");
  }

  /** True once for each press of F1. */
  takeDebugToggle(): boolean {
    return this.takePress("F1");
  }

  /** True once for each press of L. */
  takeLightsToggle(): boolean {
    return this.takePress("KeyL");
  }

  /** True once for each press of G. */
  takeGhostToggle(): boolean {
    return this.takePress("KeyG");
  }

  /** True once for each press of Escape. */
  takeMenu(): boolean {
    return this.takePress("Escape");
  }

  /** Forgets a press. Set.delete returns true if the key was in the set. */
  private takePress(code: string): boolean {
    return this.newPresses.delete(code);
  }

  /** True if at least one of these keys is held. */
  private isHeld(...codes: string[]): boolean {
    return codes.some((code) => this.heldKeys.has(code));
  }
}
