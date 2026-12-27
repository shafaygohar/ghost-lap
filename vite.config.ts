import { defineConfig } from "vite";

// GitHub Pages serves the game from a folder named after the repository, not from the top of the
// site. The finished build needs that folder in front of every file name. "npm run dev" does not.
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/ghost-lap/" : "/",
}));
