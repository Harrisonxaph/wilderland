import { defineConfig } from "vite";
// Preload the engine alongside the game, keeping its cache key across content changes.
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "three", test: /node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
});
