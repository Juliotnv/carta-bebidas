import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Para la app de escritorio (.exe) se genera un servidor autónomo.
  ...(process.env.BUILD_DESKTOP === "1" ? { output: "standalone" as const } : {}),
  images: { unoptimized: true },
  outputFileTracingRoot: path.join(__dirname),
  // Cabeceras de seguridad también en la red del local (por internet las pone además Cloudflare).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
