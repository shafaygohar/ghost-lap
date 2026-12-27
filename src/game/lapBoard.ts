import type { LapEvent } from "@ghost-lap/simulation/lap";
import { SCREEN } from "../config";

/** The lap to beat. Times are in milliseconds. */
export interface BestLap {
  time: number;
  /** Time at each checkpoint. */
  splits: readonly number[];
}

/** A short message on screen. */
export interface Notice {
  text: string;
  mood: "good" | "bad";
}

/** Remembers the last and best lap, and decides which message to show. */
export class LapBoard {
  best: BestLap | null;
  last: number | null = null;
  notice: Notice | null = null;
  /** Off while a ghost is on the track, because the live gap already shows this. */
  showCheckpointGaps = true;
  private noticeTimeLeft = 0;

  constructor(best: BestLap | null) {
    this.best = best;
  }

  /** Reacts to one event. Returns true if there is a new best lap to save. */
  handle(event: LapEvent): boolean {
    if (event.type === "checkpoint" && this.best !== null && this.showCheckpointGaps) {
      const gap = event.time - this.best.splits[event.index];
      this.show(formatGap(gap), gap <= 0);
    }

    if (event.type === "notCounted") {
      this.show("LAP NOT COUNTED", false);
    }

    if (event.type === "finished") {
      this.last = event.time;
      const gap = this.best === null ? null : event.time - this.best.time;
      if (gap === null || gap < 0) {
        this.best = { time: event.time, splits: event.splits };
        this.show(gap === null ? "NEW BEST" : `NEW BEST ${formatGap(gap)}`, true);
        return true;
      }
      this.show(formatGap(gap), gap === 0);
    }
    return false;
  }

  /** Hides the message after a while. Call it once per frame. */
  update(frameTime: number): void {
    this.noticeTimeLeft -= frameTime;
    if (this.noticeTimeLeft <= 0) {
      this.notice = null;
    }
  }

  /** Removes the message at once. */
  clearNotice(): void {
    this.notice = null;
  }

  /** Shows a message for a short time. */
  show(text: string, good: boolean): void {
    this.notice = { text, mood: good ? "good" : "bad" };
    this.noticeTimeLeft = SCREEN.noticeTime;
  }
}

/** 83456 milliseconds becomes "1:23.456". */
export function formatTime(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / 60000);
  const seconds = (milliseconds % 60000) / 1000;
  return `${minutes}:${seconds.toFixed(3).padStart(6, "0")}`;
}

/** 320 milliseconds becomes "+0.320". Minus means faster than the lap to beat. */
export function formatGap(milliseconds: number, decimals = 3): string {
  const sign = milliseconds < 0 ? "-" : "+";
  return sign + (Math.abs(milliseconds) / 1000).toFixed(decimals);
}
