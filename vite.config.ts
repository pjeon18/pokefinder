import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// BASE_PATH is set by the Pages workflow ("/<repo>/"); dev and local builds use "/".
export default defineConfig(() => ({
  base: process.env.BASE_PATH ?? "/",
  plugins: [react()],
  server: { port: 5540 },
}));
