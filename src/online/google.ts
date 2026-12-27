/** The parts of Google's script that the game uses. */
interface GoogleSignIn {
  initialize(options: { client_id: string; callback: (answer: { credential: string }) => void }): void;
  renderButton(place: HTMLElement, look: { theme: string; size: string; text: string; width: number }): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleSignIn } };
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCRIPT = "https://accounts.google.com/gsi/client";

/** What to do with Google's proof of the sign-in. */
let onSignIn: (credential: string) => void = () => {};
let ready: Promise<GoogleSignIn> | null = null;

/**
 * Puts Google's own button into the page. The player types their password only on Google's page.
 * Google's script is loaded here for the first time, so Google learns nothing about players who never sign in.
 */
export async function showGoogleButton(place: HTMLElement, handle: (credential: string) => void): Promise<void> {
  onSignIn = handle;
  ready ??= start();
  try {
    const google = await ready;
    google.renderButton(place, { theme: "filled_black", size: "large", text: "continue_with", width: 300 });
  } catch (error) {
    ready = null; // Loading failed. Try again the next time.
    throw error;
  }
}

async function start(): Promise<GoogleSignIn> {
  if (CLIENT_ID === undefined || CLIENT_ID === "") {
    throw new Error("VITE_GOOGLE_CLIENT_ID is missing. See .env.development.");
  }
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  const google = window.google!.accounts.id;
  google.initialize({ client_id: CLIENT_ID, callback: ({ credential }) => onSignIn(credential) });
  return google;
}
