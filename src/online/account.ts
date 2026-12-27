import { CAR_MODELS } from "@ghost-lap/simulation/cars";
import { LAP_RULES_VERSION } from "@ghost-lap/simulation/config";
import { compressKeys } from "@ghost-lap/simulation/recording";
import { TRACK_LIST } from "@ghost-lap/simulation/trackList";
import { loadLap } from "../game/storage";
import * as server from "./server";

/** What this browser remembers about the signed-in player. */
interface SignedIn {
  /** Proves to the server who the player is. Whoever has it can use the account, so it is never shown. */
  key: string;
  player: server.Player;
  /** For each track and car, the last lap the server has seen. */
  sent: Record<string, string>;
}

const STORAGE_KEY = "ghost-lap:account";

/** The signed-in player, and everything they can do online. */
export class Account {
  private signedIn: SignedIn | null = load();
  /** Ends when all laps so far are sent. */
  private sending: Promise<void> = Promise.resolve();
  /** Is called when the player or their online laps changed. */
  onChange: () => void = () => {};

  /** Null for guests. */
  get player(): server.Player | null {
    return this.signedIn?.player ?? null;
  }

  get key(): string | null {
    return this.signedIn?.key ?? null;
  }

  /** Signs in with Google's proof. Returns false if this player still has to choose a nickname. */
  async signIn(credential: string, nickname?: string): Promise<boolean> {
    const answer = await server.signIn(credential, nickname);
    if ("needsNickname" in answer) {
      return false;
    }
    this.set({ ...answer, sent: {} });
    this.sendBestLaps();
    return true;
  }

  async rename(nickname: string): Promise<void> {
    await this.withAccount(async (signedIn) => {
      const player = await server.rename(signedIn.key, nickname);
      this.set({ ...signedIn, player });
    });
  }

  /** Always works in this browser. If the server cannot be reached, the forgotten key ends by itself later. */
  signOut(): void {
    if (this.signedIn !== null) {
      server.signOut(this.signedIn.key).catch(() => {});
      this.set(null);
    }
  }

  async delete(): Promise<void> {
    await this.withAccount(async ({ key }) => {
      await server.deletePlayer(key);
      this.set(null);
    });
  }

  /** Asks if the sign-in still counts. The nickname can also have changed on another computer. */
  async refresh(): Promise<void> {
    try {
      await this.withAccount(async (signedIn) => {
        const player = await server.loadPlayer(signedIn.key);
        if (player.nickname !== signedIn.player.nickname && this.key === signedIn.key) {
          this.set({ ...signedIn, player });
        }
      });
    } catch {
      // The server cannot be reached. Stay signed in, and drive without it.
    }
  }

  /**
   * Sends every best lap of this browser that the server has not seen yet.
   * The game never waits for this. Laps that could not be sent are tried again the next time.
   */
  sendBestLaps(): Promise<void> {
    // One after the other, so a lap that finishes meanwhile is neither forgotten nor sent twice.
    this.sending = this.sending.then(() => this.sendNewLaps());
    return this.sending;
  }

  private async sendNewLaps(): Promise<void> {
    let saved = false;
    try {
      for (const track of TRACK_LIST) {
        for (const car of CAR_MODELS) {
          saved = (await this.sendBestLap(track, car)) || saved;
        }
      }
    } catch {
      // No connection, or too many laps in one minute.
    }
    if (saved) {
      this.onChange();
    }
  }

  /** Returns true if the server saved the lap. */
  private async sendBestLap(track: (typeof TRACK_LIST)[number], car: (typeof CAR_MODELS)[number]): Promise<boolean> {
    const { best, keys } = loadLap(track, car);
    const recording = keys === null ? null : compressKeys(keys);
    if (best === null || recording === null) {
      return false;
    }

    const saved = await this.withAccount(async (signedIn) => {
      const versions = { rulesVersion: LAP_RULES_VERSION, carVersion: car.version, layout: track.layout ?? 1 };
      const place = `${track.id} ${car.id}`;
      const lap = `${Object.values(versions).join(".")} ${best.time}`;
      if (signedIn.sent[place] === lap) {
        return false;
      }

      let saved = false;
      try {
        const upload = { track: track.id, car: car.id, ...versions, recording };
        ({ saved } = await server.sendLap(signedIn.key, upload));
      } catch (error) {
        // 400 and 422 mean that this lap will never be accepted, so it must not hold up the others.
        if (!(error instanceof server.ServerSaysNo && [400, 422].includes(error.status))) {
          throw error;
        }
      }
      signedIn.sent[place] = lap;
      save(this.signedIn);
      return saved;
    });
    return saved ?? false;
  }

  /**
   * Does something that needs a sign-in, and does nothing for guests.
   * If the server no longer accepts the key, the player is signed out.
   */
  private async withAccount<Result>(action: (signedIn: SignedIn) => Promise<Result>): Promise<Result | null> {
    const { signedIn } = this;
    if (signedIn === null) {
      return null;
    }
    try {
      return await action(signedIn);
    } catch (error) {
      if (error instanceof server.ServerSaysNo && error.status === 401 && this.key === signedIn.key) {
        this.set(null);
      }
      throw error;
    }
  }

  private set(signedIn: SignedIn | null): void {
    this.signedIn = signedIn;
    save(signedIn);
    this.onChange();
  }
}

function load(): SignedIn | null {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    const usable =
      typeof data?.key === "string" &&
      typeof data.player?.id === "string" &&
      typeof data.player.nickname === "string" &&
      typeof data.sent === "object" &&
      data.sent !== null;
    return usable ? data : null;
  } catch {
    return null; // Storage is blocked or the text is broken.
  }
}

function save(signedIn: SignedIn | null): void {
  try {
    if (signedIn === null) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(signedIn));
    }
  } catch {
    // Storage is blocked. The player stays signed in until the page is closed.
  }
}
