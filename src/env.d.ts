/** Settings that Vite puts into the game when it is built. */
interface ImportMetaEnv {
  /** Address of the server. Without it, the game has no online parts. */
  readonly VITE_API_URL?: string;
  /** The ID of this game at Google, for signing in. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
