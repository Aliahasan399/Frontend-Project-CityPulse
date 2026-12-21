import type { NextConfig } from "next";
import { BASE_PATH, GITHUB_PAGES_ENABLED } from "./src/lib/deployment";

const nextConfig: NextConfig = {
  // Inline the build-time flag into client bundles; Next only exposes NEXT_PUBLIC_* by default.
  env: {
    GITHUB_PAGES: GITHUB_PAGES_ENABLED ? "true" : "false",
  },
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  // GitHub Pages serves a static export under the repository path.
  ...(GITHUB_PAGES_ENABLED
    ? {
        output: "export" as const,
        trailingSlash: true,
        basePath: BASE_PATH,
        images: { unoptimized: true },
      }
    : {}),
  experimental: {
    agentUpgrade: false,
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Response headers are a Next.js server feature; GitHub Pages does not apply them.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "geolocation=(self), camera=(), microphone=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
