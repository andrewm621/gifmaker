import type { NextConfig } from "next";

const isStaticExport = process.env.STATIC_EXPORT === "true";

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export" as const } : {}),
  // COOP/COEP: middleware.ts (Node/Vercel), vercel.json (edge backup), public/_headers (static export / Cloudflare Pages).
};

export default nextConfig;
