import { generateKeyPairSync, sign } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { beforeAll, expect, it, vi } from "vitest";
import { makeGoogleCheck } from "../src/google.ts";

// We play Google here: our own pair of keys signs the proofs, and the library gets the matching public key.
const google = generateKeyPairSync("rsa", { modulusLength: 2048 });
const stranger = generateKeyPairSync("rsa", { modulusLength: 2048 });
const check = makeGoogleCheck("our-game");

beforeAll(() => {
  const publicKey = google.publicKey.export({ type: "spki", format: "pem" }).toString();
  vi.spyOn(OAuth2Client.prototype, "getFederatedSignonCertsAsync").mockResolvedValue({
    certs: { key1: publicKey },
    format: "PEM" as never,
  });
});

function makeProof(change: object = {}, signer = google, header: object = { alg: "RS256", kid: "key1" }): string {
  const now = Math.floor(Date.now() / 1000);
  const content = { iss: "https://accounts.google.com", aud: "our-game", sub: "12345", iat: now, exp: now + 3600 };
  const parts = [header, { ...content, ...change }];
  const text = parts.map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  return `${text}.${sign("RSA-SHA256", Buffer.from(text), signer.privateKey).toString("base64url")}`;
}

it("reads the account number from a valid proof", async () => {
  expect(await check(makeProof())).toBe("12345");
});

it.each([
  ["made for another website", () => makeProof({ aud: "other-game" })],
  ["that is too old", () => makeProof({ iat: 1000, exp: 2000 })],
  ["from someone else than Google", () => makeProof({ iss: "https://example.com" })],
  ["signed with another key", () => makeProof({}, stranger)],
  ["with an unknown key name", () => makeProof({}, google, { alg: "RS256", kid: "key2" })],
  ["without a signature", () => makeProof({}, google, { alg: "none", kid: "key1" }).replace(/[^.]*$/, "")],
  // The signature belongs to the first content, so another account number does not fit it.
  ["with a changed account number", () => mix(makeProof({ sub: "999" }), makeProof())],
  ["that is nonsense", () => "hello"],
])("refuses a proof %s", async (_, make) => {
  expect(await check(make())).toBeNull();
});

/** The content of one proof with the signature of another. */
function mix(content: string, signature: string): string {
  return [...content.split(".").slice(0, 2), signature.split(".")[2]].join(".");
}
