import type { NextConfig } from "next";

/**
 * Static export: `next build` writes a complete static website to `out/`
 * (HTML, CSS, JS and images) that any static host can serve — Firebase
 * Hosting on the free Spark plan, Vercel Hobby, etc. There is no server, so
 * security headers and clean URLs are configured in firebase.json instead.
 */
const nextConfig: NextConfig = {
  output: "export",
  poweredByHeader: false,
  // With output: "export" the site is written to `out/`; when NEXT_DIST_DIR is
  // set (E2E tests and checks), it is written to that folder instead.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // The default optimiser needs a server. Images in public/images are
    // served as they are, so keep them small (e.g. WebP, ~1200 px wide).
    unoptimized: true,
  },
};

export default nextConfig;
