import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Hide the Next.js development badge from the app viewport.
  devIndicators: false,
  // Keep Turbopack rooted in this repo instead of the parent C:\Users\hp folder.
  turbopack: { root: projectRoot },
};

export default nextConfig;
