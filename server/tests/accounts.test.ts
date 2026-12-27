import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/buildApp.ts";
import type { Database } from "../src/database.ts";
import { createTables } from "../src/tables.ts";

const database: Database = new PGlite();
let app: Awaited<ReturnType<typeof buildApp>>;

beforeAll(() => createTables(database));
beforeEach(async () => {
  await database.query("TRUNCATE players CASCADE");
  app = await buildApp({
    database,
    gameAddress: "http://localhost:5173",
    // Stands in for Google: "google:7" is a valid proof for account 7.
    checkGoogle: async (credential) => (credential.startsWith("google:") ? credential.slice(7) : null),
    logLevel: "silent",
  });
});

async function ask(method: "GET" | "POST" | "PATCH" | "DELETE", url: string, body?: object, key?: string) {
  const headers = key === undefined ? {} : { authorization: `Bearer ${key}` };
  const answer = await app.inject({ method, url, headers, payload: body });
  return { status: answer.statusCode, body: answer.json() };
}

/** Signs in, as a new player if the account is not known yet. */
async function join(nickname: string, account = nickname): Promise<{ key: string; id: string }> {
  const { body } = await ask("POST", "/sign-in", { credential: `google:${account}`, nickname });
  return { key: body.key, id: body.player.id };
}

async function count(table: "players" | "sessions" | "laps"): Promise<number> {
  const { rows } = await database.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`);
  return rows[0].n;
}

function addLap(player: string) {
  return database.query("INSERT INTO laps VALUES ($1, 'first-track', 'ember', 2, 3, 1, 40000, '{1,10}')", [player]);
}

describe("signing in", () => {
  it("asks new players for a nickname, and saves nothing before that", async () => {
    const { status, body } = await ask("POST", "/sign-in", { credential: "google:7" });
    expect([status, body]).toEqual([200, { needsNickname: true }]);
    expect(await count("players")).toBe(0);
  });

  it("creates the player once the nickname is there", async () => {
    const { body } = await ask("POST", "/sign-in", { credential: "google:7", nickname: "Max" });
    expect(body.player.nickname).toBe("Max");
    expect((await ask("GET", "/me", undefined, body.key)).body).toEqual(body.player);
  });

  it("knows the player the next time, and keeps the nickname", async () => {
    const { id } = await join("Max", "7");
    const { body } = await ask("POST", "/sign-in", { credential: "google:7" });
    expect(body.player).toEqual({ id, nickname: "Max" });
    expect(await count("players")).toBe(1);
  });

  it("refuses a sign-in that Google does not confirm", async () => {
    expect((await ask("POST", "/sign-in", { credential: "fake", nickname: "Max" })).status).toBe(401);
    expect(await count("players")).toBe(0);
  });

  it("only stores the account number and the nickname", async () => {
    await join("Max", "7");
    const { rows } = await database.query<object>("SELECT * FROM players");
    expect(Object.keys(rows[0]).sort()).toEqual(["created_at", "google_id", "id", "nickname"]);
  });

  it("refuses uploads that are too large", async () => {
    expect((await ask("POST", "/sign-in", { credential: "x".repeat(20_000) })).status).toBe(413);
  });
});

describe("nicknames", () => {
  it.each(["ab", "a".repeat(17), "with space", "<b>hi</b>", "Zoë", "", "Max\n"])("cannot be %j", async (nickname) => {
    expect((await ask("POST", "/sign-in", { credential: "google:7", nickname })).status).toBe(400);
    const { key } = await join("Max");
    expect((await ask("PATCH", "/me", { nickname }, key)).status).toBe(400);
  });

  it("can only be used once, also with other capital letters", async () => {
    await join("Max");
    const second = await ask("POST", "/sign-in", { credential: "google:8", nickname: "mAX" });
    expect([second.status, second.body]).toEqual([409, { error: "This nickname is taken." }]);
    const ana = await join("Ana");
    expect((await ask("PATCH", "/me", { nickname: "max" }, ana.key)).status).toBe(409);
  });

  it("can be changed", async () => {
    const { key, id } = await join("Max");
    expect((await ask("PATCH", "/me", { nickname: "MAX" }, key)).body).toEqual({ id, nickname: "MAX" });
    expect((await ask("GET", "/me", undefined, key)).body.nickname).toBe("MAX");
  });
});

it("signing out makes only this one key useless", async () => {
  const first = await join("Max");
  const second = await join("Max");
  await ask("POST", "/sign-out", undefined, first.key);
  expect((await ask("GET", "/me", undefined, first.key)).status).toBe(401);
  expect((await ask("GET", "/me", undefined, second.key)).status).toBe(200);
});

describe("deleting an account", () => {
  it("removes the player, the sign-in keys and the laps, and nothing of others", async () => {
    const max = await join("Max");
    const ana = await join("Ana");
    await addLap(max.id);
    await addLap(ana.id);
    expect((await ask("DELETE", "/me", undefined, max.key)).status).toBe(200);
    expect([await count("players"), await count("sessions"), await count("laps")]).toEqual([1, 1, 1]);
    expect((await ask("GET", "/me", undefined, max.key)).status).toBe(401);
    expect((await ask("GET", "/me", undefined, ana.key)).status).toBe(200);
  });

  it("frees the nickname", async () => {
    const max = await join("Max");
    await ask("DELETE", "/me", undefined, max.key);
    expect((await ask("POST", "/sign-in", { credential: "google:9", nickname: "Max" })).status).toBe(200);
  });
});

it("changes nothing without a valid key", async () => {
  const { id } = await join("Max");
  for (const key of [undefined, "wrong", id]) {
    expect((await ask("GET", "/me", undefined, key)).status).toBe(401);
    expect((await ask("PATCH", "/me", { nickname: "Hacked" }, key)).status).toBe(401);
    expect((await ask("DELETE", "/me", undefined, key)).status).toBe(401);
  }
  const { rows } = await database.query("SELECT nickname FROM players");
  expect(rows).toEqual([{ nickname: "Max" }]);
});

it("lets the game's website change and delete things", async () => {
  for (const method of ["PATCH", "DELETE"]) {
    const headers = { origin: "http://localhost:5173", "access-control-request-method": method };
    const answer = await app.inject({ method: "OPTIONS", url: "/me", headers });
    expect(answer.headers["access-control-allow-methods"]).toContain(method);
  }
});
