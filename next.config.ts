import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // tdl and prebuilt-tdlib use native Node.js addons (.so/.node files).
  // They must be treated as external packages and never bundled by the client-side
  // or Turbopack bundler. They are only ever used in API routes (server-side).
  serverExternalPackages: ["tdl", "prebuilt-tdlib", "@prebuilt-tdlib"],

  // Empty turbopack config to suppress the webpack-vs-turbopack warning
  turbopack: {},
};

export default nextConfig;
