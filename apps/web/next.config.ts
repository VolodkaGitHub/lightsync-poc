import path from "node:path";
import type { NextConfig } from "next";

// The monorepo root: workspace packages (e.g. @lightsync/contracts) live outside apps/web.
const monorepoRoot = path.join(process.cwd(), "../..");

const nextConfig: NextConfig = {
  // Standalone output gives a small Node server for the Docker image on Railway.
  output: "standalone",
  outputFileTracingRoot: monorepoRoot,
  // The app is client-heavy (profile in localStorage, data from the API gateway), so the
  // Cache Components prerender model is not used here.
  cacheComponents: false,
  turbopack: {
    root: monorepoRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
