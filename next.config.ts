import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Backtrack is almost entirely per-user and dynamic, so Cache Components (static-first) is left off.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
