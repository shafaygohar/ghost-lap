import { buildApp } from "./buildApp.ts";
import { connect } from "./database.ts";
import { makeGoogleCheck } from "./google.ts";
import { createTables } from "./tables.ts";

/** Reads one setting. Settings come from server/.env, or from the host when the server is online. */
function setting(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`The setting ${name} is missing. See server/.env.example.`);
  }
  return value;
}

const database = connect(setting("DATABASE_URL"));
await createTables(database);

const app = await buildApp({
  database,
  gameAddress: setting("GAME_ADDRESS"),
  checkGoogle: makeGoogleCheck(setting("GOOGLE_CLIENT_ID")),
  proxies: Number(process.env.PROXIES ?? 0),
});
// 127.0.0.1 means only this computer can reach the server.
const address = await app.listen({ port: Number(process.env.PORT ?? 3000), host: process.env.HOST ?? "127.0.0.1" });
console.log(`The server is running at ${address}`);
