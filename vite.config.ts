import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from https://gunzaj.github.io/cyprus-in-figures-2026/
export default defineConfig({
  base: "/cyprus-in-figures-2026/",
  plugins: [react()],
});
