import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8080";

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  cacheComponents: true,
  // The browser talks to the Go API through this app, so the session cookie
  // is first-party and no CORS setup is needed.
  experimental: {
    // Companion answers can take up to two minutes; the default is 30s.
    proxyTimeout: 150_000,
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  // Real book covers come from Project Gutenberg.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "www.gutenberg.org", pathname: "/cache/epub/**" }],
  },
  partialPrefetching: true,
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
