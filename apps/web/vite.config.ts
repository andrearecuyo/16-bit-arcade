import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// A deployed site without a game server address would only fail once somebody pressed PLAY ONLINE.
if (process.env.VERCEL && !process.env.VITE_GAME_SERVER_URL) throw new Error("Set VITE_GAME_SERVER_URL in the Vercel project settings (https://<your-railway-domain>).");
export default defineConfig({
  envDir: "../..",
  // GitHub Pages serves the game from a folder, not from the root.
  base: process.env.BASE_PATH || "/",
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  // The engine rarely changes, so it gets its own long-lived file.
  build: { target: "es2022", chunkSizeWarningLimit: 1400, rolldownOptions: { output: { codeSplitting: { groups: [{ name: "phaser", test: /node_modules[\\/].*phaser/ }] } } } },
});
