import { CAR_MODELS } from "@ghost-lap/simulation/cars";
import { TRACK_LIST } from "@ghost-lap/simulation/trackList";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveBestLap } from "../src/game/storage";
import { Account } from "../src/online/account";

const PLAYER = { id: "id-1", nickname: "Max" };
const RECORDING = [1, 10, 0, 5];

/** What the pretend server answers, by request. */
let answers: Record<string, { status: number; body: object } | "offline">;
/** All requests so far, such as "POST /laps". */
let requests: string[];
let uploads: { track: string; car: string; recording: number[] }[];

beforeEach(() => {
  const stored = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => stored.get(name) ?? null,
    setItem: (name: string, text: string) => stored.set(name, text),
    removeItem: (name: string) => stored.delete(name),
  });
  answers = {
    "POST /sign-in": { status: 200, body: { key: "secret", player: PLAYER } },
    "POST /laps": { status: 200, body: { time: 40_000, saved: true } },
    "POST /sign-out": { status: 200, body: { ok: true } },
    "DELETE /me": { status: 200, body: { ok: true } },
  };
  requests = [];
  uploads = [];
  vi.stubGlobal("fetch", async (address: string, options: { method: string; body?: string }) => {
    const name = `${options.method} /${address.split("/").pop()}`;
    requests.push(name);
    if (name === "POST /laps") {
      uploads.push(JSON.parse(options.body!));
    }
    const answer = answers[name];
    if (answer === "offline") {
      throw new TypeError("Failed to fetch");
    }
    return { ok: answer.status < 300, status: answer.status, json: async () => answer.body };
  });
});

function saveLap(track: number, car: number, time = 40_000): void {
  const { checkpoints } = TRACK_LIST[track];
  const best = { time, splits: checkpoints.map((_, i) => 1000 * (i + 1)) };
  saveBestLap(TRACK_LIST[track], CAR_MODELS[car], best, RECORDING);
}

async function signedInAccount(): Promise<Account> {
  const account = new Account();
  await account.signIn("proof");
  await account.sendBestLaps(); // Waits until the laps after signing in are sent.
  requests = [];
  return account;
}

describe("signing in", () => {
  it("is remembered when the page is opened again", async () => {
    await signedInAccount();
    expect(new Account().player).toEqual(PLAYER);
  });

  it("does not happen while a new player has no nickname", async () => {
    answers["POST /sign-in"] = { status: 200, body: { needsNickname: true } };
    const account = new Account();
    expect(await account.signIn("proof")).toBe(false);
    expect(account.player).toBeNull();
  });

  it("sends the best laps that are already in this browser", async () => {
    saveLap(0, 0);
    saveLap(2, 1);
    await new Account().signIn("proof");
    await vi.waitFor(() => expect(uploads).toHaveLength(2));
    expect(uploads.map(({ track, car }) => [track, car])).toEqual([
      [TRACK_LIST[0].id, CAR_MODELS[0].id],
      [TRACK_LIST[2].id, CAR_MODELS[1].id],
    ]);
    expect(uploads[0].recording).toEqual(RECORDING);
    expect(uploads[0]).not.toHaveProperty("time");
  });

  it("ends if the server no longer accepts the key", async () => {
    const account = await signedInAccount();
    answers["GET /me"] = { status: 401, body: { error: "Sign in first." } };
    await account.refresh();
    expect(account.player).toBeNull();
    expect(new Account().player).toBeNull();
  });

  it("stays if the server cannot be reached", async () => {
    const account = await signedInAccount();
    answers["GET /me"] = "offline";
    await account.refresh();
    expect(account.player).toEqual(PLAYER);
  });
});

describe("sending best laps", () => {
  it("does nothing for guests", async () => {
    saveLap(0, 0);
    await new Account().sendBestLaps();
    expect(requests).toEqual([]);
  });

  it("sends each lap once, and a faster one again", async () => {
    const account = await signedInAccount();
    saveLap(0, 0);
    await account.sendBestLaps();
    await account.sendBestLaps();
    await new Account().sendBestLaps();
    expect(uploads).toHaveLength(1);
    saveLap(0, 0, 39_000);
    await account.sendBestLaps();
    expect(uploads).toHaveLength(2);
  });

  it("tries again later if the server was down", async () => {
    const account = await signedInAccount();
    saveLap(0, 0);
    answers["POST /laps"] = "offline";
    await account.sendBestLaps();
    answers["POST /laps"] = { status: 200, body: { time: 40_000, saved: true } };
    await account.sendBestLaps();
    expect(uploads).toHaveLength(2);
  });

  it("goes on after a lap that is refused, and does not send that one again", async () => {
    const account = await signedInAccount();
    saveLap(0, 0);
    saveLap(1, 0);
    answers["POST /laps"] = { status: 422, body: { error: "no" } };
    await account.sendBestLaps();
    await account.sendBestLaps();
    expect(uploads).toHaveLength(2);
  });

  it("stops for now after too many laps", async () => {
    const account = await signedInAccount();
    saveLap(0, 0);
    saveLap(1, 0);
    answers["POST /laps"] = { status: 429, body: { error: "wait" } };
    await account.sendBestLaps();
    expect(uploads).toHaveLength(1);
  });

  it("only reports a change if the server saved something", async () => {
    const account = await signedInAccount();
    account.onChange = vi.fn();
    saveLap(0, 0);
    answers["POST /laps"] = { status: 200, body: { time: 40_000, saved: false } };
    await account.sendBestLaps();
    expect(account.onChange).not.toHaveBeenCalled();
  });
});

describe("leaving", () => {
  it("signs out even if the server cannot be reached", async () => {
    const account = await signedInAccount();
    answers["POST /sign-out"] = "offline";
    account.signOut();
    expect(new Account().player).toBeNull();
  });

  it("only forgets a deleted account once the server deleted it", async () => {
    const account = await signedInAccount();
    answers["DELETE /me"] = "offline";
    await expect(account.delete()).rejects.toThrow();
    expect(account.player).toEqual(PLAYER);
    answers["DELETE /me"] = { status: 200, body: { ok: true } };
    await account.delete();
    expect(account.player).toBeNull();
  });
});
