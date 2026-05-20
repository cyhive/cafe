import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL || "http://localhost:5001";

/** Hostnames allowed to load Next.js dev-only assets (HMR, RSC). Without this, opening the app via LAN IP (e.g. phone QR) looks fine but clicks/hydration fail. See https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins — production builds ignore this. */
function getAllowedDevOrigins(): string[] {
  const fromEnv =
    process.env.ALLOWED_DEV_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  // Default matches common QR URL; add more via ALLOWED_DEV_ORIGINS (comma-separated, no ports).
  return [...new Set(["192.168.1.10", ...fromEnv])];
}

const nextConfig: NextConfig = {
  allowedDevOrigins: getAllowedDevOrigins(),
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${backendUrl}/api/:path*` },
      { source: "/uploads/:path*", destination: `${backendUrl}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
