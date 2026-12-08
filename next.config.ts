import type { NextConfig } from "next";

// NFR-01. No full CSP now: the app shows no HTML that users write.
export const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  // `next dev` must not write into AGENTS.md. It holds the project rules (AGENTS.md §3).
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Use 85 quality for the large, above-the-fold campus photos; keep the default for other images.
  images: { qualities: [75, 85] },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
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
