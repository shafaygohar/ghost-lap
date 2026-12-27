import type { Car } from "../cars";
import { ONLINE } from "../config";
import type { Course } from "../courses";
import { formatTime } from "../game/lapBoard";
import type { Account } from "../online/account";
import { makeChallengeLink } from "../online/challenge";
import { loadRival, type Rival } from "../online/rival";
import { loadLeaderboard, type LeaderboardData, type RankedLap, ServerSaysNo } from "../online/server";

/** The panel beside the menu with the fastest players for the chosen car and track. */
export class Leaderboard {
  private readonly element: HTMLElement;
  private readonly account: Account;
  private readonly title: HTMLElement;
  private readonly list: HTMLElement;
  private readonly message: HTMLElement;
  private readonly retry: HTMLButtonElement;
  private readonly rivalText: HTMLElement;
  private readonly copy: HTMLButtonElement;
  private course: Course | null = null;
  private car: Car | null = null;
  /** Stops the question that is on its way, so a late answer cannot replace a newer one. */
  private stop = new AbortController();
  private stopRival = new AbortController();
  /** The player whose ghost to race, or null for an own ghost. */
  rival: Rival | null = null;
  /** Is called when the rival changed. */
  onRivalChange: () => void = () => {};

  constructor(element: HTMLElement, account: Account, openAccount: () => void) {
    this.element = element;
    this.account = account;
    this.title = element.querySelector(".about")!;
    this.list = element.querySelector("ol")!;
    this.message = element.querySelector(".message")!;
    this.retry = element.querySelector(".retry")!;
    this.retry.addEventListener("click", () => this.load());
    element.querySelector(".account button")!.addEventListener("click", openAccount);
    this.rivalText = element.querySelector(".rival")!;
    this.copy = element.querySelector(".copy")!;
    this.copy.addEventListener("click", () => this.copyLink());
    this.showPlayer();
  }

  /** Shows the leaderboard for this car on this track. */
  show(course: Course, car: Car): void {
    if (course !== this.course || car !== this.car) {
      this.clearRival(); // That ghost drove another car, or on another track.
    }
    this.course = course;
    this.car = car;
    this.element.hidden = false;
    this.title.textContent = `${car.name} on ${course.name}`;
    this.load();
  }

  /** Shows the changed player or laps. */
  refresh(): void {
    this.showPlayer();
    if (!this.element.hidden) {
      this.load();
    }
  }

  /** The line at the bottom: who is signed in. */
  private showPlayer(): void {
    const { player } = this.account;
    this.element.querySelector(".account span")!.textContent = player?.nickname ?? "Want to be on this list?";
    this.element.querySelector(".account button")!.textContent = player === null ? "Sign in" : "Account";
  }

  /** Gets the ghost of a player. Until it is there, everything stays as it was. */
  async chooseRival(player: string): Promise<void> {
    if (this.course === null || this.car === null) {
      return;
    }
    this.stopRival.abort();
    const { signal } = (this.stopRival = new AbortController());
    this.rivalText.textContent = "Loading the ghost…";
    try {
      const rival = await loadRival(this.course, this.car, player, signal);
      if (!signal.aborted) {
        this.setRival(rival);
      }
    } catch (error) {
      if (!signal.aborted) {
        this.setRival(null);
        this.rivalText.textContent =
          error instanceof ServerSaysNo && error.status === 404
            ? error.message
            : "This ghost can't be loaded. You can still drive.";
      }
    }
  }

  /** Goes back to the own ghosts. */
  clearRival(): void {
    this.stopRival.abort();
    this.setRival(null);
  }

  private setRival(rival: Rival | null): void {
    this.rival = rival;
    this.rivalText.textContent = rival === null ? "" : `Beat ${rival.nickname}: ${formatTime(rival.lap.time)}`;
    this.markRival();
    this.onRivalChange();
  }

  private markRival(): void {
    for (const button of this.list.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.player === this.rival?.player));
    }
  }

  private async copyLink(): Promise<void> {
    const { player } = this.account;
    if (this.course === null || this.car === null || player === null) {
      return;
    }
    const page = location.origin + location.pathname;
    const link = makeChallengeLink(page, this.course.data.id, this.car.id, player.id);
    try {
      await navigator.clipboard.writeText(link);
      this.copy.textContent = "Link copied";
    } catch {
      this.say(`Copy this link: ${link}`); // The browser did not allow it.
    }
  }

  hide(): void {
    this.stop.abort();
    this.stopRival.abort();
    this.element.hidden = true;
  }

  private async load(): Promise<void> {
    this.stop.abort();
    const { signal } = (this.stop = new AbortController());
    this.list.replaceChildren();
    this.copy.hidden = true;
    this.say("Loading…");
    const slow = setTimeout(() => this.say("The server is starting. This can take a minute."), ONLINE.slowAfter);

    try {
      // Someone who quickly goes through the cars should not cause a question for each one.
      await new Promise((resolve) => setTimeout(resolve, ONLINE.askDelay));
      if (signal.aborted || this.course === null || this.car === null) {
        return;
      }
      const data = await loadLeaderboard(this.course.data.id, this.car.id, this.account.key, signal);
      this.draw(data);
    } catch {
      if (!signal.aborted) {
        this.say("The leaderboard can't be reached. You can still drive.", true);
      }
    } finally {
      clearTimeout(slow);
    }
  }

  private draw({ top, me }: LeaderboardData): void {
    this.say(top.length === 0 ? "No times yet. Set the first one!" : "Click a time to race its ghost.");
    const choose = (player: string) => this.chooseRival(player);
    this.list.replaceChildren(...top.map((lap) => makeLine(lap, lap.player === me?.player, choose)));
    if (me !== null && me.rank > top.length) {
      const own = makeLine(me, true, choose);
      own.classList.add("below");
      this.list.append(own);
    }
    this.markRival();
    this.copy.hidden = me === null;
    this.copy.textContent = "Copy challenge link";
  }

  private say(text: string, canRetry = false): void {
    this.message.textContent = text;
    this.message.hidden = text === "";
    this.retry.hidden = !canRetry;
  }
}

/** One line: rank, nickname and time. A click chooses the ghost. */
function makeLine(
  { rank, player, nickname, time }: RankedLap,
  isMe: boolean,
  choose: (player: string) => void,
): HTMLLIElement {
  const line = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.player = player;
  button.addEventListener("click", () => choose(player));
  line.append(button);
  if (isMe) {
    line.className = "me";
  }
  // textContent never runs what players write, unlike innerHTML.
  for (const text of [String(rank), nickname, formatTime(time)]) {
    const span = document.createElement("span");
    span.textContent = text;
    button.append(span);
  }
  return line;
}
