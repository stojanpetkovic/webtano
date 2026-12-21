import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    agentUpgrade: "security",
    // Railway keeps .next/cache between builds, and a cached build shipped the
    // site's old stylesheet with new pages. Always compile CSS from source.
    turbopackFileSystemCacheForBuild: false,
    // Unknown URLs get the site's 404 page instead of the bare default.
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The December 2026 redesign keeps three pages: home, projects and contact.
  async redirects() {
    return [
      { source: "/pricing", destination: "/contact", permanent: true },
      { source: "/sr/pricing", destination: "/sr/contact", permanent: true },
      { source: "/demo", destination: "/", permanent: true },
      { source: "/sr/demo", destination: "/sr", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // Basic hardening every page gets; search engines read it as a well-kept site.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
        ],
      },
      {
        // Client design previews are shared by link only, never indexed.
        source: "/preview/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // The collector every client site loads. A short cache keeps it cheap
        // without leaving an old copy on visitors' devices for hours.
        source: "/leads.js",
        headers: [
          { key: "Content-Type", value: "text/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=300, stale-while-revalidate=600" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
    ];
  },
};

export default nextConfig;
