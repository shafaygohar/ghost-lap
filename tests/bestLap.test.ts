import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAP_RULES_VERSION } from "@ghost-lap/simulation/config";
import { SCREEN } from "../src/config";
import { formatGap, formatTime, LapBoard } from "../src/game/lapBoard";
import { loadBestLap, saveBestLap } from "../src/game/storage";

const TRACK_A = { id: "a", checkpoints: [1, 2] };
const EMBER = { id: "ember", version: 1 };
const BEST = { time: 30_000, splits: [10_000, 20_000] };

describe("LapBoard", () => {
  it("keeps the first lap as the best", () => {
    const board = new LapBoard(null);
    expect(board.handle({ type: "finished", ...BEST })).toBe(true);
    expect(board.best).toEqual(BEST);
    expect(board.notice?.text).toBe("NEW BEST");
  });

  it("shows the gap at a checkpoint", () => {
    const board = new LapBoard(BEST);
    board.handle({ type: "checkpoint", index: 1, time: 19_680 });
    expect(board.notice).toEqual({ text: "-0.320", mood: "good" });
    board.handle({ type: "checkpoint", index: 1, time: 20_050 });
    expect(board.notice).toEqual({ text: "+0.050", mood: "bad" });
  });

  it("replaces the best lap only when it is beaten", () => {
    const board = new LapBoard(BEST);
    expect(board.handle({ type: "finished", time: 30_000, splits: [1, 2] })).toBe(false);
    expect(board.best).toEqual(BEST);
    expect(board.handle({ type: "finished", time: 29_999, splits: [1, 2] })).toBe(true);
    expect(board.best?.time).toBe(29_999);
    expect(board.last).toBe(29_999);
  });

  it("hides messages after a while", () => {
    const board = new LapBoard(null);
    board.handle({ type: "notCounted" });
    board.update(SCREEN.noticeTime / 2);
    expect(board.notice?.text).toBe("LAP NOT COUNTED");
    board.update(SCREEN.noticeTime);
    expect(board.notice).toBeNull();
  });

  it("formats times", () => {
    expect(formatTime(83_456)).toBe("1:23.456");
    expect(formatTime(5_007)).toBe("0:05.007");
    expect(formatGap(320)).toBe("+0.320");
  });
});

describe("saving the best lap", () => {
  const saved = new Map<string, string>();

  beforeEach(() => {
    saved.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("loads what was saved, separately for each track and car", () => {
    saveBestLap(TRACK_A, EMBER, BEST);
    expect(loadBestLap(TRACK_A, EMBER)).toEqual(BEST);
    expect(loadBestLap(TRACK_A, { id: "needle", version: 1 })).toBeNull();
    expect(loadBestLap({ ...TRACK_A, id: "b" }, EMBER)).toBeNull();
  });

  it("still loads a lap that was saved before there were other cars", () => {
    saved.set("ghost-lap:best:a", JSON.stringify({ version: LAP_RULES_VERSION, ...BEST }));
    expect(loadBestLap(TRACK_A, EMBER)).toEqual(BEST);
  });

  it("ignores laps from before the car was changed", () => {
    saveBestLap(TRACK_A, EMBER, BEST);
    expect(loadBestLap(TRACK_A, { ...EMBER, version: 2 })).toBeNull();
  });

  it("ignores laps from an older layout of the track", () => {
    saveBestLap(TRACK_A, EMBER, BEST);
    expect(loadBestLap({ ...TRACK_A, layout: 2 }, EMBER)).toBeNull();
  });

  it.each([
    "",
    "not json",
    "null",
    "{}",
    JSON.stringify({ version: LAP_RULES_VERSION, time: "fast", splits: [1, 2] }),
    JSON.stringify({ version: LAP_RULES_VERSION, time: -5, splits: [1, 2] }),
    JSON.stringify({ version: LAP_RULES_VERSION, time: 5, splits: [1] }),
    JSON.stringify({ version: LAP_RULES_VERSION + 1, time: 5, splits: [1, 2] }),
  ])("ignores unusable data: %s", (text) => {
    saveBestLap(TRACK_A, EMBER, BEST);
    for (const key of saved.keys()) {
      saved.set(key, text);
    }
    expect(loadBestLap(TRACK_A, EMBER)).toBeNull();
  });

  it("does not crash when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
    expect(loadBestLap(TRACK_A, EMBER)).toBeNull();
    expect(() => saveBestLap(TRACK_A, EMBER, BEST)).not.toThrow();
  });
});
