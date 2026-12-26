import type { CarInput } from "../simulation/types";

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
];

/** Remembers which keys are held down right now. */
export class Keyboard {
  // A Set holds each value at most once, like std::set in C++.
  private readonly heldKeys = new Set<string>();
  private resetPressed = false;
  private debugPressed = false;

  constructor() {
    window.addEventListener("keydown", (event) => {
      // Leave browser shortcuts such as Ctrl+R alone.
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }
      if (GAME_KEYS.includes(event.code)) {
        event.preventDefault();
        this.heldKeys.add(event.code);
      }
      // A held key sends keydown again and again. Only the first one counts.
      if (event.code === "KeyR" && !event.repeat) {
        this.resetPressed = true;
      }
      if (event.code === "F1" && !event.repeat) {
        this.debugPressed = true;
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
    const pressed = this.resetPressed;
    this.resetPressed = false;
    return pressed;
  }

  /** True once for each press of F1, in the same way as takeReset. */
  takeDebugToggle(): boolean {
    const pressed = this.debugPressed;
    this.debugPressed = false;
    return pressed;
  }

  /** True if at least one of these keys is held. */
  private isHeld(...codes: string[]): boolean {
    return codes.some((code) => this.heldKeys.has(code));
  }
}
