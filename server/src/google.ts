import { OAuth2Client } from "google-auth-library";

/** Turns Google's proof of a sign-in into Google's account number, or null if the proof is not valid. */
export type GoogleCheck = (credential: string) => Promise<string | null>;

/**
 * Google signs the proof with a key that only Google has, and publishes a second key that can check it.
 * The library also makes sure that the proof is still fresh, and was made for this game (the client ID).
 */
export function makeGoogleCheck(clientId: string): GoogleCheck {
  const client = new OAuth2Client();
  return async (credential) => {
    try {
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      // The proof also holds the name, email and picture. We leave them there.
      return ticket.getPayload()?.sub ?? null;
    } catch {
      // Not written to the log, because the library puts the email into some of its error messages.
      return null;
    }
  };
}
