import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Para la app de escritorio (.exe) se genera un servidor autónomo.
  ...(process.env.BUILD_DESKTOP === "1" ? { output: "standalone" as const } : {}),
  images: { unoptimized: true },
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
